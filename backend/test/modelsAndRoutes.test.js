const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Book = require("../models/Book");
const Transaction = require("../models/Transaction");
const transactionsController = require("../controllers/transactionsController");
const createBooksRouter = require("../routes/books");
const createTransactionsRouter = require("../routes/transactions");

test("Book schema initializes availability and enforces integer stock bounds", async () => {
  const book = new Book({ title: "Example", author: "Writer", isbn: "123", category: "Test", totalCopies: 2 });
  await book.validate();
  assert.equal(book.availableCopies, 2);

  book.availableCopies = 3;
  await assert.rejects(book.validate(), /Cannot exceed totalCopies/);

  book.totalCopies = 1.5;
  await assert.rejects(book.validate(), /totalCopies must be a non-negative integer/);

  book.totalCopies = 2;
  book.availableCopies = 1.5;
  await assert.rejects(book.validate(), /availableCopies must be a non-negative integer/);
});

test("Book copy counts accept non-negative integers and reject decimals or negatives", async () => {
  const validBook = new Book({
    title: "Valid Copies",
    author: "Writer",
    isbn: "124",
    category: "Test",
    totalCopies: 3,
    availableCopies: 2,
  });
  await validBook.validate();
  assert.equal(validBook.totalCopies, 3);
  assert.equal(validBook.availableCopies, 2);

  for (const [field, value] of [
    ["totalCopies", 1.5],
    ["totalCopies", -1],
    ["availableCopies", 1.5],
    ["availableCopies", -1],
  ]) {
    const book = new Book({
      title: "Invalid Copies",
      author: "Writer",
      isbn: `invalid-${field}-${value}`,
      category: "Test",
      totalCopies: 2,
      availableCopies: 2,
      [field]: value,
    });
    await assert.rejects(book.validate(), (error) => Boolean(error.errors[field]));
  }
});

test("Transaction schema requires valid linked records and dates", async () => {
  const transaction = new Transaction({
    book: new Book()._id,
    user: new Book()._id,
    issueDate: new Date("2026-08-10T00:00:00.000Z"),
    dueDate: new Date("2026-08-24T00:00:00.000Z"),
  });
  await transaction.validate();
  assert.equal(transaction.status, "issued");
  assert.equal(transaction.fineAmount, 0);

  transaction.dueDate = new Date("2026-08-09T00:00:00.000Z");
  await assert.rejects(transaction.validate(), /dueDate must be on or after issueDate/);
});

test("transaction status filtering uses dynamically calculated overdue status", async () => {
  const originalFind = Transaction.find;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const transactions = [
    {
      status: "issued",
      dueDate: yesterday,
      fineAmount: 0,
      toObject() {
        return { status: this.status, dueDate: this.dueDate, fineAmount: this.fineAmount };
      },
    },
    {
      status: "issued",
      dueDate: tomorrow,
      fineAmount: 0,
      toObject() {
        return { status: this.status, dueDate: this.dueDate, fineAmount: this.fineAmount };
      },
    },
  ];

  Transaction.find = (filter) => {
    assert.deepEqual(filter.status, { $in: ["issued", "overdue"] });
    return {
      populate() {
        return this;
      },
      sort() {
        return Promise.resolve(transactions);
      },
    };
  };

  try {
    let response;
    await transactionsController.listTransactions(
      {
        user: { id: new mongoose.Types.ObjectId().toString(), role: "librarian" },
        query: { status: "overdue" },
      },
      {
        status() {
          return this;
        },
        json(value) { response = value; },
      },
      (error) => {
        throw error;
      },
    );

    assert.equal(response.items.length, 1);
    assert.equal(response.items[0].status, "overdue");
  } finally {
    Transaction.find = originalFind;
  }
});

test("route factories require host authentication middleware", () => {
  assert.throws(() => createBooksRouter({}), /requires the host JWT authenticate middleware/);
  assert.throws(() => createTransactionsRouter({}), /requires the host JWT authenticate middleware/);
  assert.doesNotThrow(() => createBooksRouter({ authenticate(_req, _res, next) { next(); } }));
});