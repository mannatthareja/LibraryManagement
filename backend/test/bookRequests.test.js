const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const test = require("node:test");
const Book = require("../models/Book");
const BookRequest = require("../models/BookRequest");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const controller = require("../controllers/bookRequestsController");
const { LOAN_PERIOD_DAYS } = require("../controllers/loanPolicy");

function response() {
  return {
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
}

async function invoke(handler, req) {
  const res = response();
  await handler(req, res, (error) => {
    throw error;
  });
  return res;
}

function request(user, { params = {}, query = {}, body = {} } = {}) {
  return { user, params, query, body };
}

function installApprovalMocks({ copies = 1 } = {}) {
  const original = {
    startSession: mongoose.startSession,
    userFindById: User.findById,
    requestFindOne: BookRequest.findOne,
    requestExists: BookRequest.exists,
    requestFindOneAndUpdate: BookRequest.findOneAndUpdate,
    bookFindOneAndUpdate: Book.findOneAndUpdate,
    bookExists: Book.exists,
    transactionCreate: Transaction.create,
  };
  const session = {
    calls: 0,
    ended: false,
    async withTransaction(operation) {
      this.calls += 1;
      return operation();
    },
    async endSession() {
      this.ended = true;
    },
  };
  const book = {
    _id: new mongoose.Types.ObjectId(),
    availableCopies: copies,
    totalCopies: copies,
  };
  const studentId = new mongoose.Types.ObjectId();
  const requestId = new mongoose.Types.ObjectId();
  const reviewerId = new mongoose.Types.ObjectId();
  const requestRecord = {
    _id: requestId,
    user: studentId,
    book: book._id,
    status: "pending",
    async save(options) {
      assert.equal(options.session, session);
      return this;
    },
  };
  let transactionDocuments = [];
  let stockUpdates = 0;
  let requestExists = true;
  let transactionCreateOptions;

  mongoose.startSession = async () => session;
  User.findById = () => ({
    session: async (value) => {
      assert.equal(value, session);
      return { _id: studentId, role: "student", status: "active" };
    },
  });
  BookRequest.findOne = (filter) => {
    assert.equal(String(filter._id), String(requestId));
    assert.equal(filter.status, "pending");
    return {
      session: async (value) => {
        assert.equal(value, session);
        return requestExists ? requestRecord : null;
      },
    };
  };
  BookRequest.exists = () => ({
    session: async (value) => {
      assert.equal(value, session);
      return requestExists ? { _id: requestId } : null;
    },
  });
  Book.findOneAndUpdate = async (filter, update, options) => {
    stockUpdates += 1;
    assert.equal(String(filter._id), String(book._id));
    assert.equal(filter.availableCopies.$gt, 0);
    assert.equal(update.$inc.availableCopies, -1);
    assert.equal(options.session, session);
    if (book.availableCopies < 1) return null;
    book.availableCopies -= 1;
    return book;
  };
  Book.exists = () => ({
    session: async (value) => {
      assert.equal(value, session);
      return { _id: book._id };
    },
  });
  Transaction.create = async (documents, options) => {
    transactionDocuments = documents;
    transactionCreateOptions = options;
    return [{ ...documents[0], _id: new mongoose.Types.ObjectId() }];
  };

  return {
    session,
    book,
    requestRecord,
    studentId,
    requestId,
    reviewerId,
    get transactionDocuments() {
      return transactionDocuments;
    },
    get transactionCreateOptions() {
      return transactionCreateOptions;
    },
    get stockUpdates() {
      return stockUpdates;
    },
    setRequestExists(value) {
      requestExists = value;
    },
    restore() {
      mongoose.startSession = original.startSession;
      User.findById = original.userFindById;
      BookRequest.findOne = original.requestFindOne;
      BookRequest.exists = original.requestExists;
      BookRequest.findOneAndUpdate = original.requestFindOneAndUpdate;
      Book.findOneAndUpdate = original.bookFindOneAndUpdate;
      Book.exists = original.bookExists;
      Transaction.create = original.transactionCreate;
    },
  };
}

test("BookRequest schema allows one pending request per student and book", () => {
  const index = BookRequest.schema.indexes().find(
    ([fields, options]) =>
      fields.user === 1 && fields.book === 1 && options.unique === true,
  );
  assert.ok(index);
  assert.deepEqual(index[1].partialFilterExpression, { status: "pending" });

  const record = new BookRequest({
    user: new mongoose.Types.ObjectId(),
    book: new mongoose.Types.ObjectId(),
  });
  assert.equal(record.status, "pending");
  assert.ok(record.requestDate instanceof Date);
});

test("student creates a pending request for their authenticated identity", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const bookId = new mongoose.Types.ObjectId();
  const originalUserFindById = User.findById;
  const originalBookFindById = Book.findById;
  const originalCreate = BookRequest.create;
  let saved;
  User.findById = () => ({ select: async () => ({ role: "student", status: "active" }) });
  Book.findById = () => ({ select: async () => ({ _id: bookId, availableCopies: 2 }) });
  BookRequest.create = async (documents) => {
    saved = documents[0];
    return [{ ...saved, status: "pending" }];
  };

  try {
    const result = await invoke(
      controller.createBookRequest,
      request(
        { id: String(studentId), role: "student" },
        { body: { bookId: String(bookId), userId: String(new mongoose.Types.ObjectId()) } },
      ),
    );
    assert.equal(result.statusCode, 201);
    assert.equal(String(saved.user), String(studentId));
    assert.equal(String(saved.book), String(bookId));
    assert.equal(saved.status, undefined);
    assert.ok(saved.requestDate instanceof Date);
  } finally {
    User.findById = originalUserFindById;
    Book.findById = originalBookFindById;
    BookRequest.create = originalCreate;
  }
});

