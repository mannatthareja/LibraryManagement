const mongoose = require("mongoose");
const Book = require("../models/Book");
const Transaction = require("../models/Transaction");
const {
  LOAN_PERIOD_DAYS,
  addCalendarDays,
  calculateFine,
  calendarDate,
  currentStatusAndFine,
} = require("./loanPolicy");
const { httpError, sendControllerError } = require("./httpErrors");

function objectId(value, label) {
  if (!mongoose.isValidObjectId(value)) throw httpError(400, `${label} is invalid.`);
  return new mongoose.Types.ObjectId(value);
}

function userModel() {
  try {
    return mongoose.model("User");
  } catch {
    throw httpError(503, 'The host application must register its Mongoose "User" model.');
  }
}

async function listTransactions(req, res, next) {
  try {
    const filter = {};
    if (req.query.userId) filter.user = objectId(req.query.userId, "userId");
    if (req.query.bookId) filter.book = objectId(req.query.bookId, "bookId");
    let requestedStatus;
    if (req.query.status) {
      if (!["issued", "overdue", "returned"].includes(req.query.status)) {
        throw httpError(400, "status is invalid.");
      }
      requestedStatus = req.query.status;
      filter.status =
        requestedStatus === "returned"
          ? "returned"
          : { $in: ["issued", "overdue"] };
    }

    const transactions = await Transaction.find(filter)
      .populate("book")
      .sort({ issueDate: -1, _id: -1 });
    let items = transactions.map((transaction) => {
      const item = transaction.toObject();
      Object.assign(item, currentStatusAndFine(transaction));
      return item;
    });
    if (requestedStatus) {
      items = items.filter((item) => item.status === requestedStatus);
    }
    return res.json({ items });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}

async function getTransaction(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, "Transaction ID is invalid.");
    const transaction = await Transaction.findById(req.params.id).populate("book");
    if (!transaction) throw httpError(404, "Transaction not found.");
    const item = transaction.toObject();
    Object.assign(item, currentStatusAndFine(transaction));
    return res.json({ item });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}

async function issueBook(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const bookId = objectId(req.body?.bookId, "bookId");
    const borrowerId = objectId(req.body?.userId, "userId");
    const User = userModel();
    const borrowerExists = await User.exists({ _id: borrowerId });
    if (!borrowerExists) throw httpError(404, "User not found.");

    let transaction;
    await session.withTransaction(async () => {
      const book = await Book.findOneAndUpdate(
        { _id: bookId, availableCopies: { $gt: 0 } },
        { $inc: { availableCopies: -1 } },
        { new: true, session },
      );
      if (!book) {
        const exists = await Book.exists({ _id: bookId }).session(session);
        throw httpError(exists ? 409 : 404, exists ? "No copies are currently available." : "Book not found.");
      }

      const issueDate = calendarDate(new Date());
      const dueDate = addCalendarDays(issueDate, LOAN_PERIOD_DAYS);
      [transaction] = await Transaction.create(
        [{ book: book._id, user: borrowerId, issueDate, dueDate, status: "issued", fineAmount: 0 }],
        { session },
      );
    });

    return res.status(201).json({ item: transaction });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  } finally {
    await session.endSession();
  }
}

async function returnBook(req, res, next) {
  const session = await mongoose.startSession();
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, "Transaction ID is invalid.");

    let returnedTransaction;
    await session.withTransaction(async () => {
      const transaction = await Transaction.findOne({
        _id: req.params.id,
        status: { $in: ["issued", "overdue"] },
      }).session(session);
      if (!transaction) {
        const exists = await Transaction.exists({ _id: req.params.id }).session(session);
        throw httpError(exists ? 409 : 404, exists ? "Transaction is already returned." : "Transaction not found.");
      }

      const returnDate = calendarDate(new Date());
      const book = await Book.findOneAndUpdate(
        {
          _id: transaction.book,
          $expr: { $lt: ["$availableCopies", "$totalCopies"] },
        },
        { $inc: { availableCopies: 1 } },
        { new: true, session },
      );
      if (!book) throw httpError(409, "Book stock is inconsistent; return was not applied.");

      const fineAmount = calculateFine(transaction.dueDate, returnDate);
      transaction.returnDate = returnDate;
      transaction.status = "returned";
      transaction.fineAmount = fineAmount;
      returnedTransaction = await transaction.save({ session });
    });

    return res.json({ item: returnedTransaction });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  } finally {
    await session.endSession();
  }
}

module.exports = { listTransactions, getTransaction, issueBook, returnBook };