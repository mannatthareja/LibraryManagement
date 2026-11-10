require("dotenv").config({
  path: require("node:path").resolve(__dirname, "../.env"),
});

const crypto = require("node:crypto");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Book = require("../models/Book");
const { bookCoverForTitle } = require("../utils/bookCovers");

const demoUsers = [
  {
    institutionalId: "LB-DEMO-ADMIN-2026",
    email: "demo.admin@libbrigade.test",
    name: "LibBrigade Demo Admin",
    role: "admin",
  },
  {
    institutionalId: "LB-DEMO-LIBRARIAN-2026",
    email: "demo.librarian@libbrigade.test",
    name: "LibBrigade Demo Librarian",
    role: "librarian",
  },
  {
    institutionalId: "LB-DEMO-STUDENT-01-2026",
    email: "demo.student01@libbrigade.test",
    name: "Aarav Sharma",
    role: "student",
    department: "Computer Science",
    semester: 3,
  },
  {
    institutionalId: "LB-DEMO-STUDENT-02-2026",
    email: "demo.student02@libbrigade.test",
    name: "Mira Patel",
    role: "student",
    department: "Information Technology",
    semester: 5,
  },
  {
    institutionalId: "LB-DEMO-STUDENT-03-2026",
    email: "demo.student03@libbrigade.test",
    name: "Kabir Rao",
    role: "student",
    department: "Electronics",
    semester: 2,
  },
];

const demoBooks = [
  {
    catalogId: "LB-DEMO-2026-001",
    title: "Clean Code",
    author: "Robert C. Martin",
    isbn: "9780132350884",
    category: "Software Engineering",
    year: 2008,
    publisher: "Prentice Hall",
    description: "A practical guide to writing readable, maintainable software.",
    coverImage: bookCoverForTitle("Clean Code"),
    shelf: "CS-A1",
    rack: "A1-01",
    floor: 1,
    totalCopies: 3,
  },
  {
    catalogId: "LB-DEMO-2026-002",
    title: "Introduction to Algorithms",
    author: "Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, and Clifford Stein",
    isbn: "9780262033848",
    category: "Algorithms",
    year: 2009,
    publisher: "MIT Press",
    description: "A comprehensive textbook on the design and analysis of algorithms.",
    coverImage: bookCoverForTitle("Introduction to Algorithms"),
    shelf: "CS-A2",
    rack: "A2-01",
    floor: 1,
    totalCopies: 2,
  },
  {
    catalogId: "LB-DEMO-2026-003",
    title: "The C Programming Language",
    author: "Brian W. Kernighan and Dennis M. Ritchie",
    isbn: "9780131103627",
    category: "Programming",
    year: 1988,
    publisher: "Prentice Hall",
    description: "The classic introduction to the C programming language.",
    shelf: "CS-B1",
    rack: "B1-02",
    floor: 1,
    totalCopies: 2,
  },
  {
    catalogId: "LB-DEMO-2026-004",
    title: "Effective Java",
    author: "Joshua Bloch",
    isbn: "9780134685991",
    category: "Programming",
    year: 2018,
    publisher: "Addison-Wesley",
    description: "Best practices for the Java platform and API design.",
    shelf: "CS-B2",
    rack: "B2-01",
    floor: 1,
    totalCopies: 2,
  },
  {
    catalogId: "LB-DEMO-2026-005",
    title: "Clean Architecture",
    author: "Robert C. Martin",
    isbn: "9780134494166",
    category: "Software Engineering",
    year: 2017,
    publisher: "Prentice Hall",
    description: "Principles for designing maintainable software architectures.",
    shelf: "CS-A1",
    rack: "A1-02",
    floor: 1,
    totalCopies: 2,
  },
  {
    catalogId: "LB-DEMO-2026-006",
    title: "Design Patterns",
    author: "Erich Gamma, Richard Helm, Ralph Johnson, and John Vlissides",
    isbn: "9780201633610",
    category: "Software Engineering",
    year: 1994,
    publisher: "Addison-Wesley",
    description: "Reusable object-oriented design patterns and their applications.",
    shelf: "CS-A2",
    rack: "A2-02",
    floor: 1,
    totalCopies: 2,
  },
  {
    catalogId: "LB-DEMO-2026-007",
    title: "Head First Design Patterns",
    author: "Eric Freeman and Elisabeth Robson",
    isbn: "9780596009205",
    category: "Software Engineering",
    year: 2004,
    publisher: "O'Reilly Media",
    description: "An illustrated, hands-on introduction to object-oriented patterns.",
    shelf: "CS-A3",
    rack: "A3-01",
    floor: 1,
    totalCopies: 2,
  },
  {
    catalogId: "LB-DEMO-2026-008",
    title: "Learning JavaScript Design Patterns",
    author: "Addy Osmani",
    isbn: "9781491950296",
    category: "Web Development",
    year: 2017,
    publisher: "O'Reilly Media",
    description: "Modern patterns for structuring JavaScript applications.",
    shelf: "CS-C1",
    rack: "C1-01",
    floor: 2,
    totalCopies: 2,
  },
  {
    catalogId: "LB-DEMO-2026-009",
    title: "JavaScript: The Definitive Guide",
    author: "David Flanagan",
    isbn: "9781491952023",
    category: "Web Development",
    year: 2020,
    publisher: "O'Reilly Media",
    description: "A reference and guide to the JavaScript language and browser APIs.",
    shelf: "CS-C1",
    rack: "C1-02",
    floor: 2,
    totalCopies: 2,
  },
  {
    catalogId: "LB-DEMO-2026-010",
    title: "Node.js Design Patterns",
    author: "Mario Casciaro and Luciano Mammino",
    isbn: "9781839214110",
    category: "Web Development",
    year: 2020,
    publisher: "Packt",
    description: "Patterns and techniques for scalable Node.js applications.",
    shelf: "CS-C2",
    rack: "C2-01",
    floor: 2,
    totalCopies: 2,
  },
];

