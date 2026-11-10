const mongoose = require("mongoose");
const Book = require("../models/Book");
const BookRequest = require("../models/BookRequest");
const Transaction = require("../models/Transaction");
const {
  LOAN_PERIOD_DAYS,
  addCalendarDays,
  calendarDate,
} = require("./loanPolicy");
const { httpError, sendControllerError } = require("./httpErrors");

function objectId(value, label) {
  if (!mongoose.isValidObjectId(value)) {
    throw httpError(400, `${label} is invalid.`);
  }
  return new mongoose.Types.ObjectId(value);
}

function userModel() {
  try {
    return mongoose.model("User");
  } catch {
    throw httpError(503, 'The host application must register its Mongoose "User" model.');
  }
}

function authenticatedUser(req) {
  const user = req.user;
  if (!user?.id || !["student", "librarian", "admin"].includes(user.role)) {
    throw httpError(401, "Authentication required.");
  }
  return user;
}

function staffUser(req) {
  const user = authenticatedUser(req);
  if (!["librarian", "admin"].includes(user.role)) {
    throw httpError(403, "Only librarians and admins may review book requests.");
  }
  return user;
}

async function listBookRequests(req, res, next) {
  try {
    const user = authenticatedUser(req);
    const filter = {};
    if (user.role === "student") {
      filter.user = objectId(user.id, "userId");
    }
    if (req.query.status) {
      if (!["pending", "approved", "rejected"].includes(req.query.status)) {
        throw httpError(400, "status is invalid.");
      }
      filter.status = req.query.status;
    }

    const items = await BookRequest.find(filter)
      .populate("book")
      .populate("user", "name institutionalId role")
      .populate("reviewedBy", "name institutionalId role")
      .sort({ requestDate: -1, _id: -1 });
    return res.json({ items });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}

async function createBookRequest(req, res, next) {
  try {
    const user = authenticatedUser(req);
    if (user.role !== "student") {
      throw httpError(403, "Only students may create book requests.");
    }

    const studentId = objectId(user.id, "userId");
    const bookId = objectId(req.body?.bookId, "bookId");
    const student = await userModel().findById(studentId).select("role status");
    if (!student || student.role !== "student") {
      throw httpError(403, "A valid student account is required.");
    }
    if (student.status !== "active") {
      throw httpError(403, "Only active students may request books.");
    }

    const book = await Book.findById(bookId).select("_id availableCopies");
    if (!book) throw httpError(404, "Book not found.");
    if (book.availableCopies < 1) {
      throw httpError(409, "No copies are currently available to request.");
    }

    const [item] = await BookRequest.create([
      { user: studentId, book: bookId, requestDate: calendarDate(new Date()) },
    ]);
    return res.status(201).json({ item });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}

async function findByIdInSession(model, id, session) {
  return model.findById(id).session(session);
}

async function approveBookRequest(req, res, next) {
  let session;
  try {
    const reviewer = staffUser(req);
    const requestId = objectId(req.params.id, "requestId");
    session = await mongoose.startSession();

    let approvedRequest;
    let issuedTransaction;
    await session.withTransaction(async () => {
      const request = await BookRequest.findOne({
        _id: requestId,
        status: "pending",
      }).session(session);
      if (!request) {
        const exists = await BookRequest.exists({ _id: requestId }).session(session);
        throw httpError(
          exists ? 409 : 404,
          exists ? "Book request is no longer pending." : "Book request not found.",
        );
      }

      const student = await findByIdInSession(userModel(), request.user, session);
      if (!student || student.role !== "student" || student.status !== "active") {
        throw httpError(409, "The requesting student account is not active.");
      }

      const book = await Book.findOneAndUpdate(
        { _id: request.book, availableCopies: { $gt: 0 } },
        { $inc: { availableCopies: -1 } },
        { new: true, session },
      );
      if (!book) {
        const exists = await Book.exists({ _id: request.book }).session(session);
        throw httpError(
          exists ? 409 : 404,
          exists ? "No copies are currently available." : "Book not found.",
        );
      }

      const issueDate = calendarDate(new Date());
      const dueDate = addCalendarDays(issueDate, LOAN_PERIOD_DAYS);
      [issuedTransaction] = await Transaction.create(
        [{
          book: book._id,
          user: request.user,
          issueDate,
          dueDate,
          status: "issued",
          fineAmount: 0,
        }],
        { session },
      );

      request.status = "approved";
      request.reviewedBy = objectId(reviewer.id, "reviewerId");
      request.reviewedAt = new Date();
      request.transaction = issuedTransaction._id;
      approvedRequest = await request.save({ session });
    });

    return res.json({ item: approvedRequest, transaction: issuedTransaction });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  } finally {
    if (session) await session.endSession();
  }
}

async function rejectBookRequest(req, res, next) {
  try {
    const reviewer = staffUser(req);
    const requestId = objectId(req.params.id, "requestId");
    const item = await BookRequest.findOneAndUpdate(
      { _id: requestId, status: "pending" },
      {
        $set: {
          status: "rejected",
          reviewedBy: objectId(reviewer.id, "reviewerId"),
          reviewedAt: new Date(),
        },
      },
      { new: true, runValidators: true },
    );
    if (!item) {
      const exists = await BookRequest.exists({ _id: requestId });
      throw httpError(
        exists ? 409 : 404,
        exists ? "Book request is no longer pending." : "Book request not found.",
      );
    }
    return res.json({ item });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}

module.exports = {
  listBookRequests,
  createBookRequest,
  approveBookRequest,
  rejectBookRequest,
};
