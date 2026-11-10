const assert = require("node:assert/strict");
const test = require("node:test");
const jwt = require("jsonwebtoken");

const testSecret = "auth-route-test-secret";
process.env.JWT_SECRET = testSecret;

const app = require("../app");

test("GET /api/auth/me requires a valid token and returns only ID and role", async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));

  try {
    const url = `http://127.0.0.1:${server.address().port}/api/auth/me`;

    const missingTokenResponse = await fetch(url);
    assert.equal(missingTokenResponse.status, 401);

    const invalidTokenResponse = await fetch(url, {
      headers: { Authorization: "Bearer invalid-token" },
    });
    assert.equal(invalidTokenResponse.status, 401);

    const token = jwt.sign(
      {
        sub: "test-user-id",
        role: "student",
        email: "must-not-be-returned@example.test",
      },
      testSecret,
      { expiresIn: "1h" },
    );
    const validTokenResponse = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(validTokenResponse.status, 200);
    assert.deepEqual(await validTokenResponse.json(), {
      user: { id: "test-user-id", role: "student" },
    });
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test("all transaction routes are registered and require a bearer token", async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));

  try {
    const baseUrl = `http://127.0.0.1:${server.address().port}/api/transactions`;
    const requests = [
      fetch(baseUrl),
      fetch(`${baseUrl}/transaction-id`),
      fetch(`${baseUrl}/issue`, { method: "POST" }),
      fetch(`${baseUrl}/transaction-id/return`, { method: "POST" }),
    ];
    const responses = await Promise.all(requests);
    assert.deepEqual(responses.map((response) => response.status), [401, 401, 401, 401]);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
