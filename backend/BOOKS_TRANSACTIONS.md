# Books and Transactions API

The Books and Transactions routers are registered in `app.js` under
`/api/books` and `/api/transactions`. Authentication uses the existing
`authenticateToken` JWT middleware and the existing Mongoose `User` model.

Book reads are public. Creating, updating, or deleting a book requires an
authenticated librarian or admin. Students can list and retrieve only their
own transactions and return only their own loans; they cannot issue books
directly. Students submit book requests through `/api/book-requests`.
Librarians and admins may view and manage transactions across users and issue
books only to active student accounts. Only active loans can be returned.

## Endpoints

- `GET /api/books?search=&category=&sortBy=title&order=asc&page=1&limit=20`
  returns `{ "items": [...], "page": 1, "limit": 20, "total": 0, "pages": 0 }`.
- `GET /api/books/:id` returns `{ "item": {...} }`.
- `POST /api/books` (librarian/admin) returns `201 { "item": {...} }`.
- `PATCH /api/books/:id` (librarian/admin) returns `{ "item": {...} }`.
- `DELETE /api/books/:id` (librarian/admin) returns `204` with no body.
- `GET /api/transactions?userId=&bookId=&status=` returns `{ "items": [...] }`.
  Students are always scoped to their JWT identity; staff may optionally filter
  by borrower.
- `GET /api/transactions/:id` returns `{ "item": {...} }`, subject to ownership
  checks for students.
- `POST /api/transactions/issue` accepts
  `{ "bookId": "...", "userId": "..." }` for librarians and admins only.
  Students receive `403 Forbidden` and must submit a book request instead.
- `POST /api/transactions/:id/return` returns `{ "item": {...} }`.
- `GET /api/book-requests` returns the authenticated student's requests or all
  requests for librarians and admins. An optional `status` filter accepts
  `pending`, `approved`, or `rejected`.
- `POST /api/book-requests` (student) accepts `{ "bookId": "..." }` and creates
  a pending request for the authenticated student.
- `PATCH /api/book-requests/:id/approve` (librarian/admin) atomically creates
  the loan transaction, decrements availability, and marks the request approved.
- `PATCH /api/book-requests/:id/reject` (librarian/admin) marks a pending
  request rejected without changing inventory.

At most one pending request per student and book is allowed. Approval requires
an active student and an available copy. Approval uses a MongoDB transaction;
it requires a replica set or sharded cluster. A failure leaves both the request
and inventory unchanged.

Transaction records include borrower and book IDs, `issueDate`, `dueDate`,
`returnDate`, `status`, and `fineAmount`. Book records include `totalCopies`,
`availableCopies`, and `coverImage`; clients cannot set `availableCopies`
directly. `coverImage` contains a relative path such as
`assets/images/books/cleancode.jpg`, not image data. The frontend resolves it
from the website root so it works when served at `http://localhost:5500/`.
Known book titles are mapped to matching files in `assets/images/books/`;
unmatched titles use the existing fallback cover.
Book creation accepts `coverImage` only when it references one of the local
book-cover assets. When omitted, known titles are mapped automatically.
Updating a book preserves its current cover unless a new `coverImage` is
explicitly supplied; setting it to `null` clears it.

## Errors

- `400 Bad Request` — invalid IDs, filters, or request fields.
- `401 Unauthorized` — missing, invalid, or expired bearer token on a
  transaction or book-write endpoint.
- `403 Forbidden` — authenticated user lacks permission or a student attempts
  to access another user's transaction.
- `404 Not Found` — requested book, transaction, or student does not exist.
- `409 Conflict` — no available copies, a loan has already been returned, or
  inventory cannot be updated consistently.
- `500 Internal Server Error` — unexpected server-side failure.

Issue and return operations use Mongoose sessions and MongoDB transactions.
They require MongoDB running as a replica set or sharded cluster; standalone
MongoDB does not support these multi-document transactions. Book stock changes
and transaction writes are committed atomically; failures roll back both
changes. A successful issue decreases availability once. Returning an active
transaction increases availability once; a repeated return is rejected with
`409 Conflict` and does not change stock.

`totalCopies` must be a non-negative integer. It defaults to `1` when omitted
during book creation; a new book's `availableCopies` is initialized to that
total. `availableCopies` is managed by the API and cannot be supplied on create
or patch. Updating `totalCopies` preserves the number of issued copies by
adjusting availability by the same amount; reducing the total below the issued
copy count is rejected with `409 Conflict`.

## Loan and Fine Policy

The existing policy sets a 14-calendar-day loan period and charges ₹10 per
late calendar day by default. The due date itself is not late; the first fine
is applied on the following calendar day. The API normalizes loan dates to UTC
calendar days to avoid server-timezone-dependent results. These defaults can
be configured with positive integer environment variables `LOAN_PERIOD_DAYS`
and `DAILY_OVERDUE_FINE`. No records are seeded or migrated.