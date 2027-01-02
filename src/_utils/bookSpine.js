import { shortTitle } from "./bookInk.js";

// Rough Fraunces 600 advance widths in ems, rounded up. There is no canvas at
// build time, and a title only has to fit its spine.
const WIDTHS = [
  [/[mMW@]/, 1.04],
  [/[w&%]/, 0.9],
  [/[A-HJ-LN-VX-Z0]/, 0.8],
  [/[1-9]/, 0.66],
  [/[iIjl.,'!:;|()-]/, 0.38],
  [/[tfrs/]/, 0.5],
  [/\s/, 0.24],
];
const MONO_WIDTH = 6.1; // one Ioskeley Mono character at 10px

export function textWidth(text) {
  let width = 0;
  for (const character of text) {
    width += WIDTHS.find(([set]) => set.test(character))?.[1] ?? 0.64;
  }
  return width;
}

// The same book always gets the same spine.
function hash(text) {
  let h = 2166136261;
  for (const character of text) {
    h = Math.imul(h ^ character.codePointAt(0), 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  return (h ^ (h >>> 13)) >>> 0;
}

function halve(title) {
  const words = title.split(/\s+/);
  let best = [title];
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    if (longest(lines) < longest(best)) best = lines;
  }
  return best;
}

const longest = (lines) => Math.max(...lines.map(textWidth));

const ORNAMENTS = ["rules", "band", "lines", "dots"];

// A spine is as tall as its title needs. Long titles take two lines on a wider
// spine. All numbers are CSS pixels; components/book-shelf.njk draws them.
export function bookSpine({ title = "", author = "" }) {
  const seed = hash(title + author);
  const name = shortTitle(title);
  const surname = (author || "").split(",")[0].trim().split(/\s+/).pop();
  const lines = textWidth(name) > 11 ? halve(name) : [name];
  const double = lines.length > 1;
  const ems = longest(lines);
  const reserved = Math.round(surname.length * MONO_WIDTH + 46);
  const height = Math.min(
    232,
    Math.max(168 + ((seed >>> 4) % 46), Math.ceil(ems * 12.5 + reserved)),
  );
  const width = double ? 47 : 31 + (seed % 11);
  const size = Math.min(double ? 14 : 17, (height - reserved) / ems);

  return {
    width,
    height,
    surname,
    size: Math.round(size * 10) / 10,
    lines: lines.map((text, i) => ({
      text,
      x: width / 2 + (double ? (i ? -9 : 9) : 0),
    })),
    ornament: ORNAMENTS[(seed >>> 9) % ORNAMENTS.length],
    paper: (seed >>> 12) % 3,
  };
}
