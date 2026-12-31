import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import MarkdownIt from "markdown-it";
import { load } from "js-yaml";

import { registerShortcodes } from "../config/shortcodes.mjs";
import { CARD_TYPES, TONES, wrapCard } from "../utils/wrap-cards.mjs";

const DIR = "src/_data/wraps";
const years = readdirSync(DIR).map((file) =>
  load(readFileSync(`${DIR}/${file}`, "utf8")),
);
const dotCount = (svg) => (svg.match(/h0/g) || []).length;
const card = (extra) => ({
  year: 2030,
  cards: [
    {
      id: "a",
      tone: "paper",
      kicker: "K",
      title: ["T"],
      source: "S",
      alt: "A",
      ...extra,
    },
  ],
});

function shortcodes() {
  const found = new Map();
  const add = (name, fn) => found.set(name, fn);
  registerShortcodes(
    {
      addShortcode: add,
      addPairedShortcode: add,
      addNunjucksGlobal() {},
    },
    { markdownLibrary: new MarkdownIt({ html: true }) },
  );
  return found;
}

test("every card in every year's data file draws", () => {
  assert.ok(years.length > 0);
  for (const year of years) {
    const ids = year.cards.map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length, "card ids are unique");
    for (const c of year.cards) {
      assert.ok(CARD_TYPES.includes(c.type), `${c.id} has a known type`);
      assert.ok(c.tone in TONES, `${c.id} has a known tone`);
      const svg = wrapCard(year, c.id);
      assert.match(svg, /role="img" aria-label="[^"]+"/);
      assert.doesNotMatch(svg, /NaN|undefined|\n/, c.id);
    }
  }
});

test("dots match the numbers", () => {
  const columns = card({
    type: "columns",
    per: 10,
    data: [
      ["J", 30],
      ["F", 74],
    ],
  });
  assert.equal(dotCount(wrapCard(columns, "a")), 3 + 7);

  const tokens = card({
    type: "tokens",
    data: [
      ["Jan", "x", 21],
      ["Feb", "y", 40],
    ],
  });
  assert.equal(dotCount(wrapCard(tokens, "a")), 61);

  assert.equal(
    dotCount(wrapCard(card({ type: "screen", count: 171 }), "a")),
    171,
  );
});

test("a favorite is a filled dot and an undecided one is a ring", () => {
  const list = (picked) =>
    wrapCard(
      card({ type: "list", scene: "coffee", data: [["Name", "note", picked]] }),
      "a",
    );
  assert.equal((list(1).match(/<circle/g) || []).length, 0);
  assert.equal((list(0).match(/<circle/g) || []).length, 1);
  assert.equal(dotCount(list(1)), dotCount(list(0)) + 1);
});

test("a map draws a dot per place and an arrow for one past the edge", () => {
  const map = (data) =>
    wrapCard(card({ type: "map", map: "southern-ontario", data }), "a");
  const water = dotCount(map([]));
  // Each place is a dot on a paper-colored halo.
  assert.equal(dotCount(map([["Park", 43.65, -79.4, 0]])), water + 2);
  assert.doesNotMatch(map([["Park", 43.65, -79.4, 0]]), />Park</);
  assert.match(map([["Falls", 43.08, -79.08, 1]]), />Falls</);
  const arrow = /stroke-width="6"/;
  assert.doesNotMatch(map([["Falls", 43.08, -79.08, 1]]), arrow);
  const far = map([["Montreal", 45.5, -73.57, 1]]);
  assert.match(far, />Montreal</);
  assert.match(far, arrow);
  assert.throws(
    () => wrapCard(card({ type: "map", map: "atlantis", data: [] }), "a"),
    /Unknown wrap card map/,
  );
});

test("text is escaped", () => {
  const svg = wrapCard(
    card({ type: "screen", count: 1, title: ["<b>&"], alt: 'say "hi"' }),
    "a",
  );
  assert.match(svg, /&lt;b&gt;&amp;/);
  assert.match(svg, /aria-label="say &quot;hi&quot;"/);
});

test("mistakes in the data fail the build", () => {
  assert.throws(() => wrapCard(years[0], "nope"), /Unknown wrap card "nope"/);
  assert.throws(() => wrapCard(card({ type: "pie" }), "a"), /unknown type/);
  assert.throws(
    () => wrapCard(card({ type: "screen", count: 1, tone: "teal" }), "a"),
    /unknown tone/,
  );
  assert.throws(
    () => wrapCard(card({ type: "screen", count: 1, alt: "" }), "a"),
    /needs alt text/,
  );
  assert.throws(
    () => wrapCard(card({ type: "list", scene: "disco", data: [] }), "a"),
    /Unknown wrap card scene/,
  );
  assert.throws(() => shortcodes().get("wrap_card")("../x", "a"), /Bad wrap/);
});

test("wrap puts an opening heading before the card and the text after it", () => {
  const { year, cards } = years[0];
  const html = shortcodes().get("wrap")(
    "\n## Title\n\nOne.\n\nTwo.\n",
    year,
    cards[1].id,
  );
  const order = ["<h2>Title</h2>", "<figure", "<p>One.</p>", "<p>Two.</p>"].map(
    (part) => html.indexOf(part),
  );
  assert.ok(order.every((at) => at >= 0));
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  // A blank line inside would end the HTML block and re-open Markdown parsing.
  assert.doesNotMatch(html.trim(), /\n\s*\n/);
});
