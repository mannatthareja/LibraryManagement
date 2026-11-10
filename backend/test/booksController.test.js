const test = require("node:test");
const assert = require("node:assert/strict");
const Book = require("../models/Book");
const booksController = require("../controllers/booksController");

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
  await handler(req, res, (error) => {
    throw error;
  });
  return res;
}

function makeBook(overrides = {}) {
  return new Book({
    title: "Test Book",
    author: "Test Author",
    isbn: "TEST-BOOK",
    category: "Testing",
    totalCopies: 5,
    availableCopies: 2,
    ...overrides,
  });
}

test("createBook accepts integer totalCopies and initializes availableCopies", async () => {
  const originalCreate = Book.create;
  let created;
  Book.create = async (payload) => {
    created = new Book(payload);
    await created.validate();
    return created;
  };

  try {
    const res = await callController(booksController.createBook, {
      body: {
        title: "Test Book",
        author: "Test Author",
        isbn: "TEST-BOOK",
        category: "Testing",
        totalCopies: 4,
      },
    });

    assert.equal(res.statusCode, 201);
    assert.equal(created.totalCopies, 4);
    assert.equal(created.availableCopies, 4);
    assert.equal(res.body.item.availableCopies, 4);
  } finally {
    Book.create = originalCreate;
  }
});

test("createBook rejects decimal and negative totalCopies", async () => {
  const originalCreate = Book.create;
  Book.create = async (payload) => {
    const book = new Book(payload);
    await book.validate();
    return book;
  };

  try {
    for (const totalCopies of [1.5, -1]) {
      const res = await callController(booksController.createBook, {
        body: {
          title: "Invalid Book",
          author: "Test Author",
          isbn: `INVALID-${totalCopies}`,
          category: "Testing",
          totalCopies,
        },
      });

      assert.equal(res.statusCode, 400);
      assert.match(res.body.error, /totalCopies/);
    }
  } finally {
    Book.create = originalCreate;
  }
});

test("createBook rejects client-supplied availableCopies", async () => {
  const originalCreate = Book.create;
  let createCalled = false;
  Book.create = async () => {
    createCalled = true;
    return makeBook();
  };

  try {
    const res = await callController(booksController.createBook, {
      body: { title: "Test Book", totalCopies: 3, availableCopies: -1 },
    });

    assert.equal(res.statusCode, 400);
    assert.match(res.body.error, /availableCopies is managed automatically/);
    assert.equal(createCalled, false);
  } finally {
    Book.create = originalCreate;
  }
});

test("updateBook changes integer totalCopies without changing issued-copy count", async () => {
  const originalFindById = Book.findById;
  const originalFindOneAndUpdate = Book.findOneAndUpdate;
  const existing = makeBook({ totalCopies: 5, availableCopies: 2 });
  let updateArgs;
  Book.findById = async () => existing;
  Book.findOneAndUpdate = async (filter, update, options) => {
    updateArgs = { filter, update, options };
    existing.totalCopies = update.$set.totalCopies;
    existing.availableCopies += update.$inc.availableCopies;
    return existing;
  };

  try {
    const res = await callController(booksController.updateBook, {
      params: { id: existing._id.toString() },
      body: { totalCopies: 7 },
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.item.totalCopies, 7);
    assert.equal(res.body.item.availableCopies, 4);
    assert.ok(res.body.item.availableCopies <= res.body.item.totalCopies);
    assert.equal(
      res.body.item.totalCopies - res.body.item.availableCopies,
      3,
      "the number of issued copies should remain unchanged",
    );
    assert.equal(updateArgs.update.$inc.availableCopies, 2);
    assert.ok(updateArgs.filter.$expr);
    assert.equal(updateArgs.options.runValidators, true);
  } finally {
    Book.findById = originalFindById;
    Book.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("updateBook rejects decimal and negative totalCopies", async () => {
  const originalFindById = Book.findById;
  const originalFindOneAndUpdate = Book.findOneAndUpdate;
  const existing = makeBook();
  let updateCalled = false;
  Book.findById = async () => existing;
  Book.findOneAndUpdate = async () => {
    updateCalled = true;
    return existing;
  };

  try {
    for (const totalCopies of [2.5, -1]) {
      const res = await callController(booksController.updateBook, {
        params: { id: existing._id.toString() },
        body: { totalCopies },
      });

      assert.equal(res.statusCode, 400);
      assert.match(res.body.error, /non-negative integer/);
    }
    assert.equal(updateCalled, false);
  } finally {
    Book.findById = originalFindById;
    Book.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("updateBook rejects client-supplied availableCopies", async () => {
  const originalFindById = Book.findById;
  const originalFindOneAndUpdate = Book.findOneAndUpdate;
  let findCalled = false;
  Book.findById = async () => {
    findCalled = true;
    return makeBook();
  };
  Book.findOneAndUpdate = async () => {
    throw new Error("findOneAndUpdate should not be called");
  };

  try {
    const res = await callController(booksController.updateBook, {
      params: { id: "012345678901234567890123" },
      body: { availableCopies: -1 },
    });

    assert.equal(res.statusCode, 400);
    assert.match(res.body.error, /availableCopies is managed/);
    assert.equal(findCalled, false);
  } finally {
    Book.findById = originalFindById;
    Book.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("updateBook cannot reduce totalCopies below issued copies", async () => {
  const originalFindById = Book.findById;
  const originalFindOneAndUpdate = Book.findOneAndUpdate;
  const existing = makeBook({ totalCopies: 5, availableCopies: 2 });
  let findCount = 0;
  Book.findById = () => {
    findCount += 1;
    if (findCount === 1) return Promise.resolve(existing);
    return { select: async () => ({ _id: existing._id }) };
  };
  Book.findOneAndUpdate = async () => null;

  try {
    const res = await callController(booksController.updateBook, {
      params: { id: existing._id.toString() },
      body: { totalCopies: 2 },
    });

    assert.equal(res.statusCode, 409);
    assert.equal(existing.totalCopies - existing.availableCopies, 3);
    assert.ok(existing.availableCopies <= existing.totalCopies);
  } finally {
    Book.findById = originalFindById;
    Book.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
