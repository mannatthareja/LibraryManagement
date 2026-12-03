const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const createBooksRouter = require("./routes/books");
const createTransactionsRouter = require("./routes/transactions");
const createBookRequestsRouter = require("./routes/bookRequests");
const createUsersRouter = require("./routes/users");
const createLibrariansRouter = require("./routes/librarians");
const {
  authenticateToken,
  requireRole,
} = require("./middleware/authMiddleware");

const app = express();

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5500")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);


app.use((req, res, next) => {
  const startedAt = Date.now();

  res.on("finish", () => {
    console.info(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`,
    );
  });

  next();
});


app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "LibBrigade API is running.",
  });
});

app.use("/api/auth", authRoutes);


app.use(
  "/api/books",
  createBooksRouter({
    authenticate: authenticateToken,
    authorizeAdmin: requireRole("librarian", "admin"),
  }),
);


app.use(
  "/api/transactions",
  createTransactionsRouter({ authenticate: authenticateToken }),
);

app.use(
  "/api/book-requests",
  createBookRequestsRouter({
    authenticate: authenticateToken,
    requireRole,
  }),
);

app.use(
  "/api/users",
  createUsersRouter({
    authenticate: authenticateToken,
    requireRole,
  }),
);

app.use(
  "/api/librarians",
  createLibrariansRouter({
    authenticate: authenticateToken,
    requireRole,
  }),
);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found." });
});


app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const status = Number.isInteger(err.status) ? err.status : 500;

  const message =
    status >= 500
      ? "Internal server error."
      : err.message || "Request failed.";

  console.error(err);
  res.status(status).json({ error: message });
});

module.exports = app;