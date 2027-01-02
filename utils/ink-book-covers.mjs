#!/usr/bin/env node
// Turns book covers into the one-bit prints on the /data/#reading shelf.
//
//   npm run ink:covers                              every synced book without one
//   npm run ink:covers -- "Deep Work" cover.jpg     one book, from a file or URL
//
// Writes src/static/img/books/<title>.png (2-4 KB each). Commit the result.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

import {
  bookSlug,
  findInk,
  INK_DIR,
  INK_WIDTH,
  inkPixels,
} from "../src/_utils/bookInk.js";

export async function inkCover(input) {
  const { data, info } = await sharp(input)
    .rotate()
    .resize({ width: INK_WIDTH })
    .flatten({ background: "#ffffff" })
    .toColourspace("srgb")
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  return sharp(inkPixels(data, width, height), {
    raw: { width, height, channels: 4 },
  })
    .png({ palette: true, colours: 2, dither: 0, compressionLevel: 9 })
    .toBuffer();
}

async function readCover(source) {
  if (!/^https?:/.test(source)) return readFile(source);
  const response = await fetch(source, {
    headers: { "User-Agent": "carteakey.dev reading shelf" },
  });
  if (!response.ok) throw new Error(`${source} returned ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function save(title, source) {
  const png = await inkCover(await readCover(source));
  const file = fileURLToPath(new URL(`${bookSlug(title)}.png`, INK_DIR));
  await writeFile(file, png);
  console.log(`${title} -> ${file}`);
}

async function main([title, source]) {
  await mkdir(INK_DIR, { recursive: true });
  if (title) {
    if (!source) throw new Error("Give a title and a cover file or URL.");
    return save(title, source);
  }

  const { default: loadReading } = await import("../src/_data/reading.js");
  const reading = await loadReading();
  const books = [
    ...reading.currently_reading,
    ...reading.read,
    ...reading.want_to_read,
  ];
  for (const book of books) {
    if (!book.cover || findInk(book.title)) continue;
    try {
      await save(book.title, book.cover);
    } catch (error) {
      console.warn(`${book.title}: ${error.message}`);
    }
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main(process.argv.slice(2));
}
