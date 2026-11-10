const express = require("express");
const controller = require("../controllers/usersController");
const { sendControllerError } = require("../controllers/httpErrors");

function createUsersRouter({ authenticate, requireRole }) {
  if (typeof authenticate !== "function" || typeof requireRole !== "function") {
    throw new TypeError("Users router requires authentication and role middleware.");
  }

  const router = express.Router();
  router.use(authenticate, requireRole("admin"));
  router.get("/", controller.listUsers);
  router.post("/", controller.createUser);
  router.patch("/:id", controller.updateUser);
  router.delete("/:id", controller.deleteUser);
  router.use((error, req, res, next) => sendControllerError(error, req, res, next));
  return router;
}

module.exports = createUsersRouter;
