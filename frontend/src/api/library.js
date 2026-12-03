import client from "./client";

export function isBookId(id) {
  return /^[a-f0-9]{24}$/i.test(id || "");
}

function bookRecord(book) {
  return { ...book, id: String(book.id || book._id) };
}

function relatedRecord(record) {
  const book = record.book && typeof record.book === "object" ? bookRecord(record.book) : null;
  return {
    ...record,
    id: String(record.id || record._id),
    book,
    bookId: book?.id || record.bookId || record.book || null,
  };
}

export async function fetchBooks(signal) {
  const books = new Map();
  let page = 1;
  let pages;
  // Apply local filters after every server page has been collected.
  do {
    const { data } = await client.get("/books", {
      params: { page, limit: 100, sortBy: "createdAt", order: "asc" },
      signal,
    });
    data.items.map(bookRecord).forEach((book) => books.set(book.id, book));
    pages = data.pages;
    page += 1;
  } while (page <= pages);
  return [...books.values()];
}

export async function fetchBook(bookId, signal) {
  const { data } = await client.get("/books/" + encodeURIComponent(bookId), { signal });
  return bookRecord(data.item);
}

export async function fetchTransactions(signal) {
  const { data } = await client.get("/transactions", { signal });
  return data.items.map(relatedRecord);
}

export async function fetchRequests(signal) {
  const { data } = await client.get("/book-requests", { signal });
  return data.items.map(relatedRecord);
}

export async function submitRequest(bookId, signal) {
  const { data } = await client.post("/book-requests", { bookId }, { signal });
  return relatedRecord(data.item);
}

export async function createBook(values) {
  const { data } = await client.post("/books", values);
  return bookRecord(data.item);
}

export async function updateBook(bookId, values) {
  const { data } = await client.patch("/books/" + encodeURIComponent(bookId), values);
  return bookRecord(data.item);
}

export async function deleteBook(bookId) {
  await client.delete("/books/" + encodeURIComponent(bookId));
}

export async function reviewRequest(requestId, approve) {
  const action = approve ? "approve" : "reject";
  const { data } = await client.patch("/book-requests/" + encodeURIComponent(requestId) + "/" + action);
  return relatedRecord(data.item);
}

export async function issueBook(bookId, userId) {
  const { data } = await client.post("/transactions/issue", { bookId, userId });
  return relatedRecord(data.item);
}

export async function returnBook(transactionId) {
  const { data } = await client.post("/transactions/" + encodeURIComponent(transactionId) + "/return");
  return relatedRecord(data.item);
}
