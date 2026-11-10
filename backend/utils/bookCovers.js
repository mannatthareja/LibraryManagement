const coversByTitle = new Map([
  ["clean code", "cleancode.jpg"],
  ["introduction to algorithms", "clrs.jpg"],
  ["clrs", "clrs.jpg"],
  ["artificial intelligence a modern approach", "ai-modern-approach.jpg"],
  ["computer networks", "computer-networks.jpg"],
  ["database system concepts", "database.jpg"],
  ["database systems", "database.jpg"],
  ["deep learning", "deep-learning.jpg"],
  ["data structures and algorithms", "dsa.jpg"],
  ["data structures", "dsa.jpg"],
  ["eloquent javascript", "eloquent-js.jpg"],
  ["hands on machine learning", "hands-on-ml.jpg"],
  ["javascript the good parts", "javascript-good-parts.jpg"],
  ["operating system concepts", "os.jpg"],
  ["operating systems", "os.jpg"],
  ["python crash course", "python-crash-course.jpg"],
]);

const coverFilenames = new Set([
  "ai-modern-approach.jpg",
  "cleancode.jpg",
  "clrs.jpg",
  "computer-networks.jpg",
  "cover-placeholder.svg",
  "database.jpg",
  "deep-learning.jpg",
  "dsa.jpg",
  "eloquent-js.jpg",
  "hands-on-ml.jpg",
  "javascript-good-parts.jpg",
  "os.jpg",
  "python-crash-course.jpg",
]);

function normalizeTitle(title) {
  return String(title || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function bookCoverForTitle(title) {
  const filename = coversByTitle.get(normalizeTitle(title));
  return filename ? `assets/images/books/${filename}` : null;
}

function isValidBookCoverPath(value) {
  if (typeof value !== "string") return false;
  const prefix = "assets/images/books/";
  return value.startsWith(prefix) && coverFilenames.has(value.slice(prefix.length));
}

function resolveBookCover(title, requestedCover) {
  if (requestedCover !== undefined) {
    if (requestedCover === null || requestedCover === "") return null;
    if (!isValidBookCoverPath(requestedCover)) {
      const error = new Error("coverImage must refer to an existing book cover asset.");
      error.status = 400;
      throw error;
    }
    return requestedCover;
  }
  return bookCoverForTitle(title);
}

module.exports = {
  bookCoverForTitle,
  isValidBookCoverPath,
  resolveBookCover,
};
