// Unit tests for the publishing rules in utils/publishing.mjs.
// Run with `pnpm test`. No build, no network, no secrets.
//
// Semantics under test come from docs/POST_FRONTMATTER.md: `hidden: true` is
// dropped in production and shown in dev, `draft: true` publishes but never
// headlines, and a future-dated item is not visible.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";

import {
  archiveDateSegment,
  archiveDateTime,
  collectTagList,
  dateTimeFromInput,
  filterTagList,
  isFeaturedContent,
  isVisibleContent,
  RESERVED_TAGS,
  shouldHideContent,
  sortFeaturedPosts,
  sortPosts,
  stripHtmlToText,
} from "../utils/publishing.mjs";

// A fixed clock keeps the future/past boundary tests deterministic.
const NOW = new Date("2026-12-07T12:00:00.000Z");
const PRODUCTION = { showHidden: false };
const DEV = { showHidden: true };

// Minimal stand-in for an Eleventy collection item.
const item = (data = {}, date) => ({ data, date });

describe("shouldHideContent", () => {
  it("hides hidden items in production", () => {
    assert.equal(shouldHideContent(item({ hidden: true }), PRODUCTION), true);
  });

  it("shows hidden items when showHidden is set", () => {
    assert.equal(shouldHideContent(item({ hidden: true }), DEV), false);
  });

  it("defaults to production behaviour when no options are given", () => {
    assert.equal(shouldHideContent(item({ hidden: true })), true);
  });

  it("never hides ordinary content", () => {
    for (const options of [PRODUCTION, DEV]) {
      assert.equal(shouldHideContent(item(), options), false);
      assert.equal(shouldHideContent(item({ hidden: false }), options), false);
      assert.equal(shouldHideContent(item({ hidden: "true" }), options), false);
    }
  });

  it("tolerates items without data", () => {
    for (const options of [PRODUCTION, DEV]) {
      assert.equal(shouldHideContent(undefined, options), false);
      assert.equal(shouldHideContent({}, options), false);
    }
  });
});

describe("isVisibleContent", () => {
  it("keeps drafts visible: drafts publish", () => {
    assert.equal(isVisibleContent(item({ draft: true }, NOW), NOW, DEV), true);
    assert.equal(
      isVisibleContent(item({ draft: true }, NOW), NOW, PRODUCTION),
      true,
    );
  });

  it("hides hidden items in production and shows them in dev", () => {
    const hidden = item({ hidden: true }, NOW);
    assert.equal(isVisibleContent(hidden, NOW, PRODUCTION), false);
    assert.equal(isVisibleContent(hidden, NOW, DEV), true);
  });

  it("rejects future-dated items", () => {
    const future = item({}, new Date(NOW.getTime() + 60_000));
    assert.equal(isVisibleContent(future, NOW, PRODUCTION), false);
    assert.equal(isVisibleContent(future, NOW, DEV), false);
  });

  it("shows items without a date", () => {
    assert.equal(isVisibleContent(item({}), NOW, PRODUCTION), true);
    assert.equal(isVisibleContent(item({}, undefined), NOW, PRODUCTION), true);
  });

  it("treats date === now as visible, and one millisecond later as not", () => {
    assert.equal(isVisibleContent(item({}, NOW), NOW, PRODUCTION), true);
    assert.equal(
      isVisibleContent(item({}, new Date(NOW.getTime() + 1)), NOW, PRODUCTION),
      false,
    );
  });

  it("defaults the clock to the current time", () => {
    assert.equal(isVisibleContent(item({}, new Date(0))), true);
    assert.equal(isVisibleContent(item({}, new Date(8640000000000000))), false);
  });
});

