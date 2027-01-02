import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  bookSlug,
  findInk,
  INK_WIDTH,
  inkPixels,
  shortTitle,
} from "../src/_utils/bookInk.js";
import * as readingData from "../src/_data/reading.js";
import { bookSpine, textWidth } from "../src/_utils/bookSpine.js";
import { arrangeShelves, mergeBooks } from "../src/_utils/readingShelves.js";
import { inkCover } from "../utils/ink-book-covers.mjs";

describe("book titles", () => {
  it("drops series and subtitles", () => {
    assert.equal(shortTitle("Dune (Dune, #1)"), "Dune");
    assert.equal(shortTitle("Factfulness: Ten Reasons"), "Factfulness");
    assert.equal(
      bookSlug("The Heart of the Buddha's Teaching"),
      "the-heart-of-the-buddhas-teaching",
    );
    assert.equal(bookSlug("Invincible #2"), "invincible-2");
  });
});

describe("inked covers", () => {
  it("finds a print by title, whatever the edition is called", () => {
    const ink = findInk("Dune (Dune, #1)");
    assert.equal(ink.src, "/img/books/dune.png");
    assert.equal(ink.width, INK_WIDTH);
    assert.ok(ink.height > INK_WIDTH);
    assert.equal(findInk("A book nobody has inked"), null);
    assert.equal(findInk(""), null);
  });

  it("leaves dark pixels clear and light pixels as paper", () => {
    const width = 8;
    const height = 8;
    const pixels = new Uint8Array(width * height * 3);
    for (let i = 0; i < pixels.length; i++) {
      pixels[i] = (i / 3) % width < 4 ? 0 : 255;
    }
    const out = inkPixels(pixels, width, height);
    assert.equal(out[3], 0);
    assert.deepEqual([...out.slice(7 * 4, 8 * 4)], [244, 243, 238, 255]);
  });

  it("writes a small PNG at shelf width", async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450"><rect width="300" height="450" fill="#fff"/><rect width="300" height="200"/></svg>',
    );
    const png = await inkCover(svg);
    assert.equal(png.readUInt32BE(16), INK_WIDTH);
    assert.equal(png.readUInt32BE(20), 156);
    assert.ok(png.length < 2000);
  });
});

describe("book spines", () => {
  const books = [
    { title: "Nexus", author: "Yuval Noah Harari" },
    { title: "A Game of Thrones", author: "George R.R. Martin" },
    {
      title: "The Visual Display of Quantitative Information",
      author: "Edward R. Tufte",
    },
  ];

  it("keeps the title clear of the author on every spine", () => {
    for (const book of books) {
      const spine = bookSpine(book);
      const room = spine.height - 21 - 16 - spine.surname.length * 6.1;
      for (const line of spine.lines) {
        assert.ok(textWidth(line.text) * spine.size <= room, line.text);
      }
    }
  });

  it("splits long titles over two lines and is stable between builds", () => {
    assert.equal(bookSpine(books[0]).lines.length, 1);
    assert.deepEqual(
      bookSpine(books[2]).lines.map((line) => line.text),
      ["The Visual Display of", "Quantitative Information"],
    );
    assert.deepEqual(bookSpine(books[1]), bookSpine(books[1]));
  });

  it("copes with a book that has no author", () => {
    assert.equal(bookSpine({ title: "Beowulf" }).surname, "");
    assert.ok(bookSpine({ title: "Beowulf", author: null }).size > 9);
  });
});

describe("reading shelves", () => {
  it("exports only a default function, so Eleventy calls it", () => {
    assert.deepEqual(Object.keys(readingData), ["default"]);
  });

  it("matches a manual book to a different Goodreads edition", () => {
    const books = mergeBooks(
      [
        {
          title: "Nexus: A Brief History",
          author: "Yuval Noah Harari",
          goodreadsId: "1",
          source: "goodreads",
        },
      ],
      [
        {
          title: "Nexus",
          author: "Yuval Noah Harari",
          goodreadsId: "2",
          progress: 40,
        },
        { title: "Alchemy", author: "Rory Sutherland" },
      ],
    );
    assert.equal(books.length, 2);
    assert.equal(books[0].progress, 40);
    assert.equal(books[0].source, "goodreads+manual");
    assert.equal(books[1].source, "manual");
  });

  it("removes a hidden book", () => {
    const synced = [
      { title: "Dune", author: "Frank Herbert", goodreadsId: "1" },
    ];
    assert.deepEqual(
      mergeBooks(synced, [{ goodreadsId: "1", hidden: true }]),
      [],
    );
  });

  it("puts books in progress first and drops started books from the wish list", () => {
    const shelves = arrangeShelves({
      currently_reading: [
        { title: "Meditations", author: "Marcus Aurelius" },
        {
          title: "Dune",
          author: "Frank Herbert",
          goodreadsId: "9",
          progress: 10,
        },
      ],
      read: [],
      want_to_read: [
        { title: "Meditations", author: "Marcus Aurelius" },
        { title: "Deep Work", author: "Cal Newport" },
      ],
    });
    assert.deepEqual(
      shelves.currently_reading.map((book) => book.title),
      ["Dune", "Meditations"],
    );
    assert.equal(
      shelves.in_progress[0].url,
      "https://www.goodreads.com/book/show/9",
    );
    assert.deepEqual(
      shelves.want_to_read.map((book) => book.title),
      ["Deep Work"],
    );
  });
});
