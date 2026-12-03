const origin = "https://openlibrary.org";

export function normalizeISBN(value) {
  return value.replace(/[-\s]/g, "").toUpperCase();
}

function validISBN(isbn) {
  if (/^\d{9}[\dX]$/.test(isbn)) {
    return [...isbn].reduce((sum, digit, index) => sum + (digit === "X" ? 10 : Number(digit)) * (10 - index), 0) % 11 === 0;
  }
  if (/^\d{13}$/.test(isbn)) {
    return [...isbn].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0) % 10 === 0;
  }
  return false;
}

export async function lookupISBN(value, catalog, currentId, signal) {
  const isbn = normalizeISBN(value);
  const existing = catalog.find((book) => book.id !== currentId && normalizeISBN(book.isbn || "") === isbn);
  if (existing && isbn) return { existing };
  if (!validISBN(isbn)) throw new Error("Enter a valid ISBN-10 or ISBN-13 for online lookup.");

  const response = await fetch(origin + "/isbn/" + isbn + ".json", { signal });
  if (response.status === 404) throw new Error("Open Library has no edition for this ISBN.");
  if (!response.ok) throw new Error("Open Library could not complete the lookup. Try again or enter the details manually.");
  const edition = await response.json();
  const authorKeys = (Array.isArray(edition.authors) ? edition.authors : [])
    .map((author) => author.key)
    .filter((key) => typeof key === "string" && /^\/(authors|a)\/OL\d+A$/.test(key));
  const authorResults = await Promise.allSettled(authorKeys.map(async (key) => {
    const result = await fetch(origin + key + ".json", { signal });
    if (!result.ok) throw new Error("Author unavailable");
    return (await result.json()).name;
  }));
  const authors = authorResults.filter(({ status, value: name }) => status === "fulfilled" && typeof name === "string")
    .map(({ value: name }) => name.trim()).filter(Boolean);
  const year = typeof edition.publish_date === "string" ? edition.publish_date.match(/\b\d{4}\b/)?.[0] : undefined;
  const description = typeof edition.description === "string" ? edition.description : edition.description?.value;
  const fields = {
    title: edition.title, author: [...new Set(authors)].join(", "),
    publisher: edition.publishers?.[0], year, description,
  };
  return {
    fields: Object.fromEntries(Object.entries(fields).filter(([, item]) => typeof item === "string" && item.trim())),
    partial: authorResults.some(({ status }) => status === "rejected"),
  };
}
