import test from "node:test";
import assert from "node:assert/strict";
import modelCards from "../src/_data/modelCards.js";
import { modelPrint } from "../utils/wrap-cards.mjs";

test("Only the newest edition of each model is featured", () => {
  const seen = new Set();
  const cards = modelCards();
  assert.equal(new Set(cards.map((card) => card.path)).size, cards.length);
  for (const card of cards) {
    assert.equal(card.archive, seen.has(card.id));
    seen.add(card.id);
    assert.match(card.settings, /\/blob\/[a-f0-9]{40}\//);
    assert.match(card.benchmark, /\/blob\/[a-f0-9]{40}\//);
  }
  assert.ok(seen.size >= 6);
});

test("Model prints share a metric order and embed their artwork", () => {
  for (const card of modelCards()) {
    const svg = modelPrint(card);
    assert.ok(
      svg.includes("@font-face") &&
        svg.includes("<title>", svg.indexOf("</style>")),
    );
    assert.ok(!svg.includes("undefined") && !svg.includes('href="http'));
    let pos = -1;
    for (const label of [
      "DECODE",
      "CONTEXT",
      card.screenshot ? "SCREENSHOT" : "PREFILL",
      "VRAM",
      card.highlight?.[0] ?? "RAM",
      "SERVING PROFILE",
    ]) {
      const next = svg.indexOf(">" + label, pos + 1);
      assert.ok(next > pos, card.path + " " + label);
      pos = next;
    }
  }
});

import { qualifiedEdition } from "../utils/qualified-edition.mjs";

test("require an explicit pass for this measurement and a newer faster edition", () => {
  const date = "2027-01-01";
  const previous = { edition: "2026-12-29", tps: 78.66 };
  const gate = {
    date,
    passed: true,
    profileSignature: "sig",
    tps: 79,
    report: "logs/results/run/README.md",
  };
  const check = (changes = {}, read = () => "report") =>
    qualifiedEdition(
      { profileSignature: "sig", tps: 79, cardQualification: gate, ...changes },
      previous,
      date,
      read,
    );
  assert.equal(check(), true);
  for (const changes of [
    { cardQualification: null },
    { profileSignature: "other" },
    { tps: 80 },
    { tps: 78, cardQualification: { ...gate, tps: 78 } },
    { cardQualification: { ...gate, passed: false } },
    { cardQualification: { ...gate, date: previous.edition } },
  ])
    assert.equal(check(changes), false);
  assert.throws(() => check({}, () => ""), /Missing qualification/);
});
