const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Book = require("../models/Book");
const Transaction = require("../models/Transaction");
const transactionsController = require("../controllers/transactionsController");

function createResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

async function callController(handler, req) {
  const res = createResponse();
  await handler(
    {
      user: {
        id: new mongoose.Types.ObjectId().toString(),
        role: "librarian",
      },
      ...req,
    },
    res,
    (error) => {
      throw error;
    },
  );
  return res;
}

function installTransactionMocks({ book, transaction, userExists = true }) {
  const originals = {
    startSession: mongoose.startSession,
    model: mongoose.model,
    bookFindOneAndUpdate: Book.findOneAndUpdate,
    bookExists: Book.exists,
    transactionCreate: Transaction.create,
    transactionFindOne: Transaction.findOne,
    transactionExists: Transaction.exists,
  };
  const session = {
    withTransactionCalls: 0,
    ended: false,
    async withTransaction(work) {
      this.withTransactionCalls += 1;
      const availableBefore = book.availableCopies;
      const transactionBefore = transaction && {
        status: transaction.status,
        returnDate: transaction.returnDate,
        fineAmount: transaction.fineAmount,
      };
      try {
        return await work();
      } catch (error) {
        book.availableCopies = availableBefore;
        if (transactionBefore) Object.assign(transaction, transactionBefore);
        throw error;
      }
    },
    async endSession() {
      this.ended = true;
    },
  };

  mongoose.startSession = async () => session;
  mongoose.model = (name, ...args) => {
    if (name === "User" && args.length === 0) {
      return {
        exists: async () => (userExists ? { _id: "user" } : null),
        findById: () => ({
          select: async () => ({ role: "student", status: "active" }),
        }),
      };
    }
    return originals.model.call(mongoose, name, ...args);
  };

  return {
    session,
    restore() {
      mongoose.startSession = originals.startSession;
      mongoose.model = originals.model;
      Book.findOneAndUpdate = originals.bookFindOneAndUpdate;
      Book.exists = originals.bookExists;
      Transaction.create = originals.transactionCreate;
      Transaction.findOne = originals.transactionFindOne;
      Transaction.exists = originals.transactionExists;
    },
  };
}

function makeBook(availableCopies, totalCopies = availableCopies) {
  return {
    _id: new mongoose.Types.ObjectId(),
    availableCopies,
    totalCopies,
  };
}

test("issueBook decrements availability once in the transaction session", async () => {
  const book = makeBook(1);
  const transaction = { _id: new mongoose.Types.ObjectId(), book: book._id };
  const mocks = installTransactionMocks({ book, transaction: null });
  let inventoryUpdates = 0;
  let transactionCreates = 0;
  Book.findOneAndUpdate = async (filter, update, options) => {
    inventoryUpdates += 1;
    assert.ok(filter._id.equals(book._id));
    assert.deepEqual(update, { $inc: { availableCopies: -1 } });
    assert.equal(options.session, mocks.session);
    if (book.availableCopies < 1) return null;
    book.availableCopies += update.$inc.availableCopies;
    return book;
  };
  Book.exists = async () => ({ _id: book._id });
  Transaction.create = async (records, options) => {
    transactionCreates += 1;
    assert.equal(options.session, mocks.session);
    return [{ ...records[0], ...transaction }];
  };

  try {
    const res = await callController(transactionsController.issueBook, {
      body: {
        bookId: book._id.toString(),
        userId: new mongoose.Types.ObjectId().toString(),
      },
    });

    assert.equal(res.statusCode, 201);
    assert.equal(book.availableCopies, 0);
    assert.equal(inventoryUpdates, 1);
    assert.equal(transactionCreates, 1);
    assert.equal(mocks.session.withTransactionCalls, 1);
    assert.equal(mocks.session.ended, true);
  } finally {
    mocks.restore();
  }
});

