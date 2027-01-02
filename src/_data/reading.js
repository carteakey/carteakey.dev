import { readFile } from "node:fs/promises";
import { load } from "js-yaml";
import { fetchWithFallback } from "../_utils/fetchWithFallback.js";
import { arrangeShelves, mergeBooks } from "../_utils/readingShelves.js";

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

// Helpers live outside _data: a data file with named exports is read as plain
// data, and Eleventy never calls its default function.
export default async function () {
  const manual = load(await readFile(MANUAL_DATA_PATH, "utf8")) || {};
  // A hidden book stays off the site whichever shelf Goodreads moves it to.
  const hidden = Object.values(manual)
    .flat()
    .filter((book) => book?.hidden);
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
          mergeBooks(books, [...(manual[key] || []), ...hidden]),
        ]),
      ),
    ),
  };
}