test("students list only their own book requests", async () => {
  const studentId = new mongoose.Types.ObjectId();
  const originalFind = BookRequest.find;
  let filter;
  BookRequest.find = (query) => {
    filter = query;
    return {
      populate() {
        return this;
      },
      sort: async () => [],
    };
  };

  try {
    const result = await invoke(
      controller.listBookRequests,
      request({ id: String(studentId), role: "student" }),
    );
    assert.equal(result.statusCode, 200);
    assert.equal(String(filter.user), String(studentId));
  } finally {
    BookRequest.find = originalFind;
  }
});

test("librarians and admins list all book requests", async () => {
  const originalFind = BookRequest.find;
  const queries = [];
  BookRequest.find = (query) => {
    queries.push(query);
    return {
      populate() {
        return this;
      },
      sort: async () => [],
    };
  };

  try {
    for (const role of ["librarian", "admin"]) {
      const result = await invoke(
        controller.listBookRequests,
        request({ id: String(new mongoose.Types.ObjectId()), role }),
      );
      assert.equal(result.statusCode, 200);
    }
    assert.deepEqual(queries, [{}, {}]);
  } finally {
    BookRequest.find = originalFind;
  }
});

test("only students can create requests and duplicate pending requests conflict", async () => {
  const librarianResult = await invoke(
    controller.createBookRequest,
    request(
      { id: String(new mongoose.Types.ObjectId()), role: "librarian" },
      { body: { bookId: String(new mongoose.Types.ObjectId()) } },
    ),
  );
  assert.equal(librarianResult.statusCode, 403);

  const studentId = new mongoose.Types.ObjectId();
  const bookId = new mongoose.Types.ObjectId();
  const originalUserFindById = User.findById;
  const originalBookFindById = Book.findById;
  const originalCreate = BookRequest.create;
  User.findById = () => ({ select: async () => ({ role: "student", status: "active" }) });
  Book.findById = () => ({ select: async () => ({ _id: bookId, availableCopies: 1 }) });
  BookRequest.create = async () => {
    throw Object.assign(new Error("duplicate pending request"), { code: 11000 });
  };

  try {
    const duplicate = await invoke(
      controller.createBookRequest,
      request(
        { id: String(studentId), role: "student" },
        { body: { bookId: String(bookId) } },
      ),
    );
    assert.equal(duplicate.statusCode, 409);
  } finally {
    User.findById = originalUserFindById;
    Book.findById = originalBookFindById;
    BookRequest.create = originalCreate;
  }
});

