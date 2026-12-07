// Unit tests for the publishing helpers in utils/publishing.mjs.
// Run with: pnpm test  (node --test test/)
import test from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";

import {
  archiveDateSegment,
  archiveDateTime,
  collectTagList,
  dateTimeFromInput,
  filterTagList,
  isVisibleContent,
  shouldHideContent,
  sortPosts,
  stripHtmlToText,
} from "../utils/publishing.mjs";

const NOW = new Date("2026-06-01T12:00:00Z");
const PROD = {}; // production build: hidden content stays hidden
const DEV = { showHidden: true }; // SHOW_HIDDEN=true or a dev build

const item = (data, extra = {}) => ({ data, ...extra });

test("shouldHideContent: hidden items hide in production, show with showHidden", () => {
  const hidden = item({ hidden: true });
  assert.equal(shouldHideContent(hidden, PROD), true);
  assert.equal(shouldHideContent(hidden, DEV), false);

  const normal = item({});
  assert.equal(shouldHideContent(normal, PROD), false);
  assert.equal(shouldHideContent(normal, DEV), false);

  // Only `hidden: true` counts; a truthy non-true value does not hide.
  assert.equal(shouldHideContent(item({ hidden: "yes" }), PROD), false);
  // Missing items never throw.
  assert.equal(shouldHideContent(undefined, PROD), false);
});

test("isVisibleContent: hidden follows the option; drafts stay visible", () => {
  const hidden = item({ hidden: true });
  assert.equal(isVisibleContent(hidden, NOW, PROD), false);
  assert.equal(isVisibleContent(hidden, NOW, DEV), true);

  // draft: true publishes (docs/POST_FRONTMATTER.md): visible in every mode.
  const draft = item({ draft: true });
  assert.equal(isVisibleContent(draft, NOW, PROD), true);
  assert.equal(isVisibleContent(draft, NOW, DEV), true);
});

test("isVisibleContent: future-dated items are not visible yet", () => {
  const future = item({}, { date: new Date("2026-07-01T00:00:00Z") });
  assert.equal(isVisibleContent(future, NOW, PROD), false);

  const past = item({}, { date: new Date("2026-05-01T00:00:00Z") });
  assert.equal(isVisibleContent(past, NOW, PROD), true);

  // Items without a date are visible.
  assert.equal(isVisibleContent(item({}), NOW, PROD), true);

  // Boundary: date == now is visible (the rule hides only date > now).
  const atNow = item({}, { date: NOW });
  assert.equal(isVisibleContent(atNow, NOW, PROD), true);
});

test("dateTimeFromInput: Luxon DateTime passes through unchanged", () => {
  const dt = DateTime.fromISO("2026-06-01T00:00:00.000Z");
  assert.equal(dateTimeFromInput(dt), dt);
});

test("dateTimeFromInput: UTC-midnight JS Date stays on the same calendar day", () => {
  // A frontmatter `date: 2026-06-01` arrives as UTC midnight. Converted in
  // the local zone it could slip to May 31 in negative offsets; the helper
  // must keep the calendar day.
  const date = new Date("2026-06-01T00:00:00.000Z");
  const dt = dateTimeFromInput(date);
  assert.equal(dt.isValid, true);
  assert.equal(dt.year, 2026);
  assert.equal(dt.month, 6);
  assert.equal(dt.day, 1);

  // A JS Date with a time-of-day is not date-only: it converts normally.
  const timed = new Date("2026-06-01T13:30:00.000Z");
  assert.equal(dateTimeFromInput(timed).isValid, true);
});

test("dateTimeFromInput: strings, numbers, and invalid input", () => {
  const iso = dateTimeFromInput("2026-06-01");
  assert.equal(iso.isValid, true);
  assert.equal(iso.year, 2026);
  assert.equal(iso.month, 6);
  assert.equal(iso.day, 1);

  // Non-ISO strings fall back to the JS Date parser.
  const readable = dateTimeFromInput("Dec 7, 2026");
  assert.equal(readable.isValid, true);
  assert.equal(readable.month, 12);

  // Numbers are milliseconds since the epoch. Without a zone the local
  // zone applies (UTC midnight can land on the previous local day), so pin
  // the zone to check the exact instant.
  const millis = dateTimeFromInput(Date.UTC(2026, 5, 1), { zone: "utc" });
  assert.equal(millis.isValid, true);
  assert.equal(millis.day, 1);

  const invalid = dateTimeFromInput(null);
  assert.equal(invalid.isValid, false);
  assert.equal(dateTimeFromInput({}).isValid, false);
});

