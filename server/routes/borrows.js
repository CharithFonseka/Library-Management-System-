import express from "express";
import mongoose from "mongoose";
import Book from "../models/Book.js";
import Borrow, { OPEN_USER_STATUSES, OUT_STATUSES } from "../models/Borrow.js";
import User from "../models/User.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";
import {
  computeOverdueFine,
  FINE_CURRENCY_SYMBOL,
  loanPolicyResponse,
  OVERDUE_FINE_PER_DAY,
} from "../lib/loanPolicy.js";

const router = express.Router();

const toBorrowDto = (doc) => {
  const o = doc.toObject
    ? doc.toObject({ virtuals: true })
    : { ...doc };
  o.fineCurrencySymbol = FINE_CURRENCY_SYMBOL;
  o.overdueRatePerDay = OVERDUE_FINE_PER_DAY;
  if (o.status === "borrowed" || o.status === "pending_return") {
    o.isOverdue = !!(o.dueDate && new Date(o.dueDate) < new Date());
    const { overdueDays, overdueFine } = computeOverdueFine(o.dueDate);
    o.overdueDays = o.isOverdue ? overdueDays : 0;
    o.overdueFine = o.isOverdue ? overdueFine : 0;
  } else {
    o.isOverdue = false;
    o.overdueDays = 0;
    o.overdueFine = 0;
  }
  return o;
};

// User requests a borrow (waits for admin)
router.post("/borrow", verifyToken, async (req, res, next) => {
  try {
    const { bookId } = req.body;
    if (!bookId || !mongoose.isValidObjectId(bookId)) {
      return res.status(400).json({ message: "Invalid book id" });
    }
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
    if (book.availableCopies <= 0) {
      return res.status(400).json({ message: "No copies available for borrowing" });
    }
    const duplicate = await Borrow.findOne({
      userId: req.user.id,
      bookId,
      status: { $in: OPEN_USER_STATUSES },
    });
    if (duplicate) {
      if (duplicate.status === "pending_borrow") {
        return res
          .status(400)
          .json({ message: "You already have a pending borrow request for this book" });
      }
      if (duplicate.status === "pending_return") {
        return res
          .status(400)
          .json({ message: "This book is waiting for return approval from the admin" });
      }
      return res.status(400).json({ message: "You already have this book borrowed" });
    }
    const openCount = await Borrow.countDocuments({
      userId: req.user.id,
      status: { $in: OPEN_USER_STATUSES },
    });
    if (openCount >= 5) {
      return res.status(400).json({
        message: "Limit reached. Return or wait for admin approval (max 5 at a time).",
      });
    }
    const borrow = await Borrow.create({
      userId: req.user.id,
      bookId,
      status: "pending_borrow",
    });
    await borrow.populate("bookId", "title author coverUrl genre isbn");
    return res.status(201).json({
      message: "Borrow request sent. Awaiting admin approval.",
      borrow: toBorrowDto(borrow),
      loanPolicy: loanPolicyResponse(),
    });
  } catch (err) {
    next(err);
  }
});

// Admin approves a borrow request
router.post("/approve-borrow/:borrowId", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const { borrowId } = req.params;
    if (!mongoose.isValidObjectId(borrowId)) {
      return res.status(400).json({ message: "Invalid borrow id" });
    }
    const borrow = await Borrow.findById(borrowId);
    if (!borrow) {
      return res.status(404).json({ message: "Borrow not found" });
    }
    if (borrow.status !== "pending_borrow") {
      return res.status(400).json({ message: "This request is not waiting for approval" });
    }
    const updated = await Book.findOneAndUpdate(
      { _id: borrow.bookId, availableCopies: { $gt: 0 } },
      { $inc: { availableCopies: -1 } },
      { new: true }
    );
    if (!updated) {
      return res
        .status(400)
        .json({ message: "No copies available anymore. Reject the request or try again." });
    }
    borrow.status = "borrowed";
    borrow.borrowedAt = new Date();
    await borrow.save();
    await borrow.populate("bookId", "title author coverUrl genre isbn");
    await borrow.populate("userId", "name email");
    return res.json({
      message: "Borrow approved. Book is out on loan.",
      borrow: toBorrowDto(borrow),
    });
  } catch (err) {
    next(err);
  }
});

// Admin rejects a borrow request
router.post("/reject-borrow/:borrowId", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const { borrowId } = req.params;
    if (!mongoose.isValidObjectId(borrowId)) {
      return res.status(400).json({ message: "Invalid borrow id" });
    }
    const borrow = await Borrow.findById(borrowId);
    if (!borrow) {
      return res.status(404).json({ message: "Borrow not found" });
    }
    if (borrow.status !== "pending_borrow") {
      return res.status(400).json({ message: "This request is not waiting for approval" });
    }
    borrow.status = "rejected";
    await borrow.save();
    await borrow.populate("bookId", "title author coverUrl genre");
    return res.json({ message: "Borrow request rejected.", borrow: toBorrowDto(borrow) });
  } catch (err) {
    next(err);
  }
});

