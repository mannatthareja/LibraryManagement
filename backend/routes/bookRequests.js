const express = require("express");
const controller = require("../controllers/bookRequestsController");
const { sendControllerError } = require("../controllers/httpErrors");

function createBookRequestsRouter({ authenticate, requireRole }) {
  if (typeof authenticate !== "function" || typeof requireRole !== "function") {
    throw new TypeError("Book requests router requires authentication and role middleware.");
  }

  const router = express.Router();
  router.get("/", authenticate, controller.listBookRequests);
  router.post("/", authenticate, requireRole("student"), controller.createBookRequest);
  router.patch(
    "/:id/approve",
    authenticate,
    requireRole("librarian", "admin"),
    controller.approveBookRequest,
  );
  router.patch(
    "/:id/reject",
    authenticate,
    requireRole("librarian", "admin"),
    controller.rejectBookRequest,
  );
  router.use((error, req, res, next) => sendControllerError(error, req, res, next));
  return router;
}

module.exports = createBookRequestsRouter;
