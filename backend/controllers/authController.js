const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function login(req, res, next) {
  const { institutionalId, password } = req.body || {};

  if (
    typeof institutionalId !== "string" ||
    !institutionalId.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      error: "Institutional ID and password are required.",
    });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return next(new Error("JWT_SECRET is not configured."));
  }

  try {
    const user = await User.findOne({
      institutionalId: institutionalId.trim(),
    }).select("+passwordHash");

    if (
      !user ||
      user.status !== "active" ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return res.status(401).json({ error: "Invalid institutional ID or password." });
    }

    const token = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      jwtSecret,
      { expiresIn: "1h" },
    );

    return res.json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        institutionalId: user.institutionalId,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { login };
