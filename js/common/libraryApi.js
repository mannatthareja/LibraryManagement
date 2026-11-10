function normalizeBookRecord(book) {
  const record = { ...book, id: book.id || book._id };
  record.status = Number(record.availableCopies) > 0 ? "available" : "unavailable";
  return record;
}

function normalizeTransactionRecord(transaction) {
  const book = transaction.book && typeof transaction.book === "object"
    ? normalizeBookRecord(transaction.book)
    : null;
  return {
    ...transaction,
    id: transaction.id || transaction._id,
    userId: transaction.userId || transaction.user?._id || transaction.user,
    bookId: book?.id || transaction.bookId || transaction.book,
    book,
    fine: Number(transaction.fineAmount ?? transaction.fine ?? 0),
  };
}

function normalizeBookRequestRecord(request) {
  const book = request.book && typeof request.book === "object"
    ? normalizeBookRecord(request.book)
    : null;
  const user = request.user && typeof request.user === "object"
    ? request.user
    : null;
  return {
    ...request,
    id: request.id || request._id,
    userId: request.userId || user?.id || user?._id || request.user,
    bookId: book?.id || request.bookId || request.book,
    book,
    user,
    reviewedById:
      request.reviewedById ||
      request.reviewedBy?.id ||
      request.reviewedBy?._id ||
      request.reviewedBy ||
      null,
    transactionId:
      request.transactionId ||
      request.transaction?.id ||
      request.transaction?._id ||
      request.transaction ||
      null,
  };
}

async function listApiBooks(filters = {}) {
  const params = new URLSearchParams({ page: "1", limit: "100" });
  if (filters.search) params.set("search", filters.search);
  if (filters.category) params.set("category", filters.category);
  params.set("sortBy", filters.sortBy || "title");
  params.set("order", filters.order || "asc");
  const result = await apiRequest(`/api/books?${params.toString()}`);
  const items = Array.isArray(result?.items) ? result.items : [];
  for (let page = 2; page <= Number(result?.pages || 1); page += 1) {
    params.set("page", String(page));
    const next = await apiRequest(`/api/books?${params.toString()}`);
    if (Array.isArray(next?.items)) items.push(...next.items);
  }
  return {
    ...result,
    items: items.map(normalizeBookRecord),
  };
}

async function getApiBook(id) {
  const result = await apiRequest(`/api/books/${encodeURIComponent(id)}`);
  return result?.item ? normalizeBookRecord(result.item) : null;
}

async function createApiBook(book) {
  const result = await apiRequest("/api/books", {
    method: "POST",
    body: JSON.stringify(book),
  });
  return result?.item ? normalizeBookRecord(result.item) : null;
}

async function updateApiBook(id, book) {
  const result = await apiRequest(`/api/books/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(book),
  });
  return result?.item ? normalizeBookRecord(result.item) : null;
}

async function deleteApiBook(id) {
  await apiRequest(`/api/books/${encodeURIComponent(id)}`, { method: "DELETE" });
}

async function listApiTransactions(filters = {}) {
  const params = new URLSearchParams();
  if (filters.userId) params.set("userId", filters.userId);
  if (filters.bookId) params.set("bookId", filters.bookId);
  if (filters.status) params.set("status", filters.status);
  const query = params.toString();
  const result = await apiRequest(`/api/transactions${query ? `?${query}` : ""}`);
  return Array.isArray(result?.items)
    ? result.items.map(normalizeTransactionRecord)
    : [];
}

async function issueApiBook(bookId, userId) {
  const result = await apiRequest("/api/transactions/issue", {
    method: "POST",
    body: JSON.stringify({ bookId, userId }),
  });
  return result?.item ? normalizeTransactionRecord(result.item) : null;
}

async function returnApiBook(transactionId) {
  const result = await apiRequest(
    `/api/transactions/${encodeURIComponent(transactionId)}/return`,
    { method: "POST" },
  );
  return result?.item ? normalizeTransactionRecord(result.item) : null;
}

async function listApiBookRequests(filters = {}) {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  const query = params.toString();
  const result = await apiRequest(
    `/api/book-requests${query ? `?${query}` : ""}`,
  );
  return Array.isArray(result?.items)
    ? result.items.map(normalizeBookRequestRecord)
    : [];
}

async function createApiBookRequest(bookId) {
  const result = await apiRequest("/api/book-requests", {
    method: "POST",
    body: JSON.stringify({ bookId }),
  });
  return result?.item ? normalizeBookRequestRecord(result.item) : null;
}

async function reviewApiBookRequest(requestId, decision) {
  if (!["approve", "reject"].includes(decision)) {
    throw new Error("Book request decision is invalid.");
  }
  const result = await apiRequest(
    `/api/book-requests/${encodeURIComponent(requestId)}/${decision}`,
    { method: "PATCH" },
  );
  return result?.item ? normalizeBookRequestRecord(result.item) : null;
}

function setApiStatus(element, message, state = "info") {
  if (!element) return;
  element.textContent = message;
  element.dataset.state = state;
  element.setAttribute("role", state === "error" ? "alert" : "status");
}

function setApiLoading(element, isLoading) {
  if (!element) return;
  element.setAttribute("aria-busy", String(isLoading));
}

function isMongoObjectId(value) {
  return /^[a-f\d]{24}$/i.test(String(value || ""));
}

function escapeApiHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
