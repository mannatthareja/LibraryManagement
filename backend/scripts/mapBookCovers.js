require("dotenv").config({
  path: require("node:path").resolve(__dirname, "../.env"),
});

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Book = require("../models/Book");
const {
  bookCoverForTitle,
  isValidBookCoverPath,
} = require("../utils/bookCovers");

async function mapExistingBookCovers() {
  await connectDB();
  const books = await Book.find({}, "_id title coverImage").lean();
  const uncovered = [];
  let updated = 0;
  let cleared = 0;

  for (const book of books) {
    if (isValidBookCoverPath(book.coverImage)) continue;
    const coverImage = bookCoverForTitle(book.title);
    if (!coverImage) {
      if (book.coverImage) {
        const result = await Book.updateOne(
          { _id: book._id },
          { $set: { coverImage: null } },
        );
        cleared += result.modifiedCount;
      }
      uncovered.push(book.title);
      continue;
    }

    const result = await Book.updateOne(
      { _id: book._id },
      { $set: { coverImage } },
    );
    updated += result.modifiedCount;
  }

  console.log(`Mapped covers for ${updated} existing book(s).`);
  console.log(`Cleared invalid cover paths from ${cleared} existing book(s).`);
  console.log(`Books without a matching cover: ${uncovered.length}.`);
  for (const title of uncovered) console.log(`- ${title}`);
}

mapExistingBookCovers()
  .catch(() => {
    console.error("Could not map existing book covers; database details withheld.");
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
