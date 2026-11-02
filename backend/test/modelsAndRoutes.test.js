const test = require("node:test");
const assert = require("node:assert/strict");
const Book = require("../models/Book");
const Transaction = require("../models/Transaction");
const createBooksRouter = require("../routes/books");
const createTransactionsRouter = require("../routes/transactions");

test("Book schema initializes availability and rejects impossible stock", async () => {
  const book = new Book({ title: "Example", author: "Writer", isbn: "123", category: "Test", totalCopies: 2 });
  await book.validate();
  assert.equal(book.availableCopies, 2);

  book.availableCopies = 3;
  await assert.rejects(book.validate(), /Cannot exceed totalCopies/);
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

test("route factories require host authentication middleware", () => {
  assert.throws(() => createBooksRouter({}), /requires the host JWT authenticate middleware/);
  assert.throws(() => createTransactionsRouter({}), /requires the host JWT authenticate middleware/);
  assert.doesNotThrow(() => createBooksRouter({ authenticate(_req, _res, next) { next(); } }));
});