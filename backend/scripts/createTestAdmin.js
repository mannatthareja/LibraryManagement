require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

async function createTestAdmin() {
  const institutionalId = process.env.TEST_ADMIN_INSTITUTIONAL_ID?.trim();
  const name = process.env.TEST_ADMIN_NAME?.trim();
  const email = process.env.TEST_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.TEST_ADMIN_PASSWORD;

  if (!institutionalId || !name || !email || !password) {
    throw new Error("Set all TEST_ADMIN_* variables before running this script.");
  }

  await connectDB();

  const existingUser = await User.exists({
    $or: [{ institutionalId }, { email }],
  });

  if (existingUser) {
    throw new Error(
      "A user with the configured institutional ID or email already exists; no user was inserted.",
    );
  }

  const user = new User({
    institutionalId,
    name,
    email,
    role: "admin",
    status: "active",
    joinedDate: new Date(),
  });
  await user.setPassword(password);
  await user.save();

  console.info("Temporary admin test user created successfully.");
}

createTestAdmin()
  .catch((error) => {
    if (error.code === 11000) {
      console.error(
        "A user with the configured institutional ID or email already exists; no user was inserted.",
      );
    } else {
      console.error(
        "Unable to create temporary admin test user. Check the required environment variables and database connection.",
      );
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