test("approval atomically creates the loan, decrements stock, and approves the request", async () => {
  const mocks = installApprovalMocks({ copies: 2 });
  try {
    const result = await invoke(
      controller.approveBookRequest,
      request(
        { id: String(mocks.reviewerId), role: "librarian" },
        { params: { id: String(mocks.requestId) } },
      ),
    );

    assert.equal(result.statusCode, 200);
    assert.equal(mocks.book.availableCopies, 1);
    assert.equal(mocks.stockUpdates, 1);
    assert.equal(mocks.transactionDocuments.length, 1);
    assert.equal(String(mocks.transactionDocuments[0].user), String(mocks.studentId));
    assert.equal(String(mocks.transactionDocuments[0].book), String(mocks.book._id));
    assert.equal(mocks.transactionCreateOptions.session, mocks.session);
    assert.equal(
      (mocks.transactionDocuments[0].dueDate - mocks.transactionDocuments[0].issueDate) /
        (24 * 60 * 60 * 1000),
      LOAN_PERIOD_DAYS,
    );
    assert.equal(mocks.requestRecord.status, "approved");
    assert.equal(String(mocks.requestRecord.reviewedBy), String(mocks.reviewerId));
    assert.ok(mocks.requestRecord.transaction);
    assert.equal(mocks.session.calls, 1);
    assert.equal(mocks.session.ended, true);
  } finally {
    mocks.restore();
  }
});

test("rejection updates request status without changing inventory", async () => {
  const originalFindOneAndUpdate = BookRequest.findOneAndUpdate;
  const originalExists = BookRequest.exists;
  const originalBookUpdate = Book.findOneAndUpdate;
  const requestId = new mongoose.Types.ObjectId();
  const reviewerId = new mongoose.Types.ObjectId();
  let changes;
  BookRequest.findOneAndUpdate = async (_filter, update) => {
    changes = update.$set;
    return { _id: requestId, ...changes };
  };
  BookRequest.exists = async () => ({ _id: requestId });
  Book.findOneAndUpdate = async () => {
    throw new Error("Rejection must not change book inventory.");
  };

  try {
    const result = await invoke(
      controller.rejectBookRequest,
      request(
        { id: String(reviewerId), role: "admin" },
        { params: { id: String(requestId) } },
      ),
    );
    assert.equal(result.statusCode, 200);
    assert.equal(changes.status, "rejected");
    assert.equal(String(changes.reviewedBy), String(reviewerId));
  } finally {
    BookRequest.findOneAndUpdate = originalFindOneAndUpdate;
    BookRequest.exists = originalExists;
    Book.findOneAndUpdate = originalBookUpdate;
  }
});

test("approval fails without an available copy and leaves the request pending", async () => {
  const mocks = installApprovalMocks({ copies: 0 });
  const originalBookFindOneAndUpdate = Book.findOneAndUpdate;
  Book.findOneAndUpdate = async () => null;
  try {
    const result = await invoke(
      controller.approveBookRequest,
      request(
        { id: String(mocks.reviewerId), role: "librarian" },
        { params: { id: String(mocks.requestId) } },
      ),
    );
    assert.equal(result.statusCode, 409);
    assert.equal(mocks.book.availableCopies, 0);
    assert.equal(mocks.transactionDocuments.length, 0);
    assert.equal(mocks.requestRecord.status, "pending");
    assert.equal(mocks.session.ended, true);
  } finally {
    Book.findOneAndUpdate = originalBookFindOneAndUpdate;
    mocks.restore();
  }
});

test("students cannot approve requests", async () => {
  let sessionStarted = false;
  const originalStartSession = mongoose.startSession;
  mongoose.startSession = async () => {
    sessionStarted = true;
    throw new Error("Students must not start approval transactions.");
  };
  try {
    const result = await invoke(
      controller.approveBookRequest,
      request(
        { id: String(new mongoose.Types.ObjectId()), role: "student" },
        { params: { id: String(new mongoose.Types.ObjectId()) } },
      ),
    );
    assert.equal(result.statusCode, 403);
    assert.equal(sessionStarted, false);
  } finally {
    mongoose.startSession = originalStartSession;
  }
});