test("archiveDateTime and archiveDateSegment", () => {
  assert.equal(
    archiveDateTime("2026-06-01").toFormat("yyyy-MM-dd"),
    "2026-06-01",
  );
  assert.equal(archiveDateTime(new Date("2026-06-01T00:00:00Z")).isValid, true);
  assert.equal(archiveDateSegment("2026-06-01"), "2026-06-01");
  assert.match(
    archiveDateSegment(new Date("2026-06-01T00:00:00Z")),
    /^\d{4}-\d{2}-\d{2}$/,
  );
});

test("stripHtmlToText: drops script/style, decodes entities, collapses whitespace", () => {
  const html = [
    "<p>A&nbsp;B &amp; C &quot;D&quot; &#39;E&#39; &lt;F&gt; &gt;G&lt;/H&gt;</p>",
    "<script>var evil = 1;</script>",
    "<style>.x { color: red }</style>",
    "<p>  lots   of \n\t whitespace </p>",
  ].join("\n");
  const text = stripHtmlToText(html);
  assert.equal(text, "A B & C \"D\" 'E' <F> >G</H> lots of whitespace");
  assert.equal(text.includes("evil"), false);
  assert.equal(text.includes("color"), false);

  // Empty and non-string input do not throw.
  assert.equal(stripHtmlToText(), "");
  assert.equal(stripHtmlToText(42), "42");
});

test("filterTagList: removes the reserved tags", () => {
  const tags = [
    "ai",
    "all",
    "nav",
    "post",
    "posts",
    "snippets",
    "self-host",
    "now",
  ];
  assert.deepEqual(filterTagList(tags), ["ai", "self-host"]);
  assert.deepEqual(filterTagList(null), []);
  assert.deepEqual(filterTagList(undefined), []);
});

test("collectTagList: excludes snippets and hidden items in production", () => {
  const items = [
    item({ tags: ["ai", "self-host"] }),
    item({ tags: ["snippets"] }, {}),
    item({ tags: ["snippets", "ai"] }),
    item({ tags: ["ai"], hidden: true }),
    item({ tags: ["all", "ai"] }),
    item({ tags: [] }),
    item({}), // no tags key
  ];

  const prodTags = collectTagList(items, PROD);
  assert.deepEqual(prodTags, ["ai", "self-host"]);

  // With showHidden, the hidden item's tag still counts (already present via
  // item 1, so use a unique tag to prove the difference).
  const itemsWithUniqueHidden = [
    ...items,
    item({ tags: ["secret"], hidden: true }),
  ];
  assert.equal(
    collectTagList(itemsWithUniqueHidden, PROD).includes("secret"),
    false,
  );
  assert.equal(
    collectTagList(itemsWithUniqueHidden, DEV).includes("secret"),
    true,
  );

  // Reserved tags never leak out.
  assert.equal(
    collectTagList([item({ tags: ["all", "posts"] })], PROD).length,
    0,
  );
});

test("sortPosts: pinned first, then newest first", () => {
  const posts = [
    { data: {}, date: new Date("2026-01-01") },
    { data: { pinned: true }, date: new Date("2026-02-01") },
    { data: {}, date: new Date("2026-03-01") },
    { data: { pinned: true }, date: new Date("2026-04-01") },
    { data: {}, date: new Date("2025-12-01") },
  ];
  const sorted = sortPosts(posts);
  // Pinned first (newest first: Apr, Feb), then unpinned newest first
  // (Mar, Jan, Dec 2025).
  assert.deepEqual(
    sorted.map((p) => p.date.toISOString().slice(0, 10)),
    ["2026-04-01", "2026-02-01", "2026-03-01", "2026-01-01", "2025-12-01"],
  );
});

test("sortPosts does not mutate the input array", () => {
  const posts = [
    { data: {}, date: new Date("2026-01-01") },
    { data: { pinned: true }, date: new Date("2026-02-01") },
  ];
  const original = [...posts];
  sortPosts(posts);
  assert.deepEqual(posts, original);
});
