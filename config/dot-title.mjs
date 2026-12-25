// Page titles drawn in halftone dots, like the year on the 2026 wrap cards.
//
//   {{ pageTitle | dotTitle }}
//
// Each word is one inline SVG, so a long title still wraps. The real text stays
// in the page for screen readers and search; the dots are hidden from both.
// Glyph grids come from config/dot-font.json (utils/dot-font.py).
import { readFileSync } from "node:fs";
import { escapeHtml } from "./text.mjs";

const FONT = JSON.parse(
  readFileSync(new URL("./dot-font.json", import.meta.url), "utf8"),
);

// Same dot as the halftone scenes, but a full dot just touches its neighbour,
// so letters read as dots and not as solid ink.
const FULL_DOT = 0.96;

function drawWord(word) {
  const levels = Array.from({ length: FONT.levels + 1 }, () => []);
  const dots = [];
  let pen = 0;
  let previous = "";
  for (const char of word) {
    const glyph = FONT.glyphs[char];
    pen += FONT.kern[previous + char] ?? 0;
    glyph.g.split("/").forEach((row, r) => {
      [...row].forEach((level, c) => {
        if (level !== "0")
          dots.push([pen + glyph.x + c, glyph.y + r, Number(level)]);
      });
    });
    pen += glyph.a;
    previous = char;
  }

  const left = Math.min(0, ...dots.map(([x]) => x));
  const width = Math.max(pen, ...dots.map(([x]) => x + 1)) - left;
  for (const [x, y, level] of dots) levels[level].push(`M${x - left} ${y}h0`);
  // One path of zero-length round strokes per dot size, as in halftoneStills.js.
  const paths = levels
    .map((d, level) =>
      d.length
        ? `<path stroke-width="${(FULL_DOT * Math.sqrt(level / FONT.levels)).toFixed(2)}" d="${d.join("")}"/>`
        : "",
    )
    .join("");
  return `<svg class="dot-word" viewBox="-.5 -.5 ${width} ${FONT.rows}" width="${width}" height="${FONT.rows}">${paths}</svg>`;
}

export function dotTitle(value = "") {
  const text = String(value ?? "").trim();
  const words = text.split(/\s+/).filter(Boolean);
  const drawable = words.every((word) =>
    [...word].every((char) => FONT.glyphs[char]),
  );
  // An emoji or a script the grid doesn't hold: leave the title as type.
  if (!words.length || !drawable) return escapeHtml(text);
  return `<span class="sr-only">${escapeHtml(text)}</span><span class="dot-title" aria-hidden="true">${words.map(drawWord).join("")}</span>`;
}
