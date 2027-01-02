import { bookSlug, findInk, shortTitle } from "./bookInk.js";

// Editions have different Goodreads ids, so the title and the first author's
// surname count as the same book too.
function titleKey({ title = "", author = "" }) {
  const surname = author.split(",")[0].trim().split(/\s+/).pop().toLowerCase();
  return `${bookSlug(title)}:${surname}`;
}

function isSameBook(a, b) {
  if (a.goodreadsId && a.goodreadsId === b.goodreadsId) return true;
  return titleKey(a) === titleKey(b);
}

export function mergeBooks(goodreadsBooks = [], manualBooks = []) {
  const books = [...(goodreadsBooks || [])];

  for (const manualBook of manualBooks || []) {
    const index = books.findIndex((book) => isSameBook(book, manualBook));
    if (manualBook.hidden) {
      if (index >= 0) books.splice(index, 1);
    } else if (index >= 0) {
      const source =
        books[index].source === "manual" ? "manual" : "goodreads+manual";
      books[index] = { ...books[index], ...manualBook, source };
    } else {
      books.push({ ...manualBook, source: "manual" });
    }
  }

  return books;
}

function isInProgress(book) {
  const hasProgress = book.progress !== undefined && book.progress !== null;
  const hasStarted =
    book.started !== undefined && book.started !== null && book.started !== "";
  return hasProgress || hasStarted;
}

// Books with something to say (progress or a note) get a row with their details.
// The rest stand on the shelf.
function dress(book, inProgress) {
  return {
    ...book,
    ...(book.url || !book.goodreadsId
      ? {}
      : { url: `https://www.goodreads.com/book/show/${book.goodreadsId}` }),
    shortTitle: shortTitle(book.title),
    ink: findInk(book.title),
    detailed: inProgress || Boolean(book.notes),
  };
}

export function arrangeShelves({ currently_reading, read, want_to_read }) {
  const open = currently_reading.map((book) => dress(book, isInProgress(book)));
  const in_progress = open.filter(isInProgress);
  const started = [...currently_reading, ...read];

  return {
    currently_reading: [
      ...in_progress,
      ...open.filter((book) => !isInProgress(book)),
    ],
    in_progress,
    read: read.map((book) => dress(book, false)),
    // A manual want-to-read entry bows out once Goodreads says it was started.
    want_to_read: want_to_read
      .filter((book) => !started.some((other) => isSameBook(book, other)))
      .map((book) => dress(book, false)),
  };
}
