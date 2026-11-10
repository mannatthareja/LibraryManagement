const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
  {
    catalogId: { type: String, trim: true, unique: true, sparse: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    author: { type: String, required: true, trim: true, maxlength: 200 },
    isbn: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: 20,
    },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    year: { type: Number, min: 0, max: 9999 },
    publisher: { type: String, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000 },
    shelf: { type: String, trim: true, maxlength: 50 },
    rack: { type: String, trim: true, maxlength: 100 },
    floor: { type: Number, min: 0, max: 100 },
    totalCopies: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
      validate: {
        validator: Number.isInteger,
        message: "totalCopies must be a non-negative integer.",
      },
    },
    availableCopies: {
      type: Number,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "availableCopies must be a non-negative integer.",
      },
    },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    popularity: { type: Number, min: 0, default: 0 },
    cover: { type: String, trim: true, maxlength: 2048 },
    coverImage: { type: String, trim: true, maxlength: 2048, default: null },
  },
  { timestamps: true, optimisticConcurrency: true },
);

bookSchema.pre("validate", function setInitialAvailability() {
  if (this.isNew && this.availableCopies === undefined) {
    this.availableCopies = this.totalCopies;
  }

  if (this.availableCopies > this.totalCopies) {
    this.invalidate("availableCopies", "Cannot exceed totalCopies.");
  }
});

module.exports = mongoose.models.Book || mongoose.model("Book", bookSchema);