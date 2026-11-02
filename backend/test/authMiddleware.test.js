const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const { authenticateToken, requireRole } = require("../middleware/authMiddleware");

const testSecret = "middleware-test-secret";

function makeResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function makeRequest(authorization) {
  return {
    get(name) {
      return name === "authorization" ? authorization : undefined;
    },
  };
}

test("rejects a request without a bearer token", () => {
  const req = makeRequest(undefined);
  const res = makeResponse();
  let calledNext = false;

  authenticateToken(req, res, () => {
    calledNext = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(calledNext, false);
});

test("rejects an invalid bearer token", () => {
  process.env.JWT_SECRET = testSecret;
  const req = makeRequest("Bearer invalid-token");
  const res = makeResponse();
  let calledNext = false;

  authenticateToken(req, res, () => {
    calledNext = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(calledNext, false);
});

test("attaches only the verified user ID and role", () => {
  process.env.JWT_SECRET = testSecret;
  const token = jwt.sign(
    { sub: "user-123", role: "librarian", email: "private@example.test" },
    testSecret,
    { expiresIn: "1h" },
  );
  const req = makeRequest(`Bearer ${token}`);
  const res = makeResponse();
  let calledNext = false;

  authenticateToken(req, res, () => {
    calledNext = true;
  });

  assert.equal(calledNext, true);
  assert.deepEqual(req.user, { id: "user-123", role: "librarian" });
  assert.equal("email" in req.user, false);
  assert.equal("token" in req.user, false);
});

test("allows authorized roles and rejects other authenticated roles", () => {
  const req = { user: { id: "user-123", role: "student" } };
  const res = makeResponse();
  let calledNext = false;

  requireRole("student", "librarian")(req, res, () => {
    calledNext = true;
  });
  assert.equal(calledNext, true);

  calledNext = false;
  requireRole("admin")(req, res, () => {
    calledNext = true;
  });
  assert.equal(res.statusCode, 403);
  assert.equal(calledNext, false);
});
