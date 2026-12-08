import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import {
  archiveDateSegment,
  archiveDateTime,
  collectTagList,
  dateTimeFromInput,
  filterTagList,
  isVisibleContent,
  selectFeaturedPost,
  shouldHideContent,
  sortPosts,
  stripHtmlToText,
} from "../utils/publishing.mjs";

describe("shouldHideContent", () => {
  it("hides items with hidden: true in production (default / showHidden: false)", () => {
    const hiddenItem = { data: { hidden: true } };
    assert.equal(shouldHideContent(hiddenItem), true);
    assert.equal(shouldHideContent(hiddenItem, { showHidden: false }), true);
  });

  it("shows hidden items when showHidden is true", () => {
    const hiddenItem = { data: { hidden: true } };
    assert.equal(shouldHideContent(hiddenItem, { showHidden: true }), false);
  });

  it("does not hide non-hidden or draft items", () => {
    assert.equal(shouldHideContent({ data: {} }), false);
    assert.equal(shouldHideContent({ data: { hidden: false } }), false);
    assert.equal(shouldHideContent({ data: { draft: true } }), false);
    assert.equal(shouldHideContent(null), false);
  });
});

describe("isVisibleContent", () => {
  const now = new Date("2026-12-07T12:00:00.000Z");

  it("respects hidden: true based on showHidden", () => {
    const hiddenPost = {
      date: new Date("2026-12-01T00:00:00.000Z"),
      data: { hidden: true },
    };
    assert.equal(
      isVisibleContent(hiddenPost, { now, showHidden: false }),
      false,
    );
    assert.equal(isVisibleContent(hiddenPost, { now, showHidden: true }), true);
  });

  it("keeps draft: true items visible in production", () => {
    const draftPost = {
      date: new Date("2026-12-01T00:00:00.000Z"),
      data: { draft: true },
    };
    assert.equal(isVisibleContent(draftPost, { now, showHidden: false }), true);
  });

  it("hides future-dated items and allows items with no date or date == now", () => {
    const futureItem = {
      date: new Date("2026-12-07T12:00:00.001Z"),
      data: {},
    };
    const exactNowItem = {
      date: new Date("2026-12-07T12:00:00.000Z"),
      data: {},
    };
    const datelessItem = { data: {} };

    assert.equal(isVisibleContent(futureItem, { now }), false);
    assert.equal(
      isVisibleContent(futureItem, { now, showHidden: true }),
      false,
    );
    assert.equal(isVisibleContent(exactNowItem, { now }), true);
    assert.equal(isVisibleContent(datelessItem, { now }), true);
  });
});

describe("dateTimeFromInput", () => {
  it("returns Luxon DateTime inputs unchanged", () => {
    const dt = DateTime.fromISO("2026-12-07T08:30:00Z");
    assert.equal(dateTimeFromInput(dt), dt);
  });

  it("keeps UTC-midnight JS Dates on the same UTC calendar day", () => {
    const utcMidnight = new Date("2026-12-07T00:00:00.000Z");
    const dt = dateTimeFromInput(utcMidnight);
    assert.equal(dt.isValid, true);
    assert.equal(dt.zoneName, "UTC");
    assert.equal(dt.toFormat("yyyy-LL-dd"), "2026-12-07");

    const explicitZone = dateTimeFromInput(utcMidnight, {
      zone: "America/New_York",
    });
    assert.equal(explicitZone.zoneName, "America/New_York");
    assert.equal(explicitZone.toFormat("yyyy-LL-dd"), "2026-12-06");
  });

  it("parses non-midnight JS Dates, ISO strings, fallback date strings, and epoch millis", () => {
    const nonMidnight = new Date("2026-12-07T15:45:00.000Z");
    const fromNonMidnight = dateTimeFromInput(nonMidnight, { zone: "utc" });
    assert.equal(fromNonMidnight.toISO(), "2026-12-07T15:45:00.000Z");

    const fromIso = dateTimeFromInput("2026-12-07", { zone: "utc" });
    assert.equal(fromIso.isValid, true);
    assert.equal(fromIso.toFormat("yyyy-LL-dd"), "2026-12-07");

    const fromRfc2822 = dateTimeFromInput("Mon, 07 Dec 2026 09:00:00 GMT", {
      zone: "utc",
    });
    assert.equal(fromRfc2822.isValid, true);
    assert.equal(fromRfc2822.year, 2026);
    assert.equal(fromRfc2822.month, 12);
    assert.equal(fromRfc2822.day, 7);
    assert.equal(fromRfc2822.hour, 9);

    const ms = Date.UTC(2026, 11, 7, 9, 0, 0);
    const fromNumber = dateTimeFromInput(ms, { zone: "utc" });
    assert.equal(fromNumber.isValid, true);
    assert.equal(fromNumber.toMillis(), ms);
  });

  it("returns invalid DateTime for invalid inputs", () => {
    assert.equal(dateTimeFromInput("not-a-date").isValid, false);
    assert.equal(dateTimeFromInput(null).isValid, false);
    assert.equal(dateTimeFromInput(undefined).isValid, false);
    assert.equal(dateTimeFromInput({}).isValid, false);
  });
});

