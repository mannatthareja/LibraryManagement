const weights = { interest: 10, history: 5, wishlist: 4, approved: 3, pending: 2 };

function normalize(value) {
  return typeof value === "string" ? value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase() : "";
}

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function interestOptions(books) {
  const categories = new Map();
  for (const { category } of books) {
    const key = normalize(category);
    if (!key) continue;
    const label = category.trim().replace(/\s+/g, " ");
    if (!categories.has(key) || compareText(label, categories.get(key)) < 0) {
      categories.set(key, label);
    }
  }
  return [...categories].sort(([a], [b]) => compareText(a, b))
    .map(([key, label]) => ({ key, label }));
}

function recordId(value) {
  const id = value && typeof value === "object" ? value.id || value._id : value;
  return typeof id === "string" ? id : "";
}

export function recommendBooks({ books = [], interests = [], loans = [], wishlistIds = [], requests = [] }) {
  const catalog = new Map();
  const aliases = new Map();
  for (const book of books) {
    const id = recordId(book);
    if (!id || catalog.has(id)) continue;
    catalog.set(id, book);
    if (book.catalogId) aliases.set(String(book.catalogId), id);
  }

  function bookId(value) {
    const id = recordId(value);
    return catalog.has(id) ? id : aliases.get(id) || id;
  }

  const selected = new Map(interestOptions(interests.map((category) => ({ category })))
    .map(({ key, label }) => [key, label]));
  const loanById = new Map(loans.map((loan) => [recordId(loan), loan]));
  const excluded = new Set();
  const evidence = new Map();

  function addEvidence(id, sourceBook, source) {
    const book = catalog.get(id) || sourceBook;
    if (!id || !book) return;
    const category = normalize(book.category);
    const author = normalize(book.author);
    if (!category && !author) return;
    const previous = evidence.get(id);
    if (!previous || weights[source] > weights[previous.source]) {
      evidence.set(id, { category, author, source });
    }
  }

  for (const loan of loans) {
    const id = bookId(loan.book || loan.bookId);
    if (loan.status === "issued" || loan.status === "overdue") excluded.add(id);
    if (["issued", "overdue", "returned"].includes(loan.status)) addEvidence(id, loan.book, "history");
  }
  for (const id of wishlistIds) addEvidence(bookId(id), null, "wishlist");
  for (const request of requests) {
    const id = bookId(request.book || request.bookId);
    if (request.status === "pending") excluded.add(id);
    if (request.status === "approved" && loanById.get(recordId(request.transaction || request.transactionId))?.status !== "returned") {
      excluded.add(id);
    }
    if (request.status === "pending" || request.status === "approved") addEvidence(id, request.book, request.status);
  }

  const candidates = [];
  for (const [id, book] of catalog) {
    if (excluded.has(id) || !normalize(book.title)) continue;
    const category = normalize(book.category);
    const author = normalize(book.author);
    const interest = selected.get(category);
    const matchedSources = new Set();
    let score = interest ? weights.interest : 0;
    for (const match of evidence.values()) {
      if ((category && category === match.category) || (author && author === match.author)) {
        score += weights[match.source];
        matchedSources.add(match.source);
      }
    }
    candidates.push({ id, book, interest, score, matchedSources });
  }

  const available = (item) => Number(item.book.availableCopies) > 0;
  const sortGeneral = (a, b) => (Number(b.book.popularity) || 0) - (Number(a.book.popularity) || 0) ||
    (Number(b.book.rating) || 0) - (Number(a.book.rating) || 0) ||
    compareText(normalize(a.book.title), normalize(b.book.title)) || compareText(a.id, b.id);
  const general = candidates.filter(available).sort(sortGeneral).slice(0, 6);
  const explicitMatches = candidates.some(({ interest }) => interest);
  const personalized = candidates.filter(({ score }) => score > 0)
    .sort((a, b) => Number(Boolean(b.interest)) - Number(Boolean(a.interest)) ||
      Number(available(b)) - Number(available(a)) || b.score - a.score || sortGeneral(a, b));
  const mode = selected.size ? (explicitMatches ? "interests" : "unmatched") : personalized.length ? "activity" : "general";

  return { mode, items: mode === "interests" || mode === "activity" ? personalized.slice(0, 6) : general };
}
