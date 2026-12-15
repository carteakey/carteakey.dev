import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

import { selectSyndicatedPosts } from "../config/collections.mjs";
import { parseAtom, selectDigestPosts } from "../utils/newsletter-digest.mjs";

const NOW = new Date("2026-12-14T12:00:00.000Z");
const ATOM_PATH = new URL("../_site/feed.xml", import.meta.url);
const JSON_FEED_PATH = new URL("../_site/feed.json", import.meta.url);

function makePost(id, date, data = {}) {
  return {
    url: `/blog/${id}/`,
    date: date instanceof Date ? date : new Date(date),
    data: { title: id, ...data },
  };
}

const urlsOf = (posts) => posts.map((post) => post.url);

// Mirror the @11ty/eleventy-plugin-rss Atom pipeline:
// eleventyFeedHasUrl, then eleventyFeedSortByDate("descending"), then
// eleventyFeedHead(30).
function atomFeedUrls(posts) {
  return [...posts]
    .filter((post) => post.url)
    .sort((a, b) => b.date - a.date)
    .slice(0, 30)
    .map((post) => post.url);
}

// Mirror src/feed.json.njk: walk the collection in order, emit first 30.
function jsonFeedUrls(posts) {
  return posts.slice(0, 30).map((post) => post.url);
}

function mixedCandidates() {
  const eligible = Array.from({ length: 35 }, (_, i) =>
    makePost(
      `post-${String(i).padStart(2, "0")}`,
      new Date(Date.UTC(2026, 9, 1 + i)),
    ),
  );
  const noUrl = {
    date: new Date("2026-12-13T00:00:00Z"),
    data: { title: "no-url" },
  };
  return [
    makePost("pinned-old", "2020-01-01T00:00:00Z", { pinned: true }),
    makePost("draft-recent", "2026-12-13T00:00:00Z", { draft: true }),
    makePost("hidden-recent", "2026-12-13T00:00:00Z", { hidden: true }),
    makePost("future-post", "2026-12-15T00:00:00Z"),
    noUrl,
    // Reverse input order so a pass proves the helper sorts.
    ...[...eligible].reverse(),
  ];
}

describe("selectSyndicatedPosts", () => {
  it("orders purely by date descending, with no pinned boost", () => {
    const posts = [
      makePost("pinned-old", "2020-01-01T00:00:00Z", { pinned: true }),
      makePost("older", "2026-11-01T00:00:00Z"),
      makePost("newer", "2026-12-01T00:00:00Z"),
      makePost("pinned-newer", "2026-12-05T00:00:00Z", { pinned: true }),
    ];
    assert.deepEqual(urlsOf(selectSyndicatedPosts(posts, { now: NOW })), [
      "/blog/pinned-newer/",
      "/blog/newer/",
      "/blog/older/",
      "/blog/pinned-old/",
    ]);
  });

  it("excludes drafts, hidden, future, dateless, invalid-date, and URL-less posts", () => {
    const posts = [
      makePost("ok", "2026-12-01T00:00:00Z"),
      makePost("due-exactly-now", NOW.toISOString()),
      makePost("draft", "2026-12-13T00:00:00Z", { draft: true }),
      makePost("hidden", "2026-12-13T00:00:00Z", { hidden: true }),
      makePost("future", "2026-12-15T00:00:00Z"),
      { url: "/blog/dateless/", data: { title: "dateless" } },
      makePost("invalid-date", "not-a-date"),
      { date: new Date("2026-12-13T00:00:00Z"), data: { title: "no-url" } },
      {
        url: false,
        date: new Date("2026-12-13T00:00:00Z"),
        data: { title: "false-url" },
      },
    ];
    assert.deepEqual(urlsOf(selectSyndicatedPosts(posts, { now: NOW })), [
      "/blog/due-exactly-now/",
      "/blog/ok/",
    ]);
  });

  it("accepts string dates and does not mutate its input", () => {
    const posts = [
      { url: "/blog/string-dated/", date: "2026-12-01", data: { title: "s" } },
      makePost("date-object", "2026-12-10T00:00:00Z"),
    ];
    const before = urlsOf(posts);
    assert.deepEqual(urlsOf(selectSyndicatedPosts(posts, { now: NOW })), [
      "/blog/date-object/",
      "/blog/string-dated/",
    ]);
    assert.deepEqual(urlsOf(posts), before);
    assert.deepEqual(selectSyndicatedPosts([], { now: NOW }), []);
    assert.deepEqual(selectSyndicatedPosts(null, { now: NOW }), []);
  });

  it("returns every eligible post sorted descending when given more than 30", () => {
    const posts = Array.from({ length: 35 }, (_, i) =>
      makePost(`p${i}`, new Date(Date.UTC(2026, 9, 1 + i))),
    );
    const selected = selectSyndicatedPosts(posts, { now: NOW });
    assert.equal(selected.length, 35);
    assert.equal(selected[0].url, "/blog/p34/");
    assert.equal(selected.at(-1).url, "/blog/p0/");
    for (let i = 1; i < selected.length; i++) {
      assert.ok(selected[i - 1].date >= selected[i].date);
    }
  });
});

