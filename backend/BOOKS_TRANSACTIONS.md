# Books and Transactions API Integration

The modules are intentionally not registered in `app.js`. Once the host User model and JWT middleware are available, register them with the following interface:

```js
const createBooksRouter = require("./routes/books");
const createTransactionsRouter = require("./routes/transactions");

app.use("/api/books", createBooksRouter({ authenticate: jwtMiddleware }));
app.use("/api/transactions", createTransactionsRouter({ authenticate: jwtMiddleware }));
```

`authenticate` must be Express middleware that rejects unauthenticated requests by responding or calling `next(error)`. Write routes always require it. The host application must register a Mongoose model named `User`; issue requests identify the borrower with `userId` in the JSON body. The User model and JWT implementation are deliberately not supplied here.

## Endpoints

- `GET /api/books?search=&category=&sortBy=title&order=asc&page=1&limit=20`
- `GET /api/books/:id`
- `POST /api/books`, `PATCH /api/books/:id`, `DELETE /api/books/:id`
- `GET /api/transactions?userId=&bookId=&status=`
- `GET /api/transactions/:id`
- `POST /api/transactions/issue` with `{ "bookId": "...", "userId": "..." }`
- `POST /api/transactions/:id/return`

`totalCopies` must be a non-negative integer. It defaults to `1` when omitted during book creation; a new book's `availableCopies` is initialized to that total. `availableCopies` is managed by the API and cannot be supplied on create or patch. Updating `totalCopies` preserves the number of issued copies by adjusting availability by the same amount; reducing the total below the issued-copy count is rejected with `409 Conflict`.

Issue and return operations require MongoDB transaction support (a replica set or sharded cluster), because the book stock change and transaction write are committed atomically. A successful issue decreases availability once. Returning an active transaction increases availability once; a repeated return is rejected with `409 Conflict` and does not change stock. If either database write fails, the transaction rolls back both changes.

## Loan and Fine Policy

The existing demo behavior sets a 14-calendar-day loan period and charges ₹10 per late calendar day. The due date itself is not late; the first fine is applied on the following calendar day. The API normalizes loan dates to UTC calendar days to avoid server-timezone-dependent results. These defaults can be configured with positive integer environment variables `LOAN_PERIOD_DAYS` and `DAILY_OVERDUE_FINE`. No `.env` file is read by this module, and no records are seeded or migrated.