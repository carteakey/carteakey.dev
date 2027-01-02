import { readFile } from "node:fs/promises";
import { load } from "js-yaml";
import { bookSlug, findInk, shortTitle } from "../_utils/bookInk.js";
import { fetchWithFallback } from "../_utils/fetchWithFallback.js";

const GOODREADS_USER_ID = "202119302";
const GOODREADS_PROFILE_URL = "https://www.goodreads.com/carteakey";
const GOODREADS_SHOW_URL = `https://www.goodreads.com/user/show/${GOODREADS_USER_ID}-kartikey-chauhan`;
const MANUAL_DATA_PATH = new URL("./reading-manual.yaml", import.meta.url);

const shelves = {
  currently_reading: "currently-reading",
  read: "read",
  want_to_read: "to-read",
};

function decodeXml(value = "") {
  return value
    .replace(/^<!\[CDATA\[|\]\]>$/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function getTag(xml, tag) {
  const match = xml.match(
    new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"),
  );
  return decodeXml(match?.[1]);
}

function parseGoodreadsFeed(xml, shelf) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(([, item]) => {
    const goodreadsId = getTag(item, "book_id");
    const rating = Number.parseInt(getTag(item, "user_rating"), 10);
    const finished = getTag(item, "user_read_at");

    return {
      title: getTag(item, "title"),
      author: getTag(item, "author_name"),
      goodreadsId,
      url: `https://www.goodreads.com/book/show/${goodreadsId}`,
      cover:
        getTag(item, "book_large_image_url") || getTag(item, "book_image_url"),
      ...(rating > 0 ? { rating } : {}),
      ...(finished
        ? { finished: new Date(finished).toISOString().slice(0, 10) }
        : {}),
      source: "goodreads",
      shelf,
    };
  });
}

function parsePublicCurrentlyReading(html = "") {
  const start = html.indexOf('id="currentlyReadingReviews"');
  if (start < 0) return [];
  const slice = html.slice(start, start + 24000);
  const blocks = slice.split('<div class="Updates').slice(1);
  const books = [];
  for (const block of blocks) {
    const titleMatch = block.match(
      /<a[^>]*class="bookTitle"[^>]*href="\/book\/show\/(\d+)[^"]*"[^>]*>([\s\S]*?)<\/a>/i,
    );
    if (!titleMatch) continue;
    const goodreadsId = titleMatch[1];
    const title = decodeXml(titleMatch[2].replace(/<[^>]+>/g, ""));
    const authorMatch = block.match(
      /<a[^>]*class="authorName"[^>]*>([\s\S]*?)<\/a>/i,
    );
    const author = authorMatch
      ? decodeXml(authorMatch[1].replace(/<[^>]+>/g, ""))
      : "";
    const coverMatch = block.match(
      /<img[^>]*src="(https:\/\/i\.gr-assets\.com\/[^"]+)"/i,
    );
    const cover = coverMatch
      ? coverMatch[1].replace(/\._S[XY]\d+_\./, "._SY475_.")
      : "";
    books.push({
      title,
      author,
      goodreadsId,
      url: `https://www.goodreads.com/book/show/${goodreadsId}`,
      cover,
      source: "goodreads",
      shelf: "currently-reading",
    });
  }
  return books;
}

async function fetchPublicCurrentlyReading() {
  return fetchWithFallback({
    cacheKey: `goodreads-${GOODREADS_USER_ID}-profile-currently-reading`,
    cacheDuration: "6h",
    fallbackData: [],
    fetchFn: async () => {
      const response = await fetch(GOODREADS_SHOW_URL, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; carteakey.dev reading shelf)",
        },
      });
      if (!response.ok) {
        throw new Error(`Goodreads profile returned ${response.status}`);
      }
      return parsePublicCurrentlyReading(await response.text());
    },
  });
}

async function fetchShelf(shelf) {
  const rssKey = process.env.GOODREADS_RSS_KEY;
  return fetchWithFallback({
    cacheKey: `goodreads-${GOODREADS_USER_ID}-${shelf}`,
    cacheDuration: "6h",
    fallbackData: [],
    missingCacheLevel: rssKey ? "error" : "warn",
    fetchFn: async () => {
      const keyParam = rssKey ? `&key=${encodeURIComponent(rssKey)}` : "";
      const response = await fetch(
        `https://www.goodreads.com/review/list_rss/${GOODREADS_USER_ID}?shelf=${shelf}${keyParam}`,
        { headers: { "User-Agent": "carteakey.dev reading shelf" } },
      );

      if (!response.ok) {
        throw new Error(`Goodreads returned ${response.status}`);
      }

      return parseGoodreadsFeed(await response.text(), shelf);
    },
  });
}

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

export default async function () {
  const manual = load(await readFile(MANUAL_DATA_PATH, "utf8")) || {};
  const shelfEntries = await Promise.all(
    Object.entries(shelves).map(async ([key, shelf]) => {
      let books = await fetchShelf(shelf);
      if (key === "currently_reading" && !books.length) {
        books = await fetchPublicCurrentlyReading();
      }
      return [key, books];
    }),
  );

  return {
    profileUrl: GOODREADS_PROFILE_URL,
    ...arrangeShelves(
      Object.fromEntries(
        shelfEntries.map(([key, books]) => [
          key,
          mergeBooks(books, manual[key]),
        ]),
      ),
    ),
  };
}
