const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const Book = require("../models/Book");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const controller = require("../controllers/transactionsController");
const { addCalendarDays, calendarDate, DAILY_OVERDUE_FINE } = require("../controllers/loanPolicy");

function request(user, { params = {}, query = {}, body = {} } = {}) {
  return { user, params, query, body };
}

async function invoke(handler, req) {
  const response = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  await handler(req, response, (error) => {
    throw error;
  });
  return response;
}

function populatedTransactionQuery(transaction) {
  let populateCount = 0;
  return {
    populate() {
      populateCount += 1;
      return populateCount === 2 ? Promise.resolve(transaction) : this;
    },
  };
}

test("students can list only their own transactions", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const otherId = new mongoose.Types.ObjectId();
  const originalFind = Transaction.find;
  let filter;
  Transaction.find = (value) => {
    filter = value;
    return {
      populate() {
        return this;
      },
      sort: async () => [],
    };
  };

  try {
    const response = await invoke(
      controller.listTransactions,
      request({ id: String(studentId), role: "student" }),
    );
    assert.equal(response.statusCode, 200);
    assert.equal(String(filter.user), String(studentId));

    const forbidden = await invoke(
      controller.listTransactions,
      request(
        { id: String(studentId), role: "student" },
        { query: { userId: String(otherId) } },
      ),
    );
    assert.equal(forbidden.statusCode, 403);
  } finally {
    Transaction.find = originalFind;
  }
});

test("librarians and admins can list and retrieve transactions across users", async () => {
  const borrowerId = new mongoose.Types.ObjectId();
  const transactionId = new mongoose.Types.ObjectId();
  const originalFind = Transaction.find;
  const originalFindById = Transaction.findById;
  let filter;
  Transaction.find = (value) => {
    filter = value;
    return {
      populate() {
        return this;
      },
      sort: async () => [],
    };
  };
  const transaction = {
    user: borrowerId,
    issueDate: new Date("2026-01-01T00:00:00.000Z"),
    dueDate: new Date("2026-01-15T00:00:00.000Z"),
    status: "issued",
    fineAmount: 0,
    toObject: () => ({ _id: transactionId, user: borrowerId }),
  };
  Transaction.findById = () => populatedTransactionQuery(transaction);

  try {
    for (const role of ["librarian", "admin"]) {
      const user = { id: String(new mongoose.Types.ObjectId()), role };
      const listResponse = await invoke(
        controller.listTransactions,
        request(user),
      );
      assert.equal(listResponse.statusCode, 200);
      assert.equal(Object.hasOwn(filter, "user"), false);

      const itemResponse = await invoke(
        controller.getTransaction,
        request(user, { params: { id: String(transactionId) } }),
      );
      assert.equal(itemResponse.statusCode, 200, JSON.stringify(itemResponse.body));
      assert.equal(String(itemResponse.body.item.user), String(borrowerId));
    }
  } finally {
    Transaction.find = originalFind;
    Transaction.findById = originalFindById;
  }
});

test("students cannot retrieve another user's transaction", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const transaction = {
    user: new mongoose.Types.ObjectId(),
    toObject: () => ({}),
  };
  const originalFindById = Transaction.findById;
  Transaction.findById = () => populatedTransactionQuery(transaction);

  try {
    const response = await invoke(
      controller.getTransaction,
      request(
        { id: String(studentId), role: "student" },
        { params: { id: String(new mongoose.Types.ObjectId()) } },
      ),
    );
    assert.equal(response.statusCode, 403);
  } finally {
    Transaction.findById = originalFindById;
  }
});

