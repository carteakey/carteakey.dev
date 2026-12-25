import test from "node:test";
import assert from "node:assert/strict";

import { dotTitle } from "../config/dot-title.mjs";

test("dotTitle keeps the real text and hides the dots from assistive tech", () => {
  const html = dotTitle("My life in data");
  assert.match(html, /^<span class="sr-only">My life in data<\/span>/);
  assert.match(html, /<span class="dot-title" aria-hidden="true">/);
  assert.equal(html.match(/<svg /g).length, 4, "one drawing per word");
});

test("dotTitle draws every word inside its own box", () => {
  for (const [, box, paths] of dotTitle("Jy fjord To 2026").matchAll(
    /viewBox="([^"]+)"[^>]*>(.*?)<\/svg>/g,
  )) {
    const [, , width, height] = box.split(" ").map(Number);
    for (const [, x, y] of paths.matchAll(/M(-?\d+) (-?\d+)h0/g)) {
      assert.ok(x >= 0 && x < width, `${x} is outside 0-${width}`);
      assert.ok(y >= 0 && y < height, `${y} is outside 0-${height}`);
    }
  }
});

test("dotTitle falls back to escaped type for characters it cannot draw", () => {
  assert.equal(dotTitle("नमस्ते <b>"), "नमस्ते &lt;b&gt;");
  assert.equal(dotTitle(""), "");
});
