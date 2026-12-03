const bcrypt = require("bcrypt");
const mongoose = require("mongoose");

const SALT_ROUNDS = 12;
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,  
      required: true,
      trim: true,
    },
    institutionalId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      validate: {
        validator: (value) => BCRYPT_HASH_PATTERN.test(value),
        message: "Password must be stored as a bcrypt hash.",
      },
    },
    role: {
      type: String,
      required: true,
      enum: ["student", "librarian", "admin"],
    },
    department: {
      type: String,
      trim: true,
    },
    semester: {
      type: Number,
      min: 1,
      max: 8,
    },
    phone: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    joinedDate: {
      type: Date,
    },
  },
  { timestamps: true },
);

userSchema.methods.setPassword = async function setPassword(password) {
  if (typeof password !== "string" || password.length === 0) {
    throw new TypeError("Password must be a non-empty string.");
  }

  this.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
};

module.exports = mongoose.model("User", userSchema);
