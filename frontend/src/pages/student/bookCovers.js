const apiBookCoverLookups = new Map();

function normalizeBookCoverText(value) {
  return String(value || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function getBookCoverPalette(category) {
  const normalizedCategory = normalizeBookCoverText(category);
  if (/artificial intelligence|machine learning|deep learning/.test(normalizedCategory)) {
    return ["#193b50", "#47877e", "#d9b779"];
  }
  if (/algorithm|data structure/.test(normalizedCategory)) {
    return ["#252d50", "#615a91", "#d6b77c"];
  }
  if (/web|javascript/.test(normalizedCategory)) {
    return ["#173d55", "#327d83", "#edbc73"];
  }
  if (/database/.test(normalizedCategory)) {
    return ["#1e3c4b", "#357c78", "#d7b979"];
  }
  if (/network/.test(normalizedCategory)) {
    return ["#213651", "#3f6b8c", "#e0bd79"];
  }
  if (/operating system/.test(normalizedCategory)) {
    return ["#343151", "#765e86", "#d7b77d"];
  }
  if (/software|programming|computer/.test(normalizedCategory)) {
    return ["#193d50", "#367a78", "#d8b775"];
  }
  return ["#28374a", "#607264", "#dfc28a"];
}

function wrapBookCoverText(value, maxLength, maxLines) {
  const words = String(value || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > maxLength && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = candidate;
    }
  }

  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.…]+$/, "")}...`;
  }
  return lines;
}

function escapeBookCoverSvgText(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function getApiBookCoverFallbackUrl(book) {
  const [baseColor, accentColor, highlightColor] = getBookCoverPalette(book?.category);
  const title = wrapBookCoverText(book?.title || "Library Selection", 24, 4);
  const author = wrapBookCoverText(book?.author || "LibBrigade Collection", 34, 2);
  const titleSize = title.join("").length > 65 ? 26 : 31;
  const titleMarkup = title
    .map(
      (line, index) =>
        `<tspan x="56" dy="${index === 0 ? 0 : titleSize + 8}">${escapeBookCoverSvgText(line)}</tspan>`,
    )
    .join("");
  const authorMarkup = author
    .map(
      (line, index) =>
        `<tspan x="58" dy="${index === 0 ? 0 : 20}">${escapeBookCoverSvgText(line)}</tspan>`,
    )
    .join("");
  const category = escapeBookCoverSvgText(
    wrapBookCoverText(book?.category || "Library Collection", 28, 1)[0],
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="540" viewBox="0 0 360 540"><defs><linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${baseColor}"/><stop offset="1" stop-color="${accentColor}"/></linearGradient><pattern id="weave" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 32 32 0M-8 8 8-8M24 40 40 24" stroke="#fff" stroke-opacity=".045" stroke-width="1"/></pattern></defs><rect width="360" height="540" fill="url(#paper)"/><rect width="360" height="540" fill="url(#weave)"/><path d="M0 0h18v540H0z" fill="#071b28" fill-opacity=".26"/><circle cx="294" cy="142" r="95" fill="none" stroke="${highlightColor}" stroke-opacity=".24" stroke-width="1"/><circle cx="294" cy="142" r="72" fill="none" stroke="${highlightColor}" stroke-opacity=".32" stroke-width="1"/><path d="M237 142h114M294 85v114" stroke="${highlightColor}" stroke-opacity=".32"/><path d="M44 210h272" stroke="${highlightColor}" stroke-opacity=".76" stroke-width="2"/><text x="54" y="58" fill="#fff" fill-opacity=".93" font-family="Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="3">LIBBRIGADE</text><text x="56" y="91" fill="#fff" fill-opacity=".72" font-family="Arial,sans-serif" font-size="9" letter-spacing="2">LIBRARY COLLECTION</text><text x="56" y="273" fill="#fff" font-family="Georgia,serif" font-size="${titleSize}" font-weight="600">${titleMarkup}</text><text x="58" y="415" fill="${highlightColor}" font-family="Arial,sans-serif" font-size="9" font-weight="700" letter-spacing="2">BY</text><text x="58" y="442" fill="#fff" fill-opacity=".9" font-family="Arial,sans-serif" font-size="14">${authorMarkup}</text><path d="M58 478h244" stroke="#fff" stroke-opacity=".32"/><text x="58" y="505" fill="#fff" fill-opacity=".78" font-family="Arial,sans-serif" font-size="10" letter-spacing="1.5">${category.toUpperCase()}</text><path d="M310 540V470" stroke="${highlightColor}" stroke-width="2" stroke-opacity=".8"/></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function getApiBookCoverUrl(book) {
  const isbn = String(book?.isbn || "").replace(/[-\s]/g, "").toUpperCase();
  const isValidIsbn13 =
    /^\d{13}$/.test(isbn) &&
    [...isbn].reduce(
      (sum, digit, index) => sum + Number(digit) * (index % 2 === 0 ? 1 : 3),
      0,
    ) %
      10 ===
    0;
  const isValidIsbn10 =
    /^\d{9}[\dX]$/.test(isbn) &&
    [...isbn].reduce(
      (sum, digit, index) =>
        sum + (digit === "X" ? 10 : Number(digit)) * (10 - index),
      0,
    ) %
      11 ===
    0;
  if (!isValidIsbn10 && !isValidIsbn13) return null;
  return `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-L.jpg?default=false`;
}

function doesOpenLibraryBookMatch(book, candidate, isbn) {
  const candidateIsbns = Array.isArray(candidate.isbn)
    ? candidate.isbn.map((value) => String(value).replace(/[-\s]/g, "").toUpperCase())
    : [];
  if (!candidateIsbns.includes(isbn)) return false;
  if (
    normalizeBookCoverText(candidate.title) !==
    normalizeBookCoverText(book.title)
  ) {
    return false;
  }

  const expectedAuthors = String(book.author || "")
    .split(/\s*,\s*|\s+and\s+/i)
    .map(normalizeBookCoverText)
    .filter(Boolean);
  const candidateAuthors = Array.isArray(candidate.author_name)
    ? candidate.author_name.map(normalizeBookCoverText)
    : [];

  return (
    expectedAuthors.length > 0 &&
    candidateAuthors.length > 0 &&
    expectedAuthors.every((expected) => {
      const expectedWords = expected.split(" ");
      return candidateAuthors.some((candidateAuthor) => {
        if (candidateAuthor === expected) return true;
        const candidateWords = candidateAuthor.split(" ");
        return (
          expectedWords.length > 1 &&
          candidateWords.includes(expectedWords[0]) &&
          candidateWords.includes(expectedWords[expectedWords.length - 1])
        );
      });
    })
  );
}

export function getVerifiedApiBookCoverUrl(book) {
  const isbnUrl = getApiBookCoverUrl(book);
  if (!isbnUrl || !book?.title || !book?.author) return Promise.resolve(null);

  const isbn = String(book.isbn).replace(/[-\s]/g, "").toUpperCase();
  const cacheKey = `${isbn}:${normalizeBookCoverText(book.title)}:${normalizeBookCoverText(book.author)}`;
  if (!apiBookCoverLookups.has(cacheKey)) {
    const searchUrl = new URL("https://openlibrary.org/search.json");
    searchUrl.searchParams.set("isbn", isbn);
    searchUrl.searchParams.set(
      "fields",
      "title,author_name,isbn,cover_i",
    );
    searchUrl.searchParams.set("limit", "10");

    apiBookCoverLookups.set(
      cacheKey,
      fetch(searchUrl, { signal: AbortSignal.timeout(6000) })
        .then((response) => {
          if (!response.ok) return null;
          return response.json();
        })
        .then((result) => {
          const match = result?.docs?.find(
            (candidate) =>
              candidate.cover_i &&
              doesOpenLibraryBookMatch(book, candidate, isbn),
          );
          return match
            ? `https://covers.openlibrary.org/b/id/${encodeURIComponent(match.cover_i)}-L.jpg?default=false`
            : null;
        })
        .catch((error) => {
          console.warn("Book cover metadata lookup failed; using generated cover.", error);
          return null;
        }),
    );
  }
  return apiBookCoverLookups.get(cacheKey);
}

