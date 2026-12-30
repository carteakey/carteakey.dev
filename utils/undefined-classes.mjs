// Finds class names used in templates that no stylesheet or script knows about.
// An undefined class fails silently: the markup looks right and nothing is
// styled. Used by utils/check-design.mjs.
import { readFile } from "node:fs/promises";
import path from "node:path";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const ENTRY = "src/static/css/tailwind.css";

// Markers that only matter to other selectors, or to a plugin.
const MARKERS = /^(?:group|peer)(?:\/[\w-]+)?$|^(?:not-prose|dark)$|^pswp__/;

const unescape = (s) =>
  s
    .replace(/\\([0-9a-f]{1,6})\s/gi, (_, h) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/\\(.)/g, "$1");

export function classSelectors(css) {
  return [...css.matchAll(/\.((?:\\[0-9a-f]{1,6}\s|\\.|[\w-])+)/gi)].map((m) =>
    unescape(m[1]),
  );
}

// Literal class tokens in class="..." attributes. Nunjucks output and tags are
// blanked with a marker, so a token built from an expression
// (class="badge-{{ kind }}") is skipped, not guessed at.
export function templateClasses(text) {
  const cleaned = text
    .replace(/\{#[\s\S]*?#\}/g, "")
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/\{\{[\s\S]*?\}\}/g, "\u0000")
    .replace(/\{%[\s\S]*?%\}/g, (tag) =>
      /^\{%-?\s*(?:if|elif|else|endif|for|endfor)\b/.test(tag) ? " " : "\u0000",
    );
  const found = new Set();
  for (const m of cleaned.matchAll(/(?<![\w:.-])class\s*=\s*"([^"]*)"/g)) {
    for (const token of m[1].split(/\s+/)) {
      if (token && !token.includes("\u0000")) found.add(token);
    }
  }
  return found;
}

export async function findUndefinedClasses(templates, extraFiles) {
  const css = await postcss([tailwind({ optimize: false })]).process(
    await readFile(ENTRY, "utf8"),
    { from: path.resolve(ENTRY) },
  );
  const defined = new Set(classSelectors(css.css));
  const words = new Set(); // class hooks read by scripts
  const learn = (text) => {
    for (const m of text.matchAll(/[\w-]+/g)) words.add(m[0]);
  };
  for (const file of extraFiles) {
    const text = await readFile(file, "utf8");
    if (file.endsWith(".css"))
      classSelectors(text).forEach((c) => defined.add(c));
    else learn(text);
  }
  for (const text of templates.values()) {
    for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi))
      classSelectors(m[1]).forEach((c) => defined.add(c));
    for (const m of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))
      learn(m[1]);
  }
  const problems = [];
  for (const [file, text] of templates) {
    for (const c of templateClasses(text)) {
      if (!defined.has(c) && !words.has(c) && !MARKERS.test(c))
        problems.push({ file, name: c });
    }
  }
  return problems;
}