function randomDemoPassword() {
  return `Demo-${crypto.randomBytes(18).toString("base64url")}!`;
}

async function seedUsers() {
  const result = { created: 0, skipped: 0, credentials: [] };

  for (const data of demoUsers) {
    const existing = await User.findOne({
      $or: [{ institutionalId: data.institutionalId }, { email: data.email }],
    }).select("_id");
    if (existing) {
      result.skipped += 1;
      continue;
    }

    const password = randomDemoPassword();
    const user = new User({
      ...data,
      status: "active",
      joinedDate: new Date(),
    });
    await user.setPassword(password);
    try {
      await user.save();
      result.created += 1;
      result.credentials.push({
        institutionalId: data.institutionalId,
        password,
        role: data.role,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      result.skipped += 1;
    }
  }

  return result;
}

async function seedBooks() {
  const result = { created: 0, skipped: 0 };

  for (const data of demoBooks) {
    const existing = await Book.findOne({
      $or: [{ isbn: data.isbn }, { catalogId: data.catalogId }],
    }).select("_id");
    if (existing) {
      result.skipped += 1;
      continue;
    }

    try {
      await Book.create(data);
      result.created += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
      result.skipped += 1;
    }
  }

  return result;
}

async function main() {
  try {
    await connectDB();
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    if (hello.msg !== "isdbgrid" && !hello.setName) {
      throw new Error("Demo seeding requires a replica set or sharded cluster.");
    }

    const users = await seedUsers();
    const books = await seedBooks();
    console.info(
      JSON.stringify({
        users: { created: users.created, skipped: users.skipped },
        books: { created: books.created, skipped: books.skipped },
        temporaryCredentials: users.credentials,
        note: "Passwords are generated for newly created users only. Store them securely; reruns do not reset skipped accounts.",
      }),
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  const message =
    error?.code === 8000 || error?.codeName === "AtlasError"
      ? "Database access was denied during safe seed preflight/write. No existing records were overwritten or deleted."
      : error?.message?.includes("MONGODB_URI")
        ? "MONGODB_URI is not configured."
        : "Demo seed failed. Check database connectivity, permissions, and model validation; no records were deleted or overwritten.";
  console.error(message);
  process.exitCode = 1;
});
