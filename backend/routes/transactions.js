const express = require("express");
const controller = require("../controllers/transactionsController");
const { sendControllerError } = require("../controllers/httpErrors");

function createTransactionsRouter({ authenticate }) {
  if (typeof authenticate !== "function") {
    throw new TypeError("createTransactionsRouter requires the host JWT authenticate middleware.");
  }

  const router = express.Router();
  router.get("/", authenticate, controller.listTransactions);
  router.get("/:id", authenticate, controller.getTransaction);
  router.post("/issue", authenticate, controller.issueBook);
  router.post("/:id/return", authenticate, controller.returnBook);
  router.use((error, req, res, next) => sendControllerError(error, req, res, next));
  return router;
}

module.exports = createTransactionsRouter;