describe("Atom and JSON Feed parity", () => {
  it("emits identical newest-30 URLs from the shared collection", () => {
    const syndicated = selectSyndicatedPosts(mixedCandidates(), { now: NOW });

    // 35 eligible recent posts plus the pinned old post; nothing else survives.
    assert.equal(syndicated.length, 36);
    for (const excluded of [
      "/blog/draft-recent/",
      "/blog/hidden-recent/",
      "/blog/future-post/",
    ]) {
      assert.equal(urlsOf(syndicated).includes(excluded), false);
    }

    const atomUrls = atomFeedUrls(syndicated);
    const jsonUrls = jsonFeedUrls(syndicated);
    assert.deepEqual(atomUrls, jsonUrls);
    assert.equal(atomUrls.length, 30);
    assert.equal(atomUrls[0], "/blog/post-34/");
    // The pinned 2020 post ranks by date, so it falls outside the newest 30.
    assert.equal(atomUrls.includes("/blog/pinned-old/"), false);

    const emittedDates = syndicated
      .slice(0, 30)
      .map((post) => post.date.getTime());
    for (let i = 1; i < emittedDates.length; i++) {
      assert.ok(emittedDates[i - 1] >= emittedDates[i]);
    }
  });

  it("built /feed.xml and /feed.json emit identical URLs in descending order", (t) => {
    if (!existsSync(ATOM_PATH) || !existsSync(JSON_FEED_PATH)) {
      t.skip("built feeds absent; run npm run build first");
      return;
    }
    const atomPosts = parseAtom(readFileSync(ATOM_PATH, "utf-8"));
    const jsonFeed = JSON.parse(readFileSync(JSON_FEED_PATH, "utf-8"));
    const jsonUrls = jsonFeed.items.map((item) => item.url);

    assert.deepEqual(
      atomPosts.map((post) => post.url),
      jsonUrls,
    );
    assert.ok(jsonUrls.length > 0);
    const published = jsonFeed.items.map((item) =>
      new Date(item.date_published).getTime(),
    );
    for (let i = 1; i < published.length; i++) {
      assert.ok(published[i - 1] >= published[i]);
    }
  });
});

describe("newsletter digest from Atom XML", () => {
  function atomXml(posts) {
    const entries = posts
      .map(
        (post) => `  <entry>
    <title>${post.data.title}</title>
    <link href="https://carteakey.dev${post.url}" />
    <published>${post.date.toISOString()}</published>
    <summary>${post.data.title} summary</summary>
  </entry>`,
      )
      .join("\n");
    return `<?xml version="1.0" encoding="utf-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n${entries}\n</feed>`;
  }

  it("selects recent posts from the syndicated Atom entries and skips old or draft posts", () => {
    const candidates = [
      makePost("digest-new", "2026-12-13T00:00:00Z"),
      makePost("digest-week", "2026-12-08T00:00:00Z"),
      makePost("digest-old", "2026-10-01T00:00:00Z"),
      makePost("digest-draft", "2026-12-14T00:00:00Z", { draft: true }),
    ];
    const syndicated = selectSyndicatedPosts(candidates, { now: NOW });
    const parsed = parseAtom(atomXml(atomFeedPosts(syndicated)));
    const selected = selectDigestPosts(parsed, { now: NOW });

    assert.deepEqual(
      selected.map((post) => post.url),
      [
        "https://carteakey.dev/blog/digest-new/",
        "https://carteakey.dev/blog/digest-week/",
      ],
    );
  });

  // The Atom plugin heads the collection at 30 entries before rendering.
  function atomFeedPosts(posts) {
    return [...posts]
      .filter((post) => post.url)
      .sort((a, b) => b.date - a.date)
      .slice(0, 30);
  }
});