test("student issue derives the borrower from the authenticated identity", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const bookId = new mongoose.Types.ObjectId();
  const originalStartSession = mongoose.startSession;
  const originalBookFindOneAndUpdate = Book.findOneAndUpdate;
  const originalTransactionCreate = Transaction.create;
  const created = [];
  let stockFilter;
  let stockUpdate;
  let stockOptions;
  let createOptions;
  const session = {
    withTransaction: async (operation) => operation(),
    endSession: async () => {
      ended = true;
    },
  };
  let ended = false;
  mongoose.startSession = async () => session;
  Book.findOneAndUpdate = async (filter, update, options) => {
    stockFilter = filter;
    stockUpdate = update;
    stockOptions = options;
    return { _id: bookId };
  };
  Transaction.create = async (documents, options) => {
    created.push(...documents);
    createOptions = options;
    return documents;
  };

  try {
    const response = await invoke(
      controller.issueBook,
      request(
        { id: String(studentId), role: "student" },
        { body: { bookId: String(bookId) } },
      ),
    );
    assert.equal(response.statusCode, 201);
    assert.equal(String(created[0].user), String(studentId));
    assert.equal(stockFilter.availableCopies.$gt, 0);
    assert.equal(stockUpdate.$inc.availableCopies, -1);
    assert.equal(stockOptions.session, session);
    assert.equal(createOptions.session, session);
    assert.equal(ended, true);
  } finally {
    mongoose.startSession = originalStartSession;
    Book.findOneAndUpdate = originalBookFindOneAndUpdate;
    Transaction.create = originalTransactionCreate;
  }
});

test("students cannot issue for another user", async () => {
  const studentId = new mongoose.Types.ObjectId();
  let sessionStarted = false;
  const originalStartSession = mongoose.startSession;
  mongoose.startSession = async () => {
    sessionStarted = true;
    throw new Error("A transaction must not start for a forbidden request.");
  };

  try {
    const response = await invoke(
      controller.issueBook,
      request(
        { id: String(studentId), role: "student" },
        {
          body: {
            bookId: String(new mongoose.Types.ObjectId()),
            userId: String(new mongoose.Types.ObjectId()),
          },
        },
      ),
    );
    assert.equal(response.statusCode, 403);
    assert.equal(sessionStarted, false);
  } finally {
    mongoose.startSession = originalStartSession;
  }
});

test("staff can issue only to an existing student account", async () => {
  const originalFindById = User.findById;
  const borrowerId = new mongoose.Types.ObjectId();
  User.findById = () => ({
    select: async () => ({ role: "librarian", status: "active" }),
  });

  try {
    const response = await invoke(
      controller.issueBook,
      request(
        { id: String(new mongoose.Types.ObjectId()), role: "admin" },
        {
          body: {
            bookId: String(new mongoose.Types.ObjectId()),
            userId: String(borrowerId),
          },
        },
      ),
    );
    assert.equal(response.statusCode, 400);
  } finally {
    User.findById = originalFindById;
  }
});

test("staff cannot issue books to inactive students", async () => {
  const originalFindById = User.findById;
  let sessionStarted = false;
  User.findById = () => ({
    select: async () => ({ role: "student", status: "inactive" }),
  });
  const originalStartSession = mongoose.startSession;
  mongoose.startSession = async () => {
    sessionStarted = true;
    throw new Error("A transaction must not start for an inactive student.");
  };

  try {
    const response = await invoke(
      controller.issueBook,
      request(
        { id: String(new mongoose.Types.ObjectId()), role: "librarian" },
        {
          body: {
            bookId: String(new mongoose.Types.ObjectId()),
            userId: String(new mongoose.Types.ObjectId()),
          },
        },
      ),
    );
    assert.equal(response.statusCode, 403);
    assert.equal(sessionStarted, false);
  } finally {
    User.findById = originalFindById;
    mongoose.startSession = originalStartSession;
  }
});

test("staff can issue a book on behalf of a valid student", async () => {
  const borrowerId = new mongoose.Types.ObjectId();
  const bookId = new mongoose.Types.ObjectId();
  const originalFindById = User.findById;
  const originalStartSession = mongoose.startSession;
  const originalBookFindOneAndUpdate = Book.findOneAndUpdate;
  const originalTransactionCreate = Transaction.create;
  let createdTransaction;
  User.findById = () => ({
    select: async () => ({ role: "student", status: "active" }),
  });
  mongoose.startSession = async () => ({
    withTransaction: async (operation) => operation(),
    endSession: async () => {},
  });
  Book.findOneAndUpdate = async () => ({ _id: bookId });
  Transaction.create = async (documents) => {
    createdTransaction = documents[0];
    return documents;
  };

  try {
    const response = await invoke(
      controller.issueBook,
      request(
        { id: String(new mongoose.Types.ObjectId()), role: "librarian" },
        { body: { bookId: String(bookId), userId: String(borrowerId) } },
      ),
    );
    assert.equal(response.statusCode, 201);
    assert.equal(String(createdTransaction.user), String(borrowerId));
  } finally {
    User.findById = originalFindById;
    mongoose.startSession = originalStartSession;
    Book.findOneAndUpdate = originalBookFindOneAndUpdate;
    Transaction.create = originalTransactionCreate;
  }
});

