const express = require("express");
const controller = require("../controllers/usersController");
const { sendControllerError } = require("../controllers/httpErrors");

function createLibrariansRouter({ authenticate, requireRole }) {
  if (typeof authenticate !== "function" || typeof requireRole !== "function") {
    throw new TypeError("Librarians router requires authentication and role middleware.");
  }

  const router = express.Router();
  router.use(authenticate, requireRole("admin"));
  router.get("/", controller.listLibrarians);
  router.post("/", controller.createLibrarian);
  router.patch("/:id", controller.updateLibrarian);
  router.delete("/:id", controller.deleteLibrarian);
  router.use((error, req, res, next) => sendControllerError(error, req, res, next));
  return router;
}

module.exports = createLibrariansRouter;
