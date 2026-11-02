const mongoose = require("mongoose");

async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is not configured.");
  }

  try {
    await mongoose.connect(mongoUri);
    console.info("MongoDB connection established.");
  } catch {
    throw new Error(
      "MongoDB connection failed. Verify MONGODB_URI and database availability.",
    );
  }
}

module.exports = connectDB;
