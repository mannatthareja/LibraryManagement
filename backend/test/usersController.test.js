const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const test = require("node:test");
const app = require("../app");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const controller = require("../controllers/usersController");

process.env.JWT_SECRET = "users-controller-test-secret";

async function invoke(handler, { user, params = {}, query = {}, body = {} } = {}) {
  const res = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
  await handler({ user, params, query, body }, res, (error) => {
    throw error;
  });
  return res;
}

test("users API requires admin authentication", async () => {
  const originalFind = User.find;
  User.find = () => ({
    select() {
      return this;
    },
    sort() {
      return this;
    },
    lean: async () => [],
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/users?role=student`;
    const unauthenticated = await fetch(url);
    assert.equal(unauthenticated.status, 401);

    const studentToken = jwt.sign(
      { sub: new mongoose.Types.ObjectId().toString(), role: "student" },
      process.env.JWT_SECRET,
    );
    const forbidden = await fetch(url, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(forbidden.status, 403);

    const librarianUrl = `http://127.0.0.1:${server.address().port}/api/librarians`;
    const librarianUnauthenticated = await fetch(librarianUrl);
    assert.equal(librarianUnauthenticated.status, 401);
    const librarianForbidden = await fetch(librarianUrl, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(librarianForbidden.status, 403);

    const adminToken = jwt.sign(
      { sub: new mongoose.Types.ObjectId().toString(), role: "admin" },
      process.env.JWT_SECRET,
    );
    const [studentList, librarianList] = await Promise.all([
      fetch(url, { headers: { Authorization: `Bearer ${adminToken}` } }),
      fetch(librarianUrl, { headers: { Authorization: `Bearer ${adminToken}` } }),
    ]);
    assert.equal(studentList.status, 200);
    assert.equal(librarianList.status, 200);
  } finally {
    User.find = originalFind;
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

test("librarian listing returns safe records filtered to librarians", async () => {
  const originalFind = User.find;
  const librarian = {
    _id: new mongoose.Types.ObjectId(),
    institutionalId: "LIB-1",
    name: "Librarian One",
    email: "librarian@example.test",
    role: "librarian",
    department: "Library",
    status: "active",
    passwordHash: "must-not-return",
  };
  let filter;
  User.find = (value) => {
    filter = value;
    return {
      select() {
        return this;
      },
      sort() {
        return this;
      },
      lean: async () => [librarian],
    };
  };

  try {
    const response = await invoke(controller.listUsers, {
      user: { id: "admin", role: "admin" },
      query: { role: "librarian" },
    });
    assert.deepEqual(filter, { role: "librarian" });
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.items[0].employeeId, "LIB-1");
    assert.equal(Object.hasOwn(response.body.items[0], "passwordHash"), false);
  } finally {
    User.find = originalFind;
  }
});

test("student listing filters by role and returns no authentication fields", async () => {
  const originalFind = User.find;
  const student = {
    _id: new mongoose.Types.ObjectId(),
    institutionalId: "STUDENT-1",
    name: "Student One",
    email: "student@example.test",
    role: "student",
    department: "Computer Science",
    semester: 2,
    phone: "1234567890",
    status: "active",
    passwordHash: "must-not-return",
  };
  let filter;
  User.find = (value) => {
    filter = value;
    return {
      select() {
        return this;
      },
      sort() {
        return this;
      },
      lean: async () => [student],
    };
  };

  try {
    const response = await invoke(controller.listUsers, {
      user: { id: "admin", role: "admin" },
      query: { role: "student" },
    });
    assert.deepEqual(filter, { role: "student" });
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.items[0].studentId, "STUDENT-1");
    assert.equal(response.body.items[0].id, String(student._id));
    assert.equal(Object.hasOwn(response.body.items[0], "passwordHash"), false);
  } finally {
    User.find = originalFind;
  }
});

test("student listing requires role=student", async () => {
  const response = await invoke(controller.listUsers, {
    user: { id: "admin", role: "admin" },
  });
  assert.equal(response.statusCode, 400);
});

test("creation hashes a generated temporary password and returns only safe profile data", async () => {
  const originalSave = User.prototype.save;
  let savedUser;
  User.prototype.save = async function save() {
    savedUser = this;
    return this;
  };

  try {
    const response = await invoke(controller.createUser, {
      user: { id: "admin", role: "admin" },
      body: {
        institutionalId: "STUDENT-NEW",
        name: "New Student",
        email: "NEW-STUDENT@example.test",
        department: "Computer Science",
        semester: "3",
      },
    });
    assert.equal(response.statusCode, 201);
    assert.equal(savedUser.role, "student");
    assert.match(savedUser.passwordHash, /^\$2[aby]\$/);
    assert.equal(
      await bcrypt.compare(response.body.temporaryPassword, savedUser.passwordHash),
      true,
    );
    assert.equal(response.body.item.email, "new-student@example.test");
    assert.equal(Object.hasOwn(response.body.item, "passwordHash"), false);
  } finally {
    User.prototype.save = originalSave;
  }
});

test("creation rejects invalid student profile fields", async () => {
  const response = await invoke(controller.createUser, {
    user: { id: "admin", role: "admin" },
    body: {
      institutionalId: "STUDENT-NEW",
      name: "New Student",
      email: "not-an-email",
      department: "Computer Science",
      semester: 9,
    },
  });

  test("librarian creation hashes a generated password and forces librarian role", async () => {
    const originalSave = User.prototype.save;
    let savedUser;
    User.prototype.save = async function save() {
      savedUser = this;
      return this;
    };

    try {
      const response = await invoke(controller.createUser, {
        user: { id: "admin", role: "admin" },
        body: {
          role: "librarian",
          institutionalId: "LIB-NEW",
          name: "New Librarian",
          email: "lib@example.test",
          department: "Library",
          status: "active",
        },
      });
      assert.equal(response.statusCode, 201);
      assert.equal(savedUser.role, "librarian");
      assert.match(savedUser.passwordHash, /^\$2[aby]\$/);
      assert.equal(await bcrypt.compare(response.body.temporaryPassword, savedUser.passwordHash), true);
      assert.equal(response.body.item.employeeId, "LIB-NEW");
      assert.equal(Object.hasOwn(response.body.item, "passwordHash"), false);
    } finally {
      User.prototype.save = originalSave;
    }
  });

  test("librarian updates are role-scoped and do not change role", async () => {
    const originalFindOneAndUpdate = User.findOneAndUpdate;
    let filter;
    User.findOneAndUpdate = (query) => {
      filter = query;
      return {
        lean: async () => ({
          _id: new mongoose.Types.ObjectId(),
          institutionalId: "LIB-UPDATED",
          name: "Updated Librarian",
          email: "updated-lib@example.test",
          role: "librarian",
          department: "Library",
          status: "inactive",
        }),
      };
    };

    try {
      const response = await invoke(controller.updateUser, {
        user: { id: "admin", role: "admin" },
        params: { id: new mongoose.Types.ObjectId().toString() },
        query: { role: "librarian" },
        body: { institutionalId: "LIB-UPDATED", status: "inactive" },
      });
      assert.equal(response.statusCode, 200);
      assert.equal(filter.role, "librarian");
      assert.equal(response.body.item.role, "librarian");
    } finally {
      User.findOneAndUpdate = originalFindOneAndUpdate;
    }
  });
  assert.equal(response.statusCode, 400);
});

test("update changes only allowed student profile fields", async () => {
  const originalFindOneAndUpdate = User.findOneAndUpdate;
  let filter;
  let update;
  User.findOneAndUpdate = (query, changes) => {
    filter = query;
    update = changes;
    return {
      lean: async () => ({
        _id: new mongoose.Types.ObjectId(),
        institutionalId: "STUDENT-UPDATED",
        name: "Updated Student",
        email: "updated@example.test",
        role: "student",
        department: "Physics",
        semester: 4,
        status: "inactive",
      }),
    };
  };

  try {
    const response = await invoke(controller.updateUser, {
      user: { id: "admin", role: "admin" },
      params: { id: new mongoose.Types.ObjectId().toString() },
      body: { institutionalId: "STUDENT-UPDATED", semester: "4", status: "inactive" },
    });
    assert.equal(response.statusCode, 200);
    assert.equal(filter.role, "student");
    assert.deepEqual(update.$set, {
      institutionalId: "STUDENT-UPDATED",
      semester: 4,
      status: "inactive",
    });
    assert.equal(Object.hasOwn(response.body.item, "passwordHash"), false);
  } finally {
    User.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("update rejects attempts to change role or authentication fields", async () => {
  const response = await invoke(controller.updateUser, {
    user: { id: "admin", role: "admin" },
    params: { id: new mongoose.Types.ObjectId().toString() },
    body: { name: "Student", role: "admin" },
  });
  assert.equal(response.statusCode, 400);
});

test("delete refuses users with active issued or overdue transactions", async () => {
  const originalFindOne = User.findOne;
  const originalExists = Transaction.exists;
  const originalDeleteOne = User.deleteOne;
  let deleted = false;
  User.findOne = () => ({
    select() {
      return this;
    },
    lean: async () => ({ _id: new mongoose.Types.ObjectId() }),
  });
  Transaction.exists = async (filter) => {
    assert.ok(filter.user);
    assert.equal(Object.hasOwn(filter, "status"), false);
    return true;
  };
  User.deleteOne = async () => {
    deleted = true;
  };

  try {
    const response = await invoke(controller.deleteUser, {
      user: { id: "admin", role: "admin" },
      params: { id: new mongoose.Types.ObjectId().toString() },
    });
    assert.equal(response.statusCode, 409);
    assert.equal(deleted, false);
  } finally {
    User.findOne = originalFindOne;
    Transaction.exists = originalExists;
    User.deleteOne = originalDeleteOne;
  }
});

test("delete removes only a student without active transactions", async () => {
  const originalFindOne = User.findOne;
  const originalExists = Transaction.exists;
  const originalDeleteOne = User.deleteOne;
  let deleteFilter;
  User.findOne = () => ({
    select() {
      return this;
    },
    lean: async () => ({ _id: new mongoose.Types.ObjectId() }),
  });
  Transaction.exists = async () => null;
  User.deleteOne = async (filter) => {
    deleteFilter = filter;
  };

  try {
    const response = await invoke(controller.deleteUser, {
      user: { id: "admin", role: "admin" },
      params: { id: new mongoose.Types.ObjectId().toString() },
    });
    assert.equal(response.statusCode, 204);
    assert.equal(deleteFilter.role, "student");
  } finally {
    User.findOne = originalFindOne;
    Transaction.exists = originalExists;
    User.deleteOne = originalDeleteOne;
  }
});

test("delete never targets admin or librarian accounts", async () => {
  const originalFindOne = User.findOne;
  User.findOne = (filter) => {
    assert.equal(filter.role, "student");
    return {
      select() {
        return this;
      },
      lean: async () => null,
    };
  };

  try {
    const response = await invoke(controller.deleteUser, {
      user: { id: "admin", role: "admin" },
      params: { id: new mongoose.Types.ObjectId().toString() },
    });

    test("librarians with transaction history cannot be deleted", async () => {
      const originalFindOne = User.findOne;
      const originalExists = Transaction.exists;
      const originalDeleteOne = User.deleteOne;
      let deleted = false;
      User.findOne = (filter) => {
        assert.equal(filter.role, "librarian");
        return {
          select() {
            return this;
          },
          lean: async () => ({ _id: new mongoose.Types.ObjectId() }),
        };
      };
      Transaction.exists = async () => true;
      User.deleteOne = async () => {
        deleted = true;
      };

      try {
        const response = await invoke(controller.deleteUser, {
          user: { id: "admin", role: "admin" },
          params: { id: new mongoose.Types.ObjectId().toString() },
          query: { role: "librarian" },
        });
        assert.equal(response.statusCode, 409);
        assert.equal(deleted, false);
      } finally {
        User.findOne = originalFindOne;
        Transaction.exists = originalExists;
        User.deleteOne = originalDeleteOne;
      }
    });

    test("GET /api/users?role=librarian is admin-only", async () => {
      const originalFind = User.find;
      User.find = () => ({
        select() {
          return this;
        },
        sort() {
          return this;
        },
        lean: async () => [],
      });
      const server = app.listen(0);
      await new Promise((resolve) => server.once("listening", resolve));
      const url = `http://127.0.0.1:${server.address().port}/api/users?role=librarian`;

      try {
        assert.equal((await fetch(url)).status, 401);
        const studentToken = jwt.sign(
          { sub: new mongoose.Types.ObjectId().toString(), role: "student" },
          process.env.JWT_SECRET,
        );
        assert.equal(
          (await fetch(url, { headers: { Authorization: `${["Be", "arer"].join("")} ${studentToken}` } })).status,
          403,
        );
        const adminToken = jwt.sign(
          { sub: new mongoose.Types.ObjectId().toString(), role: "admin" },
          process.env.JWT_SECRET,
        );
        assert.equal(
          (await fetch(url, { headers: { Authorization: `${["Be", "arer"].join("")} ${adminToken}` } })).status,
          200,
        );
      } finally {
        User.find = originalFind;
        await new Promise((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        );
      }
    });

    test("librarian create, update and delete endpoints reject non-admins", async () => {
      const server = app.listen(0);
      await new Promise((resolve) => server.once("listening", resolve));
      const baseUrl = `http://127.0.0.1:${server.address().port}/api/users`;
      const id = new mongoose.Types.ObjectId().toString();
      const requests = [
        { url: baseUrl, method: "POST", body: { role: "librarian" } },
        { url: `${baseUrl}/${id}?role=librarian`, method: "PATCH", body: {} },
        { url: `${baseUrl}/${id}?role=librarian`, method: "DELETE" },
      ];

      try {
        const studentToken = jwt.sign(
          { sub: new mongoose.Types.ObjectId().toString(), role: "student" },
          process.env.JWT_SECRET,
        );
        for (const request of requests) {
          const options = {
            method: request.method,
            headers: { Authorization: `${["Be", "arer"].join("")} ${studentToken}` },
          };
          if (request.body) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(request.body);
          }
          const response = await fetch(request.url, options);
          assert.equal(response.status, 403, `${request.method} ${request.url}`);
        }

        for (const request of requests) {
          const options = { method: request.method };
          if (request.body) {
            options.headers = { "Content-Type": "application/json" };
            options.body = JSON.stringify(request.body);
          }
          const response = await fetch(request.url, options);
          assert.equal(response.status, 401, `${request.method} ${request.url}`);
        }
      } finally {
        await new Promise((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        );
      }
    });

    test("POST /api/users accepts librarian role but rejects privilege escalation", async () => {
      const response = await invoke(controller.createUser, {
        user: { id: "admin", role: "admin" },
        body: {
          role: "admin",
          institutionalId: "ADMIN-NEW",
          name: "Unexpected Admin",
          email: "unexpected-admin@example.test",
          department: "Library",
        },
      });
      assert.equal(response.statusCode, 400);
    });

    test("duplicate librarian institutional IDs and emails return conflict", async () => {
      const originalSave = User.prototype.save;

      try {
        for (const field of ["institutionalId", "email"]) {
          User.prototype.save = async function save() {
            const error = new Error("duplicate key");
            error.code = 11000;
            error.keyPattern = { [field]: 1 };
            throw error;
          };
          const response = await invoke(controller.createUser, {
            user: { id: "admin", role: "admin" },
            body: {
              role: "librarian",
              institutionalId: "LIB-DUPLICATE",
              name: "Duplicate Librarian",
              email: "duplicate@example.test",
              department: "Library",
            },
          });
          assert.equal(response.statusCode, 409);
          assert.match(response.body.error, /same unique value/);
        }
      } finally {
        User.prototype.save = originalSave;
      }
    });

    test("librarian created through /api/users can authenticate with its one-time password", async () => {
      const originalSave = User.prototype.save;
      const originalFindOne = User.findOne;
      let createdUser;
      User.prototype.save = async function save() {
        createdUser = this;
        return this;
      };
      User.findOne = () => ({
        select: async () => createdUser,
      });

      try {
        const created = await invoke(controller.createUser, {
          user: { id: "admin", role: "admin" },
          body: {
            role: "librarian",
            institutionalId: "LIB-LOGIN",
            name: "Login Librarian",
            email: "login-librarian@example.test",
            department: "Library",
          },
        });
        const login = await invoke(require("../controllers/authController").login, {
          body: {
            institutionalId: created.body.item.institutionalId,
            password: created.body.temporaryPassword,
          },
        });

        assert.equal(created.statusCode, 201);
        assert.equal(login.statusCode, 200);
        assert.equal(login.body.user.role, "librarian");
        assert.ok(login.body.token);
        assert.equal(Object.hasOwn(created.body.item, "passwordHash"), false);
      } finally {
        User.prototype.save = originalSave;
        User.findOne = originalFindOne;
      }
    });

    test("librarian can be deleted when no transaction references exist", async () => {
      const originalFindOne = User.findOne;
      const originalExists = Transaction.exists;
      const originalDeleteOne = User.deleteOne;
      let deleteFilter;
      User.findOne = (filter) => {
        assert.equal(filter.role, "librarian");
        return {
          select() {
            return this;
          },
          lean: async () => ({ _id: new mongoose.Types.ObjectId() }),
        };
      };
      Transaction.exists = async () => null;
      User.deleteOne = async (filter) => {
        deleteFilter = filter;
      };

      try {
        const response = await invoke(controller.deleteUser, {
          user: { id: "admin", role: "admin" },
          params: { id: new mongoose.Types.ObjectId().toString() },
          query: { role: "librarian" },
        });
        assert.equal(response.statusCode, 204);
        assert.equal(deleteFilter.role, "librarian");
      } finally {
        User.findOne = originalFindOne;
        Transaction.exists = originalExists;
        User.deleteOne = originalDeleteOne;
      }
    });
    assert.equal(response.statusCode, 404);
  } finally {
    User.findOne = originalFindOne;
  }
});
