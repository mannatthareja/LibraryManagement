# LibBrigade

LibBrigade is a full-stack university library management system. It provides
role-based portals for administrators, librarians, and students, with a
MongoDB-backed catalog and circulation workflow.

## Features

- JWT sign-in with bcrypt-hashed passwords and role-specific dashboards.
- Admin management of student and librarian accounts.
- Book search, category filtering, sorting, availability, and staff CRUD.
- Transaction history, issue and return workflows, and inventory tracking.
- Calendar-based due dates and configurable overdue fines.
- Responsive vanilla JavaScript frontend and Express/Mongoose backend.

## Technology

- Frontend: HTML, CSS, vanilla JavaScript.
- Backend: Node.js, Express.
- Database: MongoDB with Mongoose.
- Authentication: JWT and bcrypt.
- Tests: Node.js built-in test runner.

## Project layout

```text
.
├── admin/                 Admin dashboard styles
├── assets/                Logos and book-cover assets
├── backend/
│   ├── config/            MongoDB connection
│   ├── controllers/       Auth, users, books, and transactions
│   ├── middleware/        JWT authentication and role checks
│   ├── models/            User, Book, and Transaction schemas
│   ├── routes/            Express API routes
│   ├── test/              Backend tests
│   └── server.js           API entry point
├── css/                   Shared and page-specific styles
├── data/                  Non-sensitive legacy UI content
├── js/                    Frontend modules and API helpers
├── logo.jpeg              Root-level logo asset
├── pages/                 Login and role dashboards
└── index.html             Public landing page
```

## Requirements and setup

Use Node.js 18 or newer and a MongoDB replica set or sharded cluster. Issue
and return operations use MongoDB transactions, which are not supported by a
standalone MongoDB server.

1. Install backend dependencies:

   ```powershell
   cd D:\LibraryManagement\backend
   npm install
   ```

2. Copy `backend/.env.example` to `backend/.env` and set the values locally.
   Never commit `.env` or paste its values into tickets or chat.

   Required variables:

   - `MONGODB_URI` — connection string for the intended database.
   - `JWT_SECRET` — a long, random signing secret.

   Optional variables include `PORT`, `FRONTEND_ORIGIN`,
   `LOAN_PERIOD_DAYS`, and `DAILY_OVERDUE_FINE`. The defaults are port 3000,
   frontend origin `http://localhost:5500`, 14 loan days, and 10 currency
   units per overdue calendar day. `TEST_ADMIN_*` variables are only used by
   the explicit test-admin utility.

3. Configure MongoDB access, network allow-listing, and database credentials
   in Atlas or the local replica set. Confirm that the connection string
   selects the intended `libbrigade` development database before starting or
   using any write operation.

## Run locally

Start the backend in one PowerShell terminal:

```powershell
cd D:\LibraryManagement\backend
npm start
```

Serve the frontend from the project root in a second terminal:

```powershell
cd D:\LibraryManagement
python -m http.server 5500
```

Open `http://localhost:5500/` in a browser. The backend health endpoint is
`http://localhost:3000/api/health`. The frontend API helper targets
`http://localhost:3000`; set `FRONTEND_ORIGIN` to the frontend origin if it
differs from the local default.

## Authentication and demo accounts

Sign in at `/pages/auth/login.html` with an account that exists in the
configured database. The login form accepts an institutional ID and password.
Successful sign-in stores the JWT in browser local storage and routes the user
to the dashboard matching the account's role.

This repository does not publish demo passwords. Use only locally provisioned
test accounts. The optional `npm run seed:demo` command creates missing demo
users and books without overwriting existing records; newly generated
passwords are displayed only by that local run and must be stored securely.
Run it only when demo data is explicitly wanted, and never against production
data.

## API overview

- `POST /api/auth/login` and `GET /api/auth/me` — authentication.
- `GET /api/books` and `GET /api/books/:id` — public catalog reads.
- `POST`, `PATCH`, and `DELETE /api/books` — librarian/admin book management.
- `/api/transactions` — authenticated transaction history, issue, and return;
  students are restricted to their own transactions.
- `/api/users?role=student|librarian` — admin-only account management.

See [backend/API.md](backend/API.md) and
[backend/BOOKS_TRANSACTIONS.md](backend/BOOKS_TRANSACTIONS.md) for request
formats, role permissions, response details, and error behavior.

## Testing

Run the backend tests and static checks from the backend directory:

```powershell
cd D:\LibraryManagement\backend
npm test
npm run check
```

For syntax checks, run `node --check` on the changed JavaScript files.
`git diff --check` checks patch whitespace. Automated tests do not require a
live MongoDB connection; live role and transaction testing requires configured
accounts and a transaction-capable MongoDB deployment.
