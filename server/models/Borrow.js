import mongoose from "mongoose";
import { LOAN_PERIOD_DAYS } from "../lib/loanPolicy.js";

const borrowSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    bookId: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
    requestedAt: { type: Date, default: Date.now },
    borrowedAt: { type: Date, default: null },
    dueDate: { type: Date },
    returnRequestedAt: { type: Date, default: null },
    returnedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["pending_borrow", "rejected", "borrowed", "pending_return", "returned"],
      default: "pending_borrow",
    },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

borrowSchema.pre("save", function (next) {
  if (this.status === "borrowed" && this.borrowedAt && !this.dueDate) {
    this.dueDate = new Date(this.borrowedAt);
    this.dueDate.setDate(this.dueDate.getDate() + LOAN_PERIOD_DAYS);
  }
  next();
});

borrowSchema.virtual("isOverdue").get(function () {
  if (this.status !== "borrowed" && this.status !== "pending_return") return false;
  if (!this.dueDate) return false;
  return this.dueDate < new Date();
});

export const OPEN_USER_STATUSES = ["pending_borrow", "borrowed", "pending_return"];
export const OUT_STATUSES = ["borrowed", "pending_return"]; // copy off shelf

export default mongoose.model("Borrow", borrowSchema);
