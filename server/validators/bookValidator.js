import { body } from "express-validator";
import mongoose from "mongoose";
import Borrow from "../models/Borrow.js";
import { handleValidationErrors } from "./authValidator.js";

export { handleValidationErrors };

export const addBookValidator = [
  body("title").trim().notEmpty().isLength({ min: 1, max: 200 }),
  body("author").trim().notEmpty().isLength({ min: 2, max: 100 }),
  body("genre").trim().notEmpty(),
  body("totalCopies")
    .isInt({ min: 1, max: 100 })
    .withMessage("totalCopies must be an integer between 1 and 100"),
  body("description").optional().isLength({ max: 1000 }),
  body("isbn")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("ISBN must not be empty if provided")
    .bail(),
];

export const updateBookValidator = [
  body("title").optional().trim().isLength({ min: 1, max: 200 }),
  body("author").optional().trim().isLength({ min: 2, max: 100 }),
  body("genre").optional().trim().notEmpty(),
  body("description").optional().isLength({ max: 1000 }),
  body("coverUrl").optional().trim(),
  body("isbn")
    .optional()
    .custom((value) => {
      if (value === undefined || value === null) return true;
      if (String(value).trim() === "") return true;
      return String(value).trim().length > 0;
    })
    .withMessage("ISBN must not be empty if provided"),
  body("totalCopies")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("totalCopies must be an integer between 1 and 100")
    .bail()
    .custom(async (value, { req }) => {
      if (value === undefined) return true;
      const { id } = req.params;
      if (!id || !mongoose.isValidObjectId(id)) return true;
      const borrowed = await Borrow.countDocuments({
        bookId: id,
        status: { $in: ["borrowed", "pending_return"] },
      });
      if (value < borrowed) {
        throw new Error(
          `Cannot reduce copies below active borrow count (${borrowed} active borrows)`
        );
      }
      return true;
    }),
];
