import { test } from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";

import {
  shouldHideContent,
  isVisibleContent,
  dateTimeFromInput,
  archiveDateTime,
  archiveDateSegment,
  stripHtmlToText,
  filterTagList,
  collectTagList,
  sortPosts,
  selectFeaturedPost,
} from "../utils/publishing.mjs";

test("shouldHideContent: hidden hidden in production, shown when showHidden", () => {
  const item = { data: { hidden: true } };
  assert.equal(shouldHideContent(item), true);
  assert.equal(shouldHideContent(item, { showHidden: false }), true);
  assert.equal(shouldHideContent(item, { showHidden: true }), false);
  assert.equal(shouldHideContent({ data: {} }), false);
  assert.equal(shouldHideContent(null), false);
});

test("isVisibleContent: hidden respected, drafts stay visible", () => {
  const hidden = { data: { hidden: true }, date: new Date("2026-01-01") };
  assert.equal(isVisibleContent(hidden), false);
  assert.equal(isVisibleContent(hidden, new Date(), { showHidden: true }), true);

  const draft = { data: { draft: true }, date: new Date("2026-01-01") };
  assert.equal(isVisibleContent(draft), true);
});

test("isVisibleContent: future dates hidden, missing date visible, boundary now", () => {
  const now = new Date("2026-06-15T12:00:00Z");
  const future = { data: {}, date: new Date("2026-06-16T00:00:00Z") };
  const missing = { data: {} };
  const boundary = { data: {}, date: new Date("2026-06-15T12:00:00Z") };
  assert.equal(isVisibleContent(future, now), false);
  assert.equal(isVisibleContent(missing, now), true);
  assert.equal(isVisibleContent(boundary, now), true);
});

test("dateTimeFromInput: DateTime passthrough, UTC-midnight Date stays same day", () => {
  const dt = DateTime.fromISO("2026-06-15T10:00:00");
  assert.equal(dateTimeFromInput(dt), dt);

  const utcMidnight = new Date("2026-06-15T00:00:00Z");
  const parsed = dateTimeFromInput(utcMidnight);
  assert.equal(parsed.isValid, true);
  assert.equal(parsed.toFormat("yyyy-MM-dd"), "2026-06-15");
  assert.equal(parsed.zoneName, "utc");
});

test("dateTimeFromInput: string, number, invalid", () => {
  const fromString = dateTimeFromInput("2026-06-15T10:00:00Z");
  assert.equal(fromString.isValid, true);
  assert.equal(fromString.toFormat("yyyy-MM-dd"), "2026-06-15");

  const fromNumber = dateTimeFromInput(DateTime.fromISO("2026-06-15T10:00:00Z").toMillis());
  assert.equal(fromNumber.isValid, true);
  assert.equal(fromNumber.toFormat("yyyy-MM-dd"), "2026-06-15");

  assert.equal(dateTimeFromInput("not a date at all").isValid, false);
  assert.equal(dateTimeFromInput(undefined).isValid, false);
  assert.equal(dateTimeFromInput(null).isValid, false);
});

test("archiveDateTime / archiveDateSegment", () => {
  assert.equal(archiveDateTime("2026-06-15").toFormat("yyyy-MM-dd"), "2026-06-15");
  const viaDate = archiveDateTime(new Date("2026-06-15T10:00:00Z"));
  assert.equal(viaDate.isValid, true);
  assert.equal(archiveDateSegment("2026-06-15"), "2026-06-15");
  assert.equal(archiveDateSegment(new Date("2026-06-15T10:00:00Z")), "2026-06-15");
});

test("stripHtmlToText drops script/style, decodes entities, collapses whitespace", () => {
  const html = `<p>Hello&nbsp;<b>world</b> &amp; &quot;friends&quot; &#39;yes&#39; &lt;tag&gt;</p><script>alert(1)</script><style>.x{}</style>`;
  const text = stripHtmlToText(html);
  assert.equal(text.includes("alert"), false);
  assert.equal(text.includes(".x"), false);
  assert.equal(text, 'Hello world & "friends" \'yes\' <tag>');
});

test("filterTagList removes reserved tags", () => {
  const tags = ["AI", "all", "nav", "post", "posts", "snippets", "agent-skills", "prompts", "quotations", "now", "Self-Host"];
  assert.deepEqual(filterTagList(tags), ["AI", "Self-Host"]);
  assert.deepEqual(filterTagList(null), []);
});

test("collectTagList excludes snippets and hidden items in production", () => {
  const items = [
    { data: { tags: ["AI", "infra"] } },
    { data: { tags: ["AI", "snippets"] } },
    { data: { hidden: true, tags: ["Secret"] } },
    { data: {} },
  ];
  assert.deepEqual(collectTagList(items), ["AI", "infra"]);
  assert.deepEqual(collectTagList(items, { showHidden: true }), ["AI", "infra", "Secret"]);
});

test("sortPosts: pinned first, then newest", () => {
  const posts = [
    { data: {}, date: new Date("2026-01-01"), id: "old" },
    { data: { pinned: true }, date: new Date("2026-01-02"), id: "pinned-old" },
    { data: {}, date: new Date("2026-03-01"), id: "new" },
    { data: { pinned: true }, date: new Date("2026-02-01"), id: "pinned-new" },
  ];
  const sorted = sortPosts(posts);
  assert.deepEqual(sorted.map((p) => p.id), ["pinned-new", "pinned-old", "new", "old"]);
});

test("selectFeaturedPost: excludes drafts, weight then updated newest", () => {
  const posts = [
    { data: { featured: true, draft: true }, date: new Date("2026-03-01"), id: "draft" },
    { data: { featured: true }, date: new Date("2026-01-01"), id: "bool" },
    { data: { featured: { weight: 2 } }, date: new Date("2026-02-01"), id: "w2" },
    { data: { featured: { weight: 1 } }, date: new Date("2026-01-15"), id: "w1" },
    { data: {}, date: new Date("2026-04-01"), id: "none" },
  ];
  assert.equal(selectFeaturedPost(posts).id, "w1");
  assert.equal(selectFeaturedPost([]), null);
});
