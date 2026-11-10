const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const test = require("node:test");
const User = require("../models/User");
const { login } = require("../controllers/authController");

process.env.JWT_SECRET = "auth-login-test-secret";

async function callLogin(user, body) {
  const originalFindOne = User.findOne;
  User.findOne = () => ({
    select: async () => user,
  });
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
  let nextError;
  try {
    await login({ body }, res, error => {
      nextError = error;
    });
  } finally {
    User.findOne = originalFindOne;
  }
  return { res, nextError };
}

test("login rejects inactive accounts even when their password is valid", async () => {
  const passwordHash = await bcrypt.hash("valid-test-password", 4);
  const { res, nextError } = await callLogin({
    _id: new mongoose.Types.ObjectId(),
    institutionalId: "INACTIVE-1",
    role: "student",
    status: "inactive",
    passwordHash,
  }, {
    institutionalId: "INACTIVE-1",
    password: "valid-test-password",
  });

  assert.equal(nextError, undefined);
  assert.equal(res.statusCode, 401);
  assert.equal(res.payload.error, "Invalid institutional ID or password.");
});

test("login accepts an active user and returns only safe identity fields", async () => {
  const passwordHash = await bcrypt.hash("valid-test-password", 4);
  const user = {
    _id: new mongoose.Types.ObjectId(),
    institutionalId: "ACTIVE-1",
    name: "Active Student",
    email: "active@example.test",
    role: "student",
    status: "active",
    passwordHash,
  };
  const { res, nextError } = await callLogin(user, {
    institutionalId: " ACTIVE-1 ",
    password: "valid-test-password",
  });

  assert.equal(nextError, undefined);
  assert.equal(res.statusCode, 200);
  assert.equal(res.payload.user.id, String(user._id));
  assert.equal(res.payload.user.role, "student");
  assert.equal(Object.hasOwn(res.payload.user, "passwordHash"), false);
  assert.ok(res.payload.token);
});