describe("archiveDateTime and archiveDateSegment", () => {
  it("handles ISO strings, JS Dates, and stringifiable values", () => {
    assert.equal(
      archiveDateTime("2026-12-07").toFormat("yyyy-MM-dd"),
      "2026-12-07",
    );
    assert.equal(archiveDateSegment("2026-12-07"), "2026-12-07");

    const localDate = new Date(2026, 11, 7);
    assert.equal(
      archiveDateTime(localDate).toFormat("yyyy-MM-dd"),
      "2026-12-07",
    );
    assert.equal(archiveDateSegment(localDate), "2026-12-07");

    const custom = { toString: () => "2026-12-07" };
    assert.equal(archiveDateTime(custom).toFormat("yyyy-MM-dd"), "2026-12-07");
    assert.equal(archiveDateSegment(custom), "2026-12-07");
  });
});

describe("stripHtmlToText", () => {
  it("drops script and style blocks, strips tags, decodes entities, and collapses whitespace", () => {
    const html = `
      <style>body { color: red; }</style>
      <script type="text/javascript">const x = "secret";</script>
      <p>Hello&nbsp;&amp;&nbsp;&quot;world&quot;&#39;s   &lt;code&gt;!</p>
      <div>  Second\n\t line </div>
    `;
    assert.equal(
      stripHtmlToText(html),
      `Hello & "world"'s <code>! Second line`,
    );
  });

  it("handles empty or missing input", () => {
    assert.equal(stripHtmlToText(), "");
    assert.equal(stripHtmlToText(""), "");
  });
});

describe("filterTagList and collectTagList", () => {
  it("removes reserved tags while keeping public tags", () => {
    const tags = [
      "all",
      "nav",
      "post",
      "posts",
      "snippets",
      "agent-skills",
      "prompts",
      "quotations",
      "now",
      "AI",
      "Self-Host",
    ];
    assert.deepEqual(filterTagList(tags), ["AI", "Self-Host"]);
    assert.deepEqual(filterTagList(undefined), []);
  });

  it("collectTagList excludes snippet items and hidden items in production", () => {
    const items = [
      { data: { tags: ["posts", "AI", "Agents"] } },
      { data: { tags: ["snippets", "Shell"] } },
      { data: { hidden: true, tags: ["posts", "Secret"] } },
      { data: { draft: true, tags: ["posts", "AI", "Hardware"] } },
    ];

    assert.deepEqual(collectTagList(items, { showHidden: false }), [
      "AI",
      "Agents",
      "Hardware",
    ]);
    assert.deepEqual(collectTagList(items, { showHidden: true }), [
      "AI",
      "Agents",
      "Secret",
      "Hardware",
    ]);
  });
});

describe("sortPosts", () => {
  it("orders pinned posts first, then newest first, without mutating input", () => {
    const oldest = {
      id: "oldest",
      date: new Date("2026-01-01T00:00:00Z"),
      data: {},
    };
    const newest = {
      id: "newest",
      date: new Date("2026-12-01T00:00:00Z"),
      data: {},
    };
    const pinnedOld = {
      id: "pinned-old",
      date: new Date("2025-06-01T00:00:00Z"),
      data: { pinned: true },
    };
    const pinnedNew = {
      id: "pinned-new",
      date: new Date("2026-06-01T00:00:00Z"),
      data: { pinned: true },
    };

    const input = [oldest, pinnedOld, newest, pinnedNew];
    const sorted = sortPosts(input);

    assert.deepEqual(
      sorted.map((p) => p.id),
      ["pinned-new", "pinned-old", "newest", "oldest"],
    );
    assert.deepEqual(
      input.map((p) => p.id),
      ["oldest", "pinned-old", "newest", "pinned-new"],
    );
  });
});

describe("selectFeaturedPost", () => {
  const now = new Date("2026-12-07T12:00:00.000Z");

  it("excludes drafts, hidden items in production, and future posts", () => {
    const posts = [
      {
        id: "draft-featured",
        date: new Date("2026-12-06T00:00:00Z"),
        data: { featured: true, draft: true },
      },
      {
        id: "hidden-featured",
        date: new Date("2026-12-06T00:00:00Z"),
        data: { featured: true, hidden: true },
      },
      {
        id: "future-featured",
        date: new Date("2026-12-08T00:00:00Z"),
        data: { featured: true },
      },
    ];

    assert.equal(selectFeaturedPost(posts, { now, showHidden: false }), null);
    assert.equal(
      selectFeaturedPost(posts, { now, showHidden: true })?.id,
      "hidden-featured",
    );
  });

  it("prefers lower weight and breaks ties by newest updated or date", () => {
    const posts = [
      {
        id: "unweighted-newer",
        date: new Date("2026-12-06T00:00:00Z"),
        data: { featured: true },
      },
      {
        id: "weight-2",
        date: new Date("2026-12-05T00:00:00Z"),
        data: { featured: { weight: 2 } },
      },
      {
        id: "weight-1-older",
        date: new Date("2026-12-01T00:00:00Z"),
        data: { featured: { weight: 1 } },
      },
      {
        id: "weight-1-updated",
        date: new Date("2026-11-01T00:00:00Z"),
        data: { featured: { weight: 1 }, updated: "2026-12-04" },
      },
    ];

    assert.equal(
      selectFeaturedPost(posts, { now, showHidden: false })?.id,
      "weight-1-updated",
    );
  });
});