test("failed issue transaction aborts and closes the shared session", async () => {
  const borrowerId = new mongoose.Types.ObjectId();
  const bookId = new mongoose.Types.ObjectId();
  const originalFindById = User.findById;
  const originalStartSession = mongoose.startSession;
  const originalBookFindOneAndUpdate = Book.findOneAndUpdate;
  const originalTransactionCreate = Transaction.create;
  let aborted = false;
  let ended = false;
  let bookSession;
  let transactionSession;
  const session = {
    withTransaction: async (operation) => {
      try {
        await operation();
      } catch (error) {
        aborted = true;
        throw error;
      }
    },
    endSession: async () => {
      ended = true;
    },
  };
  User.findById = () => ({
    select: async () => ({ role: "student", status: "active" }),
  });
  mongoose.startSession = async () => session;
  Book.findOneAndUpdate = async (_filter, _update, options) => {
    bookSession = options.session;
    return { _id: bookId };
  };
  Transaction.create = async (_documents, options) => {
    transactionSession = options.session;
    throw Object.assign(new Error("transaction write failed"), { status: 409 });
  };

  try {
    const response = await invoke(
      controller.issueBook,
      request(
        { id: String(new mongoose.Types.ObjectId()), role: "librarian" },
        { body: { bookId: String(bookId), userId: String(borrowerId) } },
      ),
    );
    assert.equal(response.statusCode, 409);
    assert.equal(aborted, true);
    assert.equal(bookSession, session);
    assert.equal(transactionSession, session);
    assert.equal(ended, true);
  } finally {
    User.findById = originalFindById;
    mongoose.startSession = originalStartSession;
    Book.findOneAndUpdate = originalBookFindOneAndUpdate;
    Transaction.create = originalTransactionCreate;
  }
});

test("students cannot return another user's loan", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const transactionId = new mongoose.Types.ObjectId();
  const originalStartSession = mongoose.startSession;
  const originalFindOne = Transaction.findOne;
  const originalBookFindOneAndUpdate = Book.findOneAndUpdate;
  let inventoryUpdated = false;
  mongoose.startSession = async () => ({
    withTransaction: async (operation) => operation(),
    endSession: async () => {},
  });
  Transaction.findOne = () => ({
    session: async () => ({
      user: new mongoose.Types.ObjectId(),
      book: new mongoose.Types.ObjectId(),
    }),
  });
  Book.findOneAndUpdate = async () => {
    inventoryUpdated = true;
  };

  try {
    const response = await invoke(
      controller.returnBook,
      request(
        { id: String(studentId), role: "student" },
        { params: { id: String(transactionId) } },
      ),
    );
    assert.equal(response.statusCode, 403);
    assert.equal(inventoryUpdated, false);
  } finally {
    mongoose.startSession = originalStartSession;
    Transaction.findOne = originalFindOne;
    Book.findOneAndUpdate = originalBookFindOneAndUpdate;
  }
});

