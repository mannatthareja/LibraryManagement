import assert from "node:assert/strict";
import test from "node:test";
import { interestOptions, recommendBooks } from "../src/pages/student/recommendations.js";

function book(id, category, extras = {}) {
  return { id, title: "Title " + id, category, availableCopies: 1, ...extras };
}

test("deduplicates actual catalog categories and normalizes spacing and case", () => {
  assert.deepEqual(interestOptions([book("a", "  Data   Science "), book("b", "data science"), book("c")]), [
    { key: "data science", label: "Data Science" },
  ]);
});

test("explicit interests outrank stronger history and available matches lead each tier", () => {
  const books = [
    book("a", "History", { popularity: 100 }),
    book("b", "Data Science", { availableCopies: 0 }),
    book("c", "data science"),
  ];
  const loans = Array.from({ length: 10 }, (_, index) => ({
    status: "returned", book: book("old-" + index, "History"),
  }));
  const result = recommendBooks({ books, interests: [" DATA   SCIENCE "], loans });
  assert.equal(result.mode, "interests");
  assert.deepEqual(result.items.map(({ id }) => id), ["c", "b", "a"]);
  assert.equal(result.items[0].score, 10);
});

test("counts distinct sources once per book using the strongest signal and supports catalog aliases", () => {
  const source = book("source", "History", { catalogId: "B01", author: "Ada Example" });
  const match = book("match", "Computing", { author: "ada example" });
  const result = recommendBooks({
    books: [source, match],
    wishlistIds: ["B01", "source"],
    loans: [{ id: "loan", book: source, status: "returned" }, { book: source, status: "returned" }],
    requests: [{ book: source, status: "approved", transaction: "loan" }],
  });
  assert.equal(result.mode, "activity");
  assert.equal(result.items.find(({ id }) => id === "match").score, 5);
  assert.deepEqual([...result.items.find(({ id }) => id === "match").matchedSources], ["history"]);
});

test("applies wishlist and both request weights and excludes current loans and active requests", () => {
  const books = [
    book("saved", "Science"), book("approved", "Science"), book("pending", "Science"), book("borrowed", "Mystery"),
    book("suggestion", "Science"), book("unrelated", "Art"),
  ];
  const result = recommendBooks({
    books,
    wishlistIds: ["saved"],
    loans: [{ book: books[3], status: "overdue" }],
    requests: [{ book: books[1], status: "approved" }, { book: books[2], status: "pending" }],
  });
  assert.deepEqual(result.items.map(({ id }) => id), ["saved", "suggestion"]);
  assert.equal(result.items[1].score, 4 + 3 + 2);
});

test("handles empty catalog, missing metadata, unmatched interests and deterministic general fallback", () => {
  assert.deepEqual(recommendBooks({}), { mode: "general", items: [] });
  const books = [
    ...Array.from({ length: 8 }, (_, index) => book(String(index), undefined, { title: "Same title" })),
    book("unavailable", "Computing", { availableCopies: 0, popularity: 90 }),
    book("untitled", "Computing", { title: "" }),
    book("0", undefined),
  ];
  const result = recommendBooks({ books, interests: ["Astronomy"] });
  assert.equal(result.mode, "unmatched");
  assert.deepEqual(result.items.map(({ id }) => id), ["0", "1", "2", "3", "4", "5"]);
});
