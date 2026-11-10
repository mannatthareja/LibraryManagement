function sendControllerError(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (Number.isInteger(error.status) && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ error: error.message });
  }

  if (error.code === 11000) {
  return res.status(409).json({
    error: "A record with the same unique value already exists."
  });
}

  console.error(error);
  return res.status(500).json({ error: "Internal server error." });
}

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

module.exports = { httpError, sendControllerError };