describe("featured slot", () => {
  it("excludes drafts even when featured", () => {
    assert.equal(
      isFeaturedContent(item({ featured: true, draft: true }, NOW), NOW),
      false,
    );
    assert.equal(
      sortFeaturedPosts(
        [
          item({ featured: true, draft: true }, NOW),
          item({ featured: true }, NOW),
        ],
        NOW,
      ).length,
      1,
    );
  });

  it("requires featured and a visible item", () => {
    assert.equal(isFeaturedContent(item({}, NOW), NOW), false);
    assert.equal(
      isFeaturedContent(
        item({ featured: true, hidden: true }, NOW),
        NOW,
        PRODUCTION,
      ),
      false,
    );
    assert.equal(
      isFeaturedContent(item({ featured: true, hidden: true }, NOW), NOW, DEV),
      true,
    );
    assert.equal(
      isFeaturedContent(
        item({ featured: true }, new Date(8640000000000000)),
        NOW,
      ),
      false,
      "a future-dated post cannot headline",
    );
  });

  it("orders by explicit weight first, then newest updated or date", () => {
    const plain = item(
      { featured: true, label: "plain" },
      new Date("2026-12-05T00:00:00Z"),
    );
    const heavy = item(
      { featured: { weight: 5 }, label: "heavy" },
      new Date("2026-12-04T00:00:00Z"),
    );
    const light = item(
      { featured: { weight: 1 }, label: "light" },
      new Date("2026-12-01T00:00:00Z"),
    );
    assert.deepEqual(
      sortFeaturedPosts([plain, heavy, light], NOW).map(
        (post) => post.data.label,
      ),
      ["light", "heavy", "plain"],
    );
  });

  it("picks the winner the homepage uses", () => {
    const posts = [
      item(
        { featured: { weight: 2 }, label: "second" },
        new Date("2026-12-06T00:00:00Z"),
      ),
      item(
        { featured: { weight: 1 }, label: "winner" },
        new Date("2026-12-01T00:00:00Z"),
      ),
      item(
        { featured: true, label: "newest plain", updated: "2026-12-07" },
        new Date("2026-11-01T00:00:00Z"),
      ),
    ];
    assert.equal(sortFeaturedPosts(posts, NOW)[0].data.label, "winner");
  });

  it("breaks weight ties on updated, falling back to date", () => {
    const older = item({ featured: true, label: "older" }, new Date(0));
    const newer = item(
      { featured: true, label: "newer", updated: "2026-12-07" },
      new Date(0),
    );
    assert.equal(sortFeaturedPosts([older, newer], NOW)[0].data.label, "newer");
  });

  it("returns an empty list when nothing is featured", () => {
    assert.deepEqual(sortFeaturedPosts([], NOW), []);
    assert.deepEqual(sortFeaturedPosts(undefined, NOW), []);
    assert.deepEqual(sortFeaturedPosts([item({}, NOW)], NOW), []);
  });
});

