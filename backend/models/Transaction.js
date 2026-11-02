const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    issueDate: { type: Date, required: true },
    dueDate: { type: Date, required: true },
    returnDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ["issued", "overdue", "returned"],
      default: "issued",
      index: true,
    },
    fineAmount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

transactionSchema.pre("validate", function validateTransactionDates() {
  if (this.issueDate && this.dueDate && this.dueDate < this.issueDate) {
    this.invalidate("dueDate", "dueDate must be on or after issueDate.");
  }

  if (this.returnDate && this.issueDate && this.returnDate < this.issueDate) {
    this.invalidate("returnDate", "returnDate cannot be before issueDate.");
  }

  if (this.status === "returned" && !this.returnDate) {
    this.invalidate("returnDate", "A returned transaction needs a returnDate.");
  }
});

transactionSchema.index({ user: 1, status: 1, dueDate: 1 });

module.exports =
  mongoose.models.Transaction || mongoose.model("Transaction", transactionSchema);