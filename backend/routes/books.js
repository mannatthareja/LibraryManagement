const express = require("express");
const controller = require("../controllers/booksController");
const { sendControllerError } = require("../controllers/httpErrors");

function createBooksRouter({ authenticate, authorizeAdmin } = {}) {
  if (typeof authenticate !== "function") {
    throw new TypeError(
      "Books router requires the host JWT authenticate middleware.",
    );
  }

  // If admin authorization is not provided, deny write operations.
  const adminOnly =
    typeof authorizeAdmin === "function"
      ? authorizeAdmin
      : (req, res) =>
          res.status(403).json({ error: "Admin access required." });

  const router = express.Router();

  router.get("/", controller.listBooks);
  router.get("/:id", controller.getBook);

  router.post("/", authenticate, adminOnly, controller.createBook);
  router.patch("/:id", authenticate, adminOnly, controller.updateBook);
  router.delete("/:id", authenticate, adminOnly, controller.deleteBook);

  router.use((error, req, res, next) =>
    sendControllerError(error, req, res, next),
  );

  return router;
}

module.exports = createBooksRouter;