import { closeSync, openSync, readSync } from "node:fs";

export const INK_DIR = new URL("../static/img/books/", import.meta.url);
export const INK_WIDTH = 104;
const PAPER = [244, 243, 238];

// "Dune (Dune, #1)" and "Factfulness: Ten Reasons..." are Dune and Factfulness.
export function shortTitle(title = "") {
  const plain = title.replace(/\s*\([^)]*\)\s*$/, "");
  return plain.split(/:\s/)[0] || plain;
}

export function bookSlug(title = "") {
  return shortTitle(title)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// A book finds its inked cover by title, so a synced book and a manual entry,
// or two editions of it, share one file.
export function findInk(title, dir = INK_DIR) {
  const slug = bookSlug(title);
  if (!slug) return null;
  let file;
  try {
    file = openSync(new URL(`${slug}.png`, dir));
    const header = Buffer.alloc(24);
    readSync(file, header, 0, 24, 0);
    return {
      src: `/img/books/${slug}.png`,
      width: header.readUInt32BE(16),
      height: header.readUInt32BE(20),
    };
  } catch {
    return null;
  } finally {
    if (file !== undefined) closeSync(file);
  }
}

// One-bit Atkinson dither. Paper pixels come out opaque and ink pixels clear,
// so the page colours the ink: grey for unread, accent for the part read.
// `pixels` is RGB, three bytes a pixel; the result is RGBA.
export function inkPixels(pixels, width, height) {
  const size = width * height;

  const mix = (r, g, b) => {
    const values = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      values[i] =
        (pixels[i * 3] * r + pixels[i * 3 + 1] * g + pixels[i * 3 + 2] * b) /
        255;
    }
    const sorted = Float32Array.from(values).sort();
    const low = sorted[Math.floor(size * 0.02)];
    const range = Math.max(0.15, sorted[Math.floor(size * 0.98)] - low);
    return values.map((v) => Math.min(1, Math.max(0, (v - low) / range)));
  };
  const detail = (tone) => {
    let sum = 0;
    for (let y = 2; y < height - 2; y++) {
      for (let x = 2; x < width - 2; x++) {
        const i = y * width + x;
        sum += Math.abs(tone[i] - tone[i + 2]);
        sum += Math.abs(tone[i] - tone[i + 2 * width]);
      }
    }
    return sum;
  };

  // Gold on cream and orange on blue vanish in plain grey, so a cover uses the
  // red or blue channel when its lettering is clearly sharper there.
  let tone = mix(0.3, 0.59, 0.11);
  let best = detail(tone) * 1.12;
  for (const channel of [mix(1, 0, 0), mix(0, 0, 1)]) {
    const score = detail(channel);
    if (score > best) [best, tone] = [score, channel];
  }

  // A little sharpening keeps small lettering readable.
  const grey = new Float32Array(size);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const around =
        (tone[y ? i - width : i] +
          tone[y < height - 1 ? i + width : i] +
          tone[x ? i - 1 : i] +
          tone[x < width - 1 ? i + 1 : i]) /
        4;
      grey[i] = Math.min(1, Math.max(0, tone[i] + (tone[i] - around) * 0.9));
    }
  }

  const spread = [
    [1, 0],
    [2, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
    [0, 2],
  ];
  const out = new Uint8Array(size * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const paper = grey[i] > 0.5;
      const error = (grey[i] - (paper ? 1 : 0)) / 8;
      for (const [dx, dy] of spread) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny < height) {
          grey[ny * width + nx] += error;
        }
      }
      if (paper) out.set([...PAPER, 255], i * 4);
    }
  }
  return out;
}