describe("dateTimeFromInput", () => {
  it("passes a Luxon DateTime through untouched", () => {
    const dt = DateTime.fromISO("2026-12-07T08:30", {
      zone: "America/New_York",
    });
    assert.equal(dateTimeFromInput(dt), dt);
    assert.equal(dateTimeFromInput(dt, { zone: "utc" }), dt);
  });

  it("keeps a UTC-midnight JS Date on the same calendar day", () => {
    // Front matter `date: 2026-12-07` arrives as UTC midnight. Read in a
    // negative-offset zone it would otherwise print as the previous day.
    const utcMidnight = new Date("2026-12-07T00:00:00.000Z");
    const dt = dateTimeFromInput(utcMidnight);
    assert.equal(dt.isValid, true);
    assert.equal(dt.toFormat("yyyy-LL-dd"), "2026-12-07");
    assert.equal(dt.toFormat("HH:mm"), "00:00");
    assert.equal(dt.zoneName, "UTC");
  });

  it("honours an explicit zone over the UTC-midnight shortcut", () => {
    const utcMidnight = new Date("2026-12-07T00:00:00.000Z");
    const dt = dateTimeFromInput(utcMidnight, { zone: "utc" });
    assert.equal(dt.toFormat("yyyy-LL-dd HH:mm"), "2026-12-07 00:00");
  });

  it("keeps a timed JS Date at the same instant", () => {
    const timed = new Date("2026-12-07T21:30:00.000Z");
    const dt = dateTimeFromInput(timed);
    assert.equal(dt.isValid, true);
    assert.equal(dt.toMillis(), timed.getTime());
    assert.equal(
      dateTimeFromInput(timed, { zone: "utc" }).toFormat("yyyy-LL-dd HH:mm"),
      "2026-12-07 21:30",
    );
  });

  it("parses ISO strings", () => {
    assert.equal(
      dateTimeFromInput("2026-12-07").toFormat("yyyy-LL-dd"),
      "2026-12-07",
    );
    // Luxon applies a trailing Z to the instant but keeps the local zone unless
    // one is asked for, so check the instant rather than the wall clock.
    assert.equal(
      dateTimeFromInput("2026-12-07T21:30:00Z").toMillis(),
      Date.UTC(2026, 11, 7, 21, 30),
    );
    assert.equal(
      dateTimeFromInput("2026-12-07T21:30:00Z", { zone: "utc" }).toFormat(
        "yyyy-LL-dd HH:mm",
      ),
      "2026-12-07 21:30",
    );
    assert.equal(dateTimeFromInput("not a date").isValid, false);
  });

  it("falls back to Date parsing for non-ISO strings", () => {
    const dt = dateTimeFromInput("Dec 7 2026", { zone: "utc" });
    assert.equal(dt.isValid, true);
    assert.equal(dateTimeFromInput("Dec 7 2026").year, 2026);
  });

  it("treats numbers as epoch milliseconds", () => {
    const millis = Date.UTC(2026, 11, 7, 12, 0, 0);
    assert.equal(
      dateTimeFromInput(millis, { zone: "utc" }).toFormat("yyyy-LL-dd HH:mm"),
      "2026-12-07 12:00",
    );
    assert.equal(dateTimeFromInput(millis).toMillis(), millis);
    assert.equal(dateTimeFromInput(NaN).isValid, false);
  });

  it("returns an invalid DateTime for anything else", () => {
    for (const bad of [null, undefined, {}, [], true]) {
      const dt = dateTimeFromInput(bad);
      assert.equal(dt.isValid, false, `${String(bad)} should be invalid`);
      assert.equal(dt.invalidReason, "invalid input");
    }
  });
});

describe("archiveDateTime / archiveDateSegment", () => {
  it("parses ISO strings", () => {
    assert.equal(
      archiveDateTime("2026-12-07").toFormat("MMM d, yyyy"),
      "Dec 7, 2026",
    );
    assert.equal(archiveDateSegment("2026-12-07"), "2026-12-07");
  });

  it("formats JS Dates as a local calendar day", () => {
    const date = new Date("2026-12-07T12:00:00.000Z");
    assert.equal(archiveDateTime(date).toFormat("MMM d, yyyy"), "Dec 7, 2026");
    assert.equal(archiveDateSegment(date), "2026-12-07");
  });

  it("accepts anything with a usable toString", () => {
    const dateLike = { toString: () => "2026-12-07" };
    assert.equal(
      archiveDateTime(dateLike).toFormat("MMM d, yyyy"),
      "Dec 7, 2026",
    );
    assert.equal(archiveDateSegment(dateLike), "2026-12-07");
  });

  it("keeps a non-ISO segment string verbatim", () => {
    assert.equal(archiveDateSegment("2026-12-07-draft"), "2026-12-07-draft");
  });
});