test("failed issue transaction does not leave availability decremented", async () => {
  const book = makeBook(1);
  const mocks = installTransactionMocks({ book, transaction: null });
  const originalConsoleError = console.error;
  console.error = () => {};
  let transactionWriteAttempted = false;
  Book.findOneAndUpdate = async (_filter, update, options) => {
    assert.equal(options.session, mocks.session);
    book.availableCopies += update.$inc.availableCopies;
    return book;
  };
  Transaction.create = async (_records, options) => {
    assert.equal(options.session, mocks.session);
    transactionWriteAttempted = true;
    throw new Error("transaction write failed");
  };

  try {
    const res = await callController(transactionsController.issueBook, {
      body: {
        bookId: book._id.toString(),
        userId: new mongoose.Types.ObjectId().toString(),
      },
    });

    assert.equal(res.statusCode, 500);
    assert.equal(book.availableCopies, 1);
    assert.equal(transactionWriteAttempted, true);
    assert.equal(mocks.session.withTransactionCalls, 1);
    assert.equal(mocks.session.ended, true);
  } finally {
    console.error = originalConsoleError;
    mocks.restore();
  }
});

test("returnBook increments availability once and duplicate returns are rejected", async () => {
  const book = makeBook(0, 1);
  const transaction = {
    _id: new mongoose.Types.ObjectId(),
    book: book._id,
    dueDate: new Date("2099-01-01T00:00:00.000Z"),
    status: "issued",
    fineAmount: 0,
  };
  const storedTransaction = { ...transaction };
  let currentMocks;
  currentMocks = installTransactionMocks({ book, transaction });
  let inventoryUpdates = 0;
  let transactionSaves = 0;
  transaction.save = async (options) => {
    transactionSaves += 1;
    assert.equal(options.session, currentMocks.session);
    storedTransaction.status = transaction.status;
    storedTransaction.returnDate = transaction.returnDate;
    storedTransaction.fineAmount = transaction.fineAmount;
    return transaction;
  };
  Transaction.findOne = () => ({
    session: async (session) => {
      assert.equal(session, currentMocks.session);
      return storedTransaction.status === "returned" ? null : transaction;
    },
  });
  Transaction.exists = () => ({
    session: async (session) => {
      assert.equal(session, currentMocks.session);
      return { _id: transaction._id };
    },
  });
  Book.findOneAndUpdate = async (filter, update, options) => {
    inventoryUpdates += 1;
    assert.equal(options.session, currentMocks.session);
    assert.equal(filter._id, book._id);
    assert.ok(filter.$expr);
    book.availableCopies += update.$inc.availableCopies;
    return book;
  };

  try {
    const req = { params: { id: transaction._id.toString() } };
    const firstRes = await callController(transactionsController.returnBook, req);
    const duplicateRes = await callController(transactionsController.returnBook, req);

    assert.equal(firstRes.statusCode, 200);
    assert.equal(storedTransaction.status, "returned");
    assert.equal(book.availableCopies, 1);
    assert.equal(duplicateRes.statusCode, 409);
    assert.match(duplicateRes.body.error, /already returned/);
    assert.equal(inventoryUpdates, 1);
    assert.equal(transactionSaves, 1);
    assert.equal(currentMocks.session.withTransactionCalls, 2);
    assert.equal(currentMocks.session.ended, true);
  } finally {
    currentMocks.restore();
  }
});

test("failed return transaction restores inventory and leaves the loan open", async () => {
  const book = makeBook(0, 1);
  const transaction = {
    _id: new mongoose.Types.ObjectId(),
    book: book._id,
    dueDate: new Date("2099-01-01T00:00:00.000Z"),
    status: "issued",
    fineAmount: 0,
  };
  const mocks = installTransactionMocks({ book, transaction });
  const originalConsoleError = console.error;
  console.error = () => {};
  let transactionWriteAttempted = false;
  transaction.save = async (options) => {
    assert.equal(options.session, mocks.session);
    transactionWriteAttempted = true;
    throw new Error("transaction write failed");
  };
  Transaction.findOne = () => ({ session: async () => transaction });
  Book.findOneAndUpdate = async (_filter, update, options) => {
    assert.equal(options.session, mocks.session);
    book.availableCopies += update.$inc.availableCopies;
    return book;
  };

  try {
    const res = await callController(transactionsController.returnBook, {
      params: { id: transaction._id.toString() },
    });

    assert.equal(res.statusCode, 500);
    assert.equal(book.availableCopies, 0);
    assert.equal(transaction.status, "issued");
    assert.equal(transactionWriteAttempted, true);
    assert.equal(mocks.session.withTransactionCalls, 1);
    assert.equal(mocks.session.ended, true);
  } finally {
    console.error = originalConsoleError;
    mocks.restore();
  }
});
