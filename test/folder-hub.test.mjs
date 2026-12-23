import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { load } from "js-yaml";

import { resolveFolderHub } from "../config/folder-hub.mjs";
import { parseSpeeds } from "../src/_data/l3msSpeeds.js";
import { firstImage, latestPublished } from "../config/feed-collection.mjs";

const hubs = load(readFileSync("src/_data/folderHubs.yaml", "utf8"));

const slugsIn = (hub) => [
  ...hub.picks.map((row) => row.post),
  hub.guide,
  ...hub.models.map((row) => row.post),
  ...hub.sections.flatMap((section) => section.posts),
  ...hub.older,
];

test("every post a hub names exists in its folder", () => {
  for (const [folder, hub] of Object.entries(hubs)) {
    const files = new Set(
      readdirSync(`src/posts/${folder}`)
        .filter((file) => file.endsWith(".md"))
        .map((file) => file.replace(/^\d{4}-\d{2}-\d{2}-|\.md$/g, "")),
    );
    for (const slug of slugsIn(hub)) assert.ok(files.has(slug), slug);
  }
});

test("a current guide is never also marked older", () => {
  for (const hub of Object.values(hubs)) {
    const current = new Set([
      hub.guide,
      ...[...hub.picks, ...hub.models].map((row) => row.post),
    ]);
    for (const slug of hub.older) assert.ok(!current.has(slug), slug);
  }
});

test("posts no list names fall through to the rest", () => {
  const posts = ["a", "b", "new"].map((fileSlug, i) => ({
    fileSlug,
    date: new Date(2026, 11, i + 1),
  }));
  const hub = { picks: [{ post: "a" }, { post: "hidden" }], older: ["b"] };
  const resolved = resolveFolderHub(hub, { posts });
  assert.equal(resolved.picks.length, 1);
  assert.equal(resolved.latest[0].fileSlug, "new");
  assert.deepEqual(
    resolved.rest.map((post) => post.fileSlug),
    ["new"],
  );
});

test("latestPublished sorts posts by publish date and ignores pins", () => {
  const day = (d) => new Date(`2026-12-${d}T00:00:00Z`);
  const items = [
    {
      type: "post",
      url: "/old/",
      pinned: true,
      date: day(23),
      original: { date: day(10) },
    },
    { type: "note", url: "/note/", date: day(15) },
    { type: "post", url: "/new/", date: day(20), original: { date: day(20) } },
    { type: "quotation", url: "/q/", date: day(21) },
  ];
  const urls = (options) => latestPublished(items, options).map((i) => i.url);
  assert.deepEqual(urls({ exclude: ["quotation"] }), [
    "/new/",
    "/note/",
    "/old/",
  ]);
  assert.deepEqual(urls({ types: ["post"], skip: ["/new/"] }), ["/old/"]);
});

test("firstImage returns only the first picture, without its alt text", () => {
  const html =
    '<p>x</p><picture><img src="a.png" alt="Long text"></picture><img src="b.png">';
  assert.equal(firstImage(html), '<picture><img src="a.png" alt=""></picture>');
  assert.equal(firstImage("<p>none</p>"), "");
  assert.equal(firstImage(undefined), "");
});

test("L3MS speeds are read by profile id and rounded", () => {
  const js =
    '// Generated\nwindow.L3MS_DASHBOARD = {"models": [{"id": "a", "tps": 76.7}]};\n';
  assert.deepEqual(parseSpeeds(js), { a: 77 });
});