describe("stripHtmlToText", () => {
  it("drops script and style content entirely", () => {
    assert.equal(
      stripHtmlToText("<p>Hi</p><script>var x = 1; alert(x)</script>"),
      "Hi",
    );
    assert.equal(
      stripHtmlToText("<style>.a { color: red }</style><p>Hi</p>"),
      "Hi",
    );
  });

  it("turns tags into spaces so words do not fuse", () => {
    assert.equal(stripHtmlToText("<p>a</p>\n<p>b</p>"), "a b");
    assert.equal(stripHtmlToText("<em>fast</em>snake"), "fast snake");
  });

  it("decodes the entities the feed relies on", () => {
    assert.equal(stripHtmlToText("fish &amp; chips"), "fish & chips");
    assert.equal(stripHtmlToText("a&nbsp;b"), "a b");
    assert.equal(stripHtmlToText("&quot;quoted&quot;"), '"quoted"');
    assert.equal(stripHtmlToText("it&#39;s"), "it's");
    assert.equal(stripHtmlToText("&lt;tag&gt;"), "<tag>");
  });

  it("collapses runs of whitespace and trims", () => {
    assert.equal(stripHtmlToText("   a \n\n\t  b   "), "a b");
    assert.equal(stripHtmlToText(""), "");
    assert.equal(stripHtmlToText(), "");
    assert.equal(stripHtmlToText("<p></p>"), "");
  });

  it("stringifies non-string input", () => {
    assert.equal(stripHtmlToText(123), "123");
  });
});

describe("filterTagList", () => {
  it("removes every reserved tag", () => {
    const tags = [...RESERVED_TAGS, "AI", "Self-Host"];
    assert.deepEqual(filterTagList(tags), ["AI", "Self-Host"]);
  });

  it("leaves ordinary tags alone, duplicates included", () => {
    assert.deepEqual(filterTagList(["AI", "AI", "Web"]), ["AI", "AI", "Web"]);
  });

  it("tolerates missing input", () => {
    assert.deepEqual(filterTagList(), []);
    assert.deepEqual(filterTagList(null), []);
  });
});

describe("collectTagList", () => {
  const items = [
    item({ tags: ["AI", "post"] }),
    item({ tags: ["AI"] }),
    item({ tags: ["snippets", "Tools"] }),
    item({ hidden: true, tags: ["Secret"] }),
    item({}),
  ];

  it("excludes snippet items and hidden items in production", () => {
    assert.deepEqual(
      collectTagList(items, PRODUCTION),
      ["AI"],
      "Tools comes only from a snippet and Secret only from a hidden post",
    );
  });

  it("includes hidden tags when showHidden is set", () => {
    assert.deepEqual(collectTagList(items, DEV), ["AI", "Secret"]);
  });

  it("defaults to production behaviour", () => {
    assert.deepEqual(collectTagList(items), ["AI"]);
  });

  it("tolerates empty and malformed input", () => {
    assert.deepEqual(collectTagList([]), []);
    assert.deepEqual(collectTagList(undefined), []);
    assert.deepEqual(collectTagList([undefined, {}]), []);
  });

  it("keeps first-seen order across items", () => {
    assert.deepEqual(
      collectTagList([item({ tags: ["Web"] }), item({ tags: ["AI", "Web"] })]),
      ["Web", "AI"],
    );
  });
});

describe("sortPosts", () => {
  const pinned = item({ pinned: true, slug: "pinned" }, new Date("2026-01-01"));
  const newest = item({ slug: "newest" }, new Date("2026-12-07"));
  const older = item({ slug: "older" }, new Date("2026-11-01"));
  const input = [older, newest, pinned];
  const snapshot = [...input];

  it("puts pinned posts first, then newest first", () => {
    assert.deepEqual(
      sortPosts(input).map((post) => post.data.slug),
      ["pinned", "newest", "older"],
    );
  });

  it("orders several pinned posts newest first", () => {
    const newestPinned = item(
      { pinned: true, slug: "newest-pinned" },
      new Date("2026-12-01"),
    );
    assert.deepEqual(
      sortPosts([newest, newestPinned, pinned]).map((post) => post.data.slug),
      ["newest-pinned", "pinned", "newest"],
    );
  });

  it("does not mutate its input", () => {
    sortPosts(input);
    assert.deepEqual(input, snapshot);
  });

  it("tolerates empty and malformed input", () => {
    assert.deepEqual(sortPosts([]), []);
    assert.deepEqual(sortPosts(undefined), []);
  });
});
