import mongoose from "mongoose";

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 200,
    },
    author: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 100,
    },
    genre: { type: String, required: true, trim: true, default: "General" },
    isbn: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    totalCopies: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      default: 1,
    },
    availableCopies: {
      type: Number,
      required: true,
      min: 0,
    },
    description: { type: String, maxLength: 1000 },
    coverUrl: { type: String, trim: true },
    addedAt: { type: Date, default: Date.now },
  },
  { toJSON: { virtuals: true } }
);

bookSchema.pre("validate", function (next) {
  if (this.isNew && (this.availableCopies === undefined || this.availableCopies === null)) {
    this.availableCopies = this.totalCopies;
  }
  next();
});

export default mongoose.model("Book", bookSchema);