// User asks to return a borrowed book (waits for admin to confirm)
router.post("/return/:borrowId", verifyToken, async (req, res, next) => {
  try {
    const { borrowId } = req.params;
    if (!mongoose.isValidObjectId(borrowId)) {
      return res.status(400).json({ message: "Invalid borrow id" });
    }
    const borrow = await Borrow.findById(borrowId);
    if (!borrow) {
      return res.status(404).json({ message: "Borrow not found" });
    }
    if (String(borrow.userId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Unauthorized" });
    }
    if (borrow.status === "returned" || borrow.status === "rejected") {
      return res.status(400).json({ message: "This loan is already closed" });
    }
    if (borrow.status === "pending_borrow") {
      return res.status(400).json({ message: "Wait for admin to approve the borrow first" });
    }
    if (borrow.status === "pending_return") {
      return res.status(400).json({ message: "Return already requested; awaiting admin approval" });
    }
    if (borrow.status !== "borrowed") {
      return res.status(400).json({ message: "This book is not on loan" });
    }
    borrow.status = "pending_return";
    borrow.returnRequestedAt = new Date();
    await borrow.save();
    await borrow.populate("bookId", "title author coverUrl genre");
    return res.json({
      message: "Return request sent. Awaiting admin confirmation.",
      borrow: toBorrowDto(borrow),
    });
  } catch (err) {
    next(err);
  }
});

// Admin approves a return
router.post("/approve-return/:borrowId", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const { borrowId } = req.params;
    if (!mongoose.isValidObjectId(borrowId)) {
      return res.status(400).json({ message: "Invalid borrow id" });
    }
    const borrow = await Borrow.findById(borrowId);
    if (!borrow) {
      return res.status(404).json({ message: "Borrow not found" });
    }
    if (borrow.status !== "pending_return") {
      return res.status(400).json({ message: "This return is not waiting for approval" });
    }
    borrow.status = "returned";
    borrow.returnedAt = new Date();
    await borrow.save();
    await Book.findByIdAndUpdate(borrow.bookId, { $inc: { availableCopies: 1 } });
    await borrow.populate("bookId", "title author coverUrl genre");
    return res.json({ message: "Return confirmed. Copy added back to stock.", borrow: toBorrowDto(borrow) });
  } catch (err) {
    next(err);
  }
});

// Admin can send a return request back to "on loan" if it was a mistake
router.post("/reject-return/:borrowId", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const { borrowId } = req.params;
    if (!mongoose.isValidObjectId(borrowId)) {
      return res.status(400).json({ message: "Invalid borrow id" });
    }
    const borrow = await Borrow.findById(borrowId);
    if (!borrow) {
      return res.status(404).json({ message: "Borrow not found" });
    }
    if (borrow.status !== "pending_return") {
      return res.status(400).json({ message: "This return is not waiting for review" });
    }
    borrow.status = "borrowed";
    borrow.returnRequestedAt = null;
    await borrow.save();
    await borrow.populate("bookId", "title author coverUrl genre");
    return res.json({ message: "Return request rejected; loan stays active.", borrow: toBorrowDto(borrow) });
  } catch (err) {
    next(err);
  }
});

router.get("/mine", verifyToken, async (req, res, next) => {
  try {
    const list = await Borrow.find({ userId: req.user.id })
      .populate("bookId", "title author coverUrl genre")
      .sort({ updatedAt: -1 });
    const pendingApproval = [];
    const active = [];
    const returnPending = [];
    const history = [];
    for (const b of list) {
      if (b.status === "pending_borrow") {
        pendingApproval.push(toBorrowDto(b));
      } else if (b.status === "borrowed") {
        active.push(toBorrowDto(b));
      } else if (b.status === "pending_return") {
        returnPending.push(toBorrowDto(b));
      } else if (b.status === "returned" || b.status === "rejected") {
        history.push(toBorrowDto(b));
      }
    }
    return res.json({
      loanPolicy: loanPolicyResponse(),
      pendingApproval,
      active,
      returnPending,
      history,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/all", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const { status, page: p = "1", limit: l = "20" } = req.query;
    const page = Math.max(1, parseInt(p, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(l, 10) || 20));
    const query = {};
    if (status) query.status = status;
    const total = await Borrow.countDocuments(query);
    const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
    const borrows = await Borrow.find(query)
      .populate("userId", "name email")
      .populate("bookId", "title author")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    const withFlags = borrows.map((b) => toBorrowDto(b));
    return res.json({
      borrows: withFlags,
      total,
      currentPage: page,
      totalPages: total === 0 ? 1 : totalPages,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/stats", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    const [totalBooks, onLoan, returnedToday, totalUsers, pendingBorrows, pendingReturns] =
      await Promise.all([
        Book.countDocuments(),
        Borrow.countDocuments({ status: { $in: OUT_STATUSES } }),
        Borrow.countDocuments({
          status: "returned",
          returnedAt: { $gte: startOfToday, $lte: endOfToday },
        }),
        User.countDocuments({ role: "user" }),
        Borrow.countDocuments({ status: "pending_borrow" }),
        Borrow.countDocuments({ status: "pending_return" }),
      ]);
    return res.json({
      totalBooks,
      activeborrows: onLoan,
      returnedToday,
      totalUsers,
      pendingBorrowRequests: pendingBorrows,
      pendingReturnRequests: pendingReturns,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
