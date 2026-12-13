import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  buildCollectionSearchText,
  registerCollectionEngineFilters,
} from "../config/collection-engine.mjs";

describe("buildCollectionSearchText", () => {
  it("indexes title, summary, author, source, type label, tags, language, and sanitized body excerpt", () => {
    const text = buildCollectionSearchText({
      type: "quotation",
      title: 'Quote & "Test" <Tag>',
      summary: "Summary line",
      language: "bash",
      tags: ["Systems", "Unix"],
      original: {
        data: {
          author: "Edsger Dijkstra",
          source: "EWD Note",
        },
        templateContent:
          "<p>Simplicity is prerequisite for reliability.</p><script>alert(1)</script>",
      },
    });

    assert.match(text, /quote test tag/);
    assert.match(text, /summary line/);
    assert.match(text, /bash/);
    assert.match(text, /edsger dijkstra/);
    assert.match(text, /ewd note/);
    assert.match(text, /quotations/);
    assert.match(text, /systems unix/);
    assert.match(text, /simplicity is prerequisite for reliability/);
    assert.equal(/[&<>"]/.test(text), false);
    assert.equal(text.includes("alert(1)"), false);
  });

  it("caps body excerpt at 400 characters while handling throwing templateContent", () => {
    const longBody = `<p>${"a".repeat(500)} tailmarker</p>`;
    const text = buildCollectionSearchText({
      type: "note",
      title: "Long Note",
      original: { templateContent: longBody },
    });
    assert.equal(text.includes("tailmarker"), false);

    const throwingItem = {
      type: "post",
      title: "Unrendered Post",
      original: {
        get templateContent() {
          throw new Error("not rendered yet");
        },
      },
    };
    assert.equal(
      buildCollectionSearchText(throwingItem),
      "unrendered post posts",
    );
  });
});

describe("registerCollectionEngineFilters", () => {
  function createMockEleventy() {
    const filters = new Map();
    registerCollectionEngineFilters({
      addFilter(name, fn) {
        filters.set(name, fn);
      },
    });
    return filters;
  }

  it("filters feed items by configured types, counts types accurately, and maps type labels", () => {
    const filters = createMockEleventy();
    const collectionItems = filters.get("collectionItems");
    const collectionTypeCount = filters.get("collectionTypeCount");
    const collectionTypeLabel = filters.get("collectionTypeLabel");

    const feed = [
      { type: "post", title: "Post A", date: new Date("2026-02-01") },
      { type: "sheet", title: "Sheet B", date: new Date("2026-03-01") },
      { type: "note", title: "Note C", date: new Date("2026-01-01") },
      { type: "post", title: "Post D", date: new Date("2026-01-15") },
    ];

    const filtered = collectionItems(feed, { types: ["post", "note"] });
    assert.deepEqual(
      filtered.map((item) => item.type),
      ["post", "note", "post"],
    );
    assert.equal(collectionTypeCount(filtered, "post"), 2);
    assert.equal(collectionTypeCount(filtered, "note"), 1);
    assert.equal(collectionTypeCount(filtered, "review"), 0);
    assert.equal(collectionTypeLabel("post"), "Posts");
    assert.equal(collectionTypeLabel("til"), "TIL");
    assert.equal(collectionTypeLabel("custom"), "custom");
  });
});
