const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const test = require("node:test");
const app = require("../app");

const secret = "books-permissions-test-secret";
process.env.JWT_SECRET = secret;

function token(role) {
  return jwt.sign({ sub: `${role}-permission-test`, role }, secret);
}

test("book writes reject unauthenticated users and students", async () => {
  const server = app.listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/books`;
    const unauthenticated = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(unauthenticated.status, 401);

    const student = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token("student")}`,
      },
      body: "{}",
    });
    assert.equal(student.status, 403);
  } finally {
    await new Promise((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve()),
    );
  }
});

test("librarians and admins pass book-write authorization middleware", async () => {
  const server = app.listen(0);
  await new Promise(resolve => server.once("listening", resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/books`;
    for (const role of ["librarian", "admin"]) {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token(role)}`,
        },
        body: "{}",
      });
      assert.equal(response.status, 400);
    }
  } finally {
    await new Promise((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve()),
    );
  }
});
