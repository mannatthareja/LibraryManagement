const Book = require("../models/Book");
const Transaction = require("../models/Transaction");
const {
  bookCoverForTitle,
  isValidBookCoverPath,
  resolveBookCover,
} = require("../utils/bookCovers");
const { httpError, sendControllerError } = require("./httpErrors");

const writableFields = [
  "catalogId",
  "title",
  "author",
  "isbn",
  "category",
  "year",
  "publisher",
  "description",
  "shelf",
  "rack",
  "floor",
  "totalCopies",
  "availableCopies",
  "rating",
  "popularity",
  "cover",
  "coverImage",
];
const sortableFields = new Set([
  "title",
  "author",
  "year",
  "category",
  "rating",
  "popularity",
  "createdAt",
]);

function pickFields(source, fields) {
  return Object.fromEntries(
    Object.entries(source).filter(([key]) => fields.includes(key)),
  );
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function nonNegativeInteger(value) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && !value.trim())
  ) {
    return null;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

async function listBooks(req, res, next) {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
    const filter = {};
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";

    if (search) {
      const pattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { title: pattern },
        { author: pattern },
        { isbn: pattern },
        { publisher: pattern },
      ];
    }
    if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");

    const sortField = req.query.sortBy || "title";
    const sortOrder = req.query.order || "asc";
    if (!sortableFields.has(sortField) || !["asc", "desc"].includes(sortOrder)) {
      throw httpError(400, "sortBy or order is invalid.");
    }

    const [items, total] = await Promise.all([
      Book.find(filter)
        .sort({ [sortField]: sortOrder === "asc" ? 1 : -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Book.countDocuments(filter),
    ]);

    return res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}

async function getBook(req, res, next) {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) throw httpError(404, "Book not found.");
    return res.json({ item: book });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}


async function createBook(req, res, next) {
  try {
    const payload = pickFields(req.body || {}, writableFields);

    if (Object.hasOwn(payload, "availableCopies")) {
      throw httpError(400, "availableCopies is managed automatically.");
    }

    const totalCopies = nonNegativeInteger(
      payload.totalCopies === undefined ? 1 : payload.totalCopies,
    );
    if (totalCopies === null) {
      throw httpError(400, "totalCopies must be a non-negative integer.");
    }

    payload.totalCopies = totalCopies;
    payload.availableCopies = totalCopies;
    payload.coverImage = resolveBookCover(
      payload.title,
      Object.hasOwn(payload, "coverImage") ? payload.coverImage : undefined,
    );

    const book = await Book.create(payload);

    return res.status(201).json({ item: book });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}


async function updateBook(req, res, next) {
  try {
    const body = req.body || {};
    const payload = pickFields(body, writableFields);
    if (Object.keys(payload).length === 0) throw httpError(400, "No supported book fields were provided.");
    if (Object.hasOwn(payload, "availableCopies")) {
      throw httpError(400, "availableCopies is managed by issue and return operations.");
    }

    const book = await Book.findById(req.params.id);
    if (!book) throw httpError(404, "Book not found.");
    if (Object.hasOwn(body, "coverImage")) {
      payload.coverImage = resolveBookCover(payload.title || book.title, body.coverImage);
    } else if (Object.hasOwn(payload, "title") && !book.coverImage) {
      payload.coverImage = bookCoverForTitle(payload.title);
    }
    if (
      Object.hasOwn(payload, "coverImage") &&
      payload.coverImage !== null &&
      !isValidBookCoverPath(payload.coverImage)
    ) {
      throw httpError(400, "coverImage must refer to an existing book cover asset.");
    }

    const filter = { _id: book._id };
    const update = { $set: payload };
    if (Object.hasOwn(payload, "totalCopies")) {
      const nextTotal = nonNegativeInteger(payload.totalCopies);
      if (nextTotal === null) {
        throw httpError(400, "totalCopies must be a non-negative integer.");
      }
      payload.totalCopies = nextTotal;
      filter.totalCopies = book.totalCopies;
      filter.$expr = {
        $lte: [{ $subtract: ["$totalCopies", "$availableCopies"] }, nextTotal],
      };
      update.$inc = { availableCopies: nextTotal - book.totalCopies };
    }

    const updatedBook = await Book.findOneAndUpdate(filter, update, {
      new: true,
      runValidators: true,
    });
    if (!updatedBook) {
      const current = await Book.findById(book._id).select("_id");
      if (!current) throw httpError(404, "Book not found.");
      throw httpError(409, "Inventory changed concurrently or totalCopies cannot be less than issued copies.");
    }
    return res.json({ item: updatedBook });
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}

async function deleteBook(req, res, next) {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) throw httpError(404, "Book not found.");
    const hasOpenLoans = await Transaction.exists({
      book: book._id,
      status: { $in: ["issued", "overdue"] },
    });
    if (hasOpenLoans) throw httpError(409, "Book has active loans and cannot be deleted.");
    await Book.deleteOne({ _id: book._id });
    return res.status(204).end();
  } catch (error) {
    return sendControllerError(error, req, res, next);
  }
}

module.exports = { listBooks, getBook, createBook, updateBook, deleteBook };