test("staff can return another user's active loan", async () => {
  const transactionId = new mongoose.Types.ObjectId();
  const borrowerId = new mongoose.Types.ObjectId();
  const originalStartSession = mongoose.startSession;
  const originalFindOne = Transaction.findOne;
  const originalExists = Transaction.exists;
  const originalBookFindOneAndUpdate = Book.findOneAndUpdate;
  let inventoryUpdated = false;
  let stockFilter;
  let stockUpdate;
  let stockSession;
  let transactionSession;
  let findSession;
  const session = {
    withTransaction: async (operation) => operation(),
    endSession: async () => {},
  };
  const transaction = {
    user: borrowerId,
    book: new mongoose.Types.ObjectId(),
    dueDate: new Date("2099-01-15T00:00:00.000Z"),
    save: async (options) => {
      transactionSession = options.session;
      return transaction;
    },
  };
  mongoose.startSession = async () => session;
  Transaction.findOne = () => ({
    session: async (value) => {
      findSession = value;
      return transaction;
    },
  });
  Book.findOneAndUpdate = async (filter, update, options) => {
    inventoryUpdated = true;
    stockFilter = filter;
    stockUpdate = update;
    stockSession = options.session;
    return { _id: transaction.book };
  };

  try {
    const response = await invoke(
      controller.returnBook,
      request(
        { id: String(new mongoose.Types.ObjectId()), role: "admin" },
        { params: { id: String(transactionId) } },
      ),
    );
    assert.equal(response.statusCode, 200);
    assert.equal(inventoryUpdated, true);
    assert.ok(stockFilter.$expr);
    assert.equal(stockUpdate.$inc.availableCopies, 1);
    assert.equal(findSession, session);
    assert.equal(stockSession, session);
    assert.equal(transactionSession, session);
    assert.equal(transaction.status, "returned");
  } finally {
    mongoose.startSession = originalStartSession;
    Transaction.findOne = originalFindOne;
    Transaction.exists = originalExists;
    Book.findOneAndUpdate = originalBookFindOneAndUpdate;
  }
});

test("duplicate return does not increase inventory again", async () => {
  const originalStartSession = mongoose.startSession;
  const originalFindOne = Transaction.findOne;
  const originalExists = Transaction.exists;
  const originalBookFindOneAndUpdate = Book.findOneAndUpdate;
  let inventoryUpdated = false;
  const session = {
    withTransaction: async (operation) => operation(),
    endSession: async () => {},
  };
  mongoose.startSession = async () => session;
  Transaction.findOne = () => ({
    session: async () => null,
  });
  Transaction.exists = () => ({
    session: async () => true,
  });
  Book.findOneAndUpdate = async () => {
    inventoryUpdated = true;
  };

  try {
    const response = await invoke(
      controller.returnBook,
      request(
        { id: String(new mongoose.Types.ObjectId()), role: "librarian" },
        { params: { id: String(new mongoose.Types.ObjectId()) } },
      ),
    );
    assert.equal(response.statusCode, 409);
    assert.equal(inventoryUpdated, false);
  } finally {
    mongoose.startSession = originalStartSession;
    Transaction.findOne = originalFindOne;
    Transaction.exists = originalExists;
    Book.findOneAndUpdate = originalBookFindOneAndUpdate;
  }
});

test("returns persist the correct on-time and overdue fine", async () => {
  const originalStartSession = mongoose.startSession;
  const originalFindOne = Transaction.findOne;
  const originalBookFindOneAndUpdate = Book.findOneAndUpdate;
  const today = calendarDate(new Date());
  let transaction;
  mongoose.startSession = async () => ({
    withTransaction: async (operation) => operation(),
    endSession: async () => {},
  });
  Transaction.findOne = () => ({
    session: async () => transaction,
  });
  Book.findOneAndUpdate = async () => ({ _id: new mongoose.Types.ObjectId() });

  try {
    for (const { dueDaysFromToday, expectedFine } of [
      { dueDaysFromToday: 1, expectedFine: 0 },
      { dueDaysFromToday: -2, expectedFine: 2 * DAILY_OVERDUE_FINE },
    ]) {
      transaction = {
        user: new mongoose.Types.ObjectId(),
        book: new mongoose.Types.ObjectId(),
        dueDate: addCalendarDays(today, dueDaysFromToday),
        status: "issued",
        fineAmount: 0,
        save: async () => transaction,
      };
      const response = await invoke(
        controller.returnBook,
        request(
          { id: String(new mongoose.Types.ObjectId()), role: "librarian" },
          { params: { id: String(new mongoose.Types.ObjectId()) } },
        ),
      );
      assert.equal(response.statusCode, 200);
      assert.equal(transaction.fineAmount, expectedFine);
      assert.equal(response.body.item.fineAmount, expectedFine);
      assert.equal(transaction.status, "returned");
    }
  } finally {
    mongoose.startSession = originalStartSession;
    Transaction.findOne = originalFindOne;
    Book.findOneAndUpdate = originalBookFindOneAndUpdate;
  }
});
