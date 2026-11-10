const mongoose = require("mongoose");

const bookRequestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
    },
    requestDate: { type: Date, required: true, default: Date.now },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: { type: Date, default: null },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      default: null,
    },
  },
  { timestamps: true },
);

bookRequestSchema.index(
  { user: 1, book: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  },
);
bookRequestSchema.index({ user: 1, requestDate: -1 });

module.exports =
  mongoose.models.BookRequest ||
  mongoose.model("BookRequest", bookRequestSchema);
