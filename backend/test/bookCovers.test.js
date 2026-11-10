const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const {
  bookCoverForTitle,
  isValidBookCoverPath,
} = require("../utils/bookCovers");

const expectedCovers = [
  ["Clean Code", "cleancode.jpg"],
  ["Introduction to Algorithms", "clrs.jpg"],
  ["Artificial Intelligence: A Modern Approach", "ai-modern-approach.jpg"],
  ["Computer Networks", "computer-networks.jpg"],
  ["Database System Concepts", "database.jpg"],
  ["Deep Learning", "deep-learning.jpg"],
  ["Data Structures and Algorithms", "dsa.jpg"],
  ["Eloquent JavaScript", "eloquent-js.jpg"],
  ["Hands-on Machine Learning", "hands-on-ml.jpg"],
  ["JavaScript: The Good Parts", "javascript-good-parts.jpg"],
  ["Operating System Concepts", "os.jpg"],
  ["Python Crash Course", "python-crash-course.jpg"],
];

test("known book titles map to existing relative cover paths", () => {
  for (const [title, filename] of expectedCovers) {
    const coverPath = bookCoverForTitle(title);
    assert.equal(coverPath, `assets/images/books/${filename}`);
    assert.ok(
      fs.existsSync(path.resolve(__dirname, "../../", coverPath)),
      `${coverPath} should exist`,
    );
  }
});

test("titles without a matching cover remain unmapped", () => {
  assert.equal(bookCoverForTitle("The C Programming Language"), null);
  assert.ok(
    fs.existsSync(
      path.resolve(__dirname, "../../assets/images/books/cover-placeholder.svg"),
    ),
  );
});

test("only known relative cover assets are accepted", () => {
  assert.equal(
    isValidBookCoverPath("assets/images/books/cleancode.jpg"),
    true,
  );
  assert.equal(
    isValidBookCoverPath("assets/images/books/cover-placeholder.svg"),
    true,
  );
  assert.equal(isValidBookCoverPath("../cleancode.jpg"), false);
  assert.equal(isValidBookCoverPath("assets/images/books/missing.jpg"), false);
});
