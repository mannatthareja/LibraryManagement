const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const test = require("node:test");
const Book = require("../models/Book");
const controller = require("../controllers/booksController");

async function invoke(handler, { params = {}, query = {}, body = {} } = {}) {
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
  await handler({ params, query, body }, res, (error) => {
    throw error;
  });
  return res;
}

function validBook(overrides = {}) {
  return {
    title: "Test Book",
    author: "Test Author",
    isbn: "9780000000001",
    category: "Testing",
    ...overrides,
  };
}

test("book creation accepts integer totalCopies and initializes availability", async () => {
  const originalCreate = Book.create;
  let saved;
  Book.create = async (payload) => {
    saved = payload;
    return { ...payload, _id: new mongoose.Types.ObjectId() };
  };

  try {
    const response = await invoke(controller.createBook, {
      body: validBook({ totalCopies: "4" }),
    });
    assert.equal(response.statusCode, 201);
    assert.equal(saved.totalCopies, 4);
    assert.equal(saved.availableCopies, 4);
    assert.equal(response.body.item.availableCopies, 4);
  } finally {
    Book.create = originalCreate;
  }
});

test("book creation rejects decimal and negative totalCopies", async () => {
  const originalCreate = Book.create;
  let createCalled = false;
  Book.create = async () => {
    createCalled = true;
  };

  try {
    for (const totalCopies of [1.5, -1, "", null]) {
      const response = await invoke(controller.createBook, {
        body: validBook({ totalCopies }),
      });
      assert.equal(response.statusCode, 400);
      assert.match(response.body.error, /totalCopies must be a non-negative integer/);
    }
    assert.equal(createCalled, false);
  } finally {
    Book.create = originalCreate;
  }
});

test("book creation does not allow clients to set availableCopies", async () => {
  const response = await invoke(controller.createBook, {
    body: validBook({ totalCopies: 3, availableCopies: 99 }),
  });
  assert.equal(response.statusCode, 400);
  assert.match(response.body.error, /availableCopies is managed automatically/);
});

test("book totalCopies update preserves issued copies and never exceeds total", async () => {
  const originalFindById = Book.findById;
  const originalFindOneAndUpdate = Book.findOneAndUpdate;
  const bookId = new mongoose.Types.ObjectId();
  let update;
  let filter;
  Book.findById = async () => ({ _id: bookId, totalCopies: 5, availableCopies: 3 });
  Book.findOneAndUpdate = async (query, changes) => {
    filter = query;
    update = changes;
    return {
      _id: bookId,
      totalCopies: changes.$set.totalCopies,
      availableCopies: 3 + changes.$inc.availableCopies,
    };
  };

  try {
    const response = await invoke(controller.updateBook, {
      params: { id: String(bookId) },
      body: { totalCopies: "7" },
    });
    const nextTotal = response.body.item.totalCopies;
    const nextAvailable = response.body.item.availableCopies;
    const issuedBefore = 5 - 3;
    const issuedAfter = nextTotal - nextAvailable;

    assert.equal(response.statusCode, 200);
    assert.equal(filter.totalCopies, 5);
    assert.equal(update.$inc.availableCopies, 2);
    assert.equal(issuedAfter, issuedBefore);
    assert.ok(nextAvailable <= nextTotal);
  } finally {
    Book.findById = originalFindById;
    Book.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("book totalCopies update rejects decimal and negative values", async () => {
  const originalFindById = Book.findById;
  const originalFindOneAndUpdate = Book.findOneAndUpdate;
  let updateCalled = false;
  Book.findById = async () => ({
    _id: new mongoose.Types.ObjectId(),
    totalCopies: 5,
    availableCopies: 3,
  });
  Book.findOneAndUpdate = async () => {
    updateCalled = true;
  };

  try {
    for (const totalCopies of [1.5, -1, "", null]) {
      const response = await invoke(controller.updateBook, {
        params: { id: new mongoose.Types.ObjectId().toString() },
        body: { totalCopies },
      });
      assert.equal(response.statusCode, 400);
      assert.match(response.body.error, /totalCopies must be a non-negative integer/);
    }
    assert.equal(updateCalled, false);
  } finally {
    Book.findById = originalFindById;
    Book.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("book update does not allow clients to change availableCopies", async () => {
  const originalFindById = Book.findById;
  Book.findById = async () => ({
    _id: new mongoose.Types.ObjectId(),
    totalCopies: 5,
    availableCopies: 3,
  });

  try {
    const response = await invoke(controller.updateBook, {
      params: { id: new mongoose.Types.ObjectId().toString() },
      body: { availableCopies: 5 },
    });
    assert.equal(response.statusCode, 400);
    assert.match(response.body.error, /availableCopies is managed/);
  } finally {
    Book.findById = originalFindById;
  }
});

test("book totalCopies cannot be reduced below the number of issued copies", async () => {
  const originalFindById = Book.findById;
  const originalFindOneAndUpdate = Book.findOneAndUpdate;
  const bookId = new mongoose.Types.ObjectId();
  const existing = { _id: bookId, totalCopies: 5, availableCopies: 2 };
  let findCount = 0;
  Book.findById = () => {
    findCount += 1;
    if (findCount === 1) return Promise.resolve(existing);
    return { select: async () => ({ _id: bookId }) };
  };
  Book.findOneAndUpdate = async () => null;

  try {
    const response = await invoke(controller.updateBook, {
      params: { id: String(bookId) },
      body: { totalCopies: 2 },
    });

    assert.equal(response.statusCode, 409);
    assert.equal(existing.totalCopies - existing.availableCopies, 3);
    assert.ok(existing.availableCopies <= existing.totalCopies);
  } finally {
    Book.findById = originalFindById;
    Book.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
