const express = require("express");
const controller = require("../controllers/booksController");
const { sendControllerError } = require("../controllers/httpErrors");

function createBooksRouter({ authenticate }) {
  if (typeof authenticate !== "function") {
    throw new TypeError("createBooksRouter requires the host JWT authenticate middleware.");
  }

  const router = express.Router();
  router.get("/", controller.listBooks);
  router.get("/:id", controller.getBook);
  router.post("/", authenticate, controller.createBook);
  router.patch("/:id", authenticate, controller.updateBook);
  router.delete("/:id", authenticate, controller.deleteBook);
  router.use((error, req, res, next) => sendControllerError(error, req, res, next));
  return router;
}

module.exports = createBooksRouter;