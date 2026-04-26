import express from "express";
import mongoose from "mongoose";
import Book from "../models/Book.js";
import Borrow from "../models/Borrow.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";
import {
  addBookValidator,
  updateBookValidator,
  handleValidationErrors,
} from "../validators/bookValidator.js";
import { loanPolicyResponse } from "../lib/loanPolicy.js";

const router = express.Router();

const objectId = (id) => mongoose.isValidObjectId(id);

/** Adds inStock, pendingBorrowCount, onLoanCount to each book (JSON). */
async function attachInventoryStats(bookDocs) {
  if (!bookDocs || bookDocs.length === 0) return [];
  const ids = bookDocs.map((b) => b._id);
  const [pendingAgg, outAgg] = await Promise.all([
    Borrow.aggregate([
      { $match: { bookId: { $in: ids }, status: "pending_borrow" } },
      { $group: { _id: "$bookId", n: { $sum: 1 } } },
    ]),
    Borrow.aggregate([
      {
        $match: {
          bookId: { $in: ids },
          status: { $in: ["borrowed", "pending_return"] },
        },
      },
      { $group: { _id: "$bookId", n: { $sum: 1 } } },
    ]),
  ]);
  const pendingMap = new Map(pendingAgg.map((x) => [String(x._id), x.n]));
  const outMap = new Map(outAgg.map((x) => [String(x._id), x.n]));
  return bookDocs.map((b) => {
    const id = String(b._id);
    const plain = b.toObject ? b.toObject() : { ...b };
    const pending = pendingMap.get(id) || 0;
    const onLoan = outMap.get(id) || 0;
    return {
      ...plain,
      inStock: plain.availableCopies,
      pendingBorrowCount: pending,
      onLoanCount: onLoan,
    };
  });
}

router.get("/", verifyToken, async (req, res, next) => {
  try {
    const { search, genre, page: p = "1", limit: l = "12" } = req.query;
    const page = Math.max(1, parseInt(p, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(l, 10) || 12));
    const query = {};
    if (search) {
      const re = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [{ title: re }, { author: re }];
    }
    if (genre) {
      query.genre = genre;
    }
    const totalBooks = await Book.countDocuments(query);
    const totalPages = Math.max(1, Math.ceil(totalBooks / limit) || 1);
    const bookDocs = await Book.find(query)
      .sort({ addedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    const books = await attachInventoryStats(bookDocs);
    return res.json({
      books,
      totalBooks,
      currentPage: page,
      totalPages: totalBooks === 0 ? 1 : totalPages,
      loanPolicy: loanPolicyResponse(),
    });
  } catch (err) {
    next(err);
  }
});

/** Admin: catalog distribution by genre (titles + copy counts), highest first. */
router.get("/stats/by-genre", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const genres = await Book.aggregate([
      {
        $addFields: {
          g: {
            $trim: {
              input: { $ifNull: ["$genre", "General"] },
            },
          },
        },
      },
      {
        $group: {
          _id: "$g",
          titleCount: { $sum: 1 },
          copyCount: { $sum: "$totalCopies" },
          inStoreCount: { $sum: "$availableCopies" },
        },
      },
      {
        $project: {
          genre: "$_id",
          titleCount: 1,
          copyCount: 1,
          inStoreCount: 1,
          _id: 0,
        },
      },
      { $sort: { titleCount: -1, genre: 1 } },
    ]);
    return res.json({
      genres,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", verifyToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!objectId(id)) {
      return res.status(400).json({ message: "Invalid book id" });
    }
    const bookDoc = await Book.findById(id);
    if (!bookDoc) {
      return res.status(404).json({ message: "Book not found" });
    }
    const [book] = await attachInventoryStats([bookDoc]);
    return res.json({ book, loanPolicy: loanPolicyResponse() });
  } catch (err) {
    next(err);
  }
});

router.post("/", verifyToken, isAdmin, addBookValidator, handleValidationErrors, async (req, res, next) => {
  try {
    const { title, author, genre, totalCopies, description, coverUrl, isbn } = req.body;
    if (isbn) {
      const exists = await Book.findOne({ isbn: isbn.trim() });
      if (exists) {
        return res.status(409).json({ message: "ISBN already exists" });
      }
    }
    const created = await Book.create({
      title: title.trim(),
      author: author.trim(),
      genre: genre.trim(),
      totalCopies: Number(totalCopies),
      availableCopies: Number(totalCopies),
      description: description || undefined,
      coverUrl: coverUrl?.trim() || undefined,
      isbn: isbn ? isbn.trim() : undefined,
    });
    const [book] = await attachInventoryStats([created]);
    return res
      .status(201)
      .json({ message: "Book added successfully", book, loanPolicy: loanPolicyResponse() });
  } catch (err) {
    next(err);
  }
});

router.put("/:id", verifyToken, isAdmin, updateBookValidator, handleValidationErrors, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!objectId(id)) {
      return res.status(400).json({ message: "Invalid book id" });
    }
    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
    const activeBorrowCount = await Borrow.countDocuments({
      bookId: id,
      status: { $in: ["borrowed", "pending_return"] },
    });
    const updates = { ...req.body };
    if (updates.isbn !== undefined) {
      if (String(updates.isbn).trim() === "") {
        book.isbn = undefined;
      } else {
        const dup = await Book.findOne({
          isbn: updates.isbn.trim(),
          _id: { $ne: id },
        });
        if (dup) {
          return res.status(409).json({ message: "ISBN already exists" });
        }
        book.isbn = updates.isbn.trim();
      }
    }
    if (updates.title !== undefined) book.title = updates.title.trim();
    if (updates.author !== undefined) book.author = updates.author.trim();
    if (updates.genre !== undefined) book.genre = updates.genre.trim();
    if (updates.description !== undefined) book.description = updates.description;
    if (updates.coverUrl !== undefined) book.coverUrl = updates.coverUrl?.trim() || undefined;

    if (updates.totalCopies !== undefined) {
      const newTotal = Number(updates.totalCopies);
      if (newTotal < activeBorrowCount) {
        return res.status(400).json({
          message: `Cannot reduce copies below active borrow count (${activeBorrowCount} active borrows)`,
        });
      }
      book.totalCopies = newTotal;
      book.availableCopies = newTotal - activeBorrowCount;
    }
    await book.save();
    const [enriched] = await attachInventoryStats([book]);
    return res.json({
      message: "Book updated successfully",
      book: enriched,
      loanPolicy: loanPolicyResponse(),
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", verifyToken, isAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!objectId(id)) {
      return res.status(400).json({ message: "Invalid book id" });
    }
    const book = await Book.findById(id);
    if (!book) {
      return res.status(404).json({ message: "Book not found" });
    }
    const onLoanOrReturnPending = await Borrow.countDocuments({
      bookId: id,
      status: { $in: ["borrowed", "pending_return"] },
    });
    if (onLoanOrReturnPending > 0) {
      return res.status(400).json({
        message: `Cannot delete this book: ${onLoanOrReturnPending} copy/copies still out on loan or waiting for return confirmation. Wait until they are back in stock.`,
      });
    }
    await Book.deleteOne({ _id: id });
    await Borrow.deleteMany({ bookId: id });
    return res.json({ message: "Book deleted successfully" });
  } catch (err) {
    next(err);
  }
});

export default router;
