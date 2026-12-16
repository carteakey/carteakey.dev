import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  partitionSitemapInventory,
  selectRawPages,
  selectSitemapInventory,
  selectSyndicatedPosts,
} from "../config/collections.mjs";
import {
  isFutureDated,
  isListableContent,
  isRenderableContent,
  isSyndicatableContent,
  sitemapLastmod,
} from "../config/env.mjs";

const NOW = new Date("2026-12-14T12:00:00.000Z");
const PROD = { now: NOW, showHidden: false, isProduction: true };
const DEV = { now: NOW, showHidden: true, isProduction: false };

function makeItem(id, date, data = {}, extra = {}) {
  return {
    url: `/blog/${id}/`,
    date: date instanceof Date ? date : new Date(date),
    inputPath: `./src/posts/${id}.md`,
    data: { title: id, tags: ["posts"], ...data },
    ...extra,
  };
}

const urlsOf = (items) => items.map((item) => item.url);

describe("render predicate", () => {
  it("suppresses hidden and future-dated items in production only", () => {
    const hidden = makeItem("hidden", "2026-12-01T00:00:00Z", {
      hidden: true,
    });
    const future = makeItem("future", "2026-12-15T00:00:00Z");
    assert.equal(isRenderableContent(hidden, PROD), false);
    assert.equal(isRenderableContent(future, PROD), false);
    // Local preview by URL still renders both.
    assert.equal(isRenderableContent(hidden, DEV), true);
    assert.equal(isRenderableContent(future, DEV), true);
  });

  it("keeps public drafts and due-now items renderable in production", () => {
    assert.equal(
      isRenderableContent(
        makeItem("draft", "2026-12-01T00:00:00Z", { draft: true }),
        PROD,
      ),
      true,
    );
    assert.equal(
      isRenderableContent(makeItem("due", NOW.toISOString()), PROD),
      true,
    );
    assert.equal(isFutureDated(makeItem("due", NOW.toISOString()), NOW), false);
    assert.equal(
      isFutureDated(makeItem("future", "2026-12-15T00:00:00Z"), NOW),
      true,
    );
  });

  it("honours an explicit SHOW_HIDDEN escape hatch in production", () => {
    const hidden = makeItem("hidden", "2026-12-01T00:00:00Z", {
      hidden: true,
    });
    assert.equal(
      isRenderableContent(hidden, {
        now: NOW,
        showHidden: true,
        isProduction: true,
      }),
      true,
    );
  });
});

describe("list and syndicate predicates", () => {
  it("lists public drafts but never future-dated items", () => {
    const draft = makeItem("draft", "2026-12-01T00:00:00Z", { draft: true });
    const future = makeItem("future", "2026-12-15T00:00:00Z");
    assert.equal(
      isListableContent(draft, { now: NOW, showHidden: false }),
      true,
    );
    assert.equal(
      isListableContent(future, { now: NOW, showHidden: true }),
      false,
    );
  });

  it("syndicates only published, non-draft, due posts", () => {
    const cases = [
      [makeItem("ok", "2026-12-01T00:00:00Z"), true],
      [makeItem("draft", "2026-12-01T00:00:00Z", { draft: true }), false],
      [makeItem("hidden", "2026-12-01T00:00:00Z", { hidden: true }), false],
      [makeItem("future", "2026-12-15T00:00:00Z"), false],
    ];
    for (const [item, expected] of cases) {
      assert.equal(isSyndicatableContent(item, NOW), expected, item.url);
    }
    assert.deepEqual(
      urlsOf(
        selectSyndicatedPosts(
          cases.map(([item]) => item),
          { now: NOW },
        ),
      ),
      ["/blog/ok/"],
    );
  });
});

describe("raw.txt selection", () => {
  it("mirrors rendering: no raw.txt for production hidden/future items", () => {
    const items = [
      makeItem("ok", "2026-12-01T00:00:00Z"),
      makeItem("hidden", "2026-12-01T00:00:00Z", { hidden: true }),
      makeItem("future", "2026-12-15T00:00:00Z"),
      makeItem("draft", "2026-12-01T00:00:00Z", { draft: true }),
      {
        url: "/about/",
        date: new Date("2026-12-01T00:00:00Z"),
        inputPath: "./src/about.njk",
        data: { tags: [] },
      },
    ];
    assert.deepEqual(urlsOf(selectRawPages(items, PROD)), [
      "/blog/ok/",
      "/blog/draft/",
    ]);
    // Dev preview renders hidden/future pages, so they keep a raw.txt too.
    assert.deepEqual(urlsOf(selectRawPages(items, DEV)), [
      "/blog/ok/",
      "/blog/hidden/",
      "/blog/future/",
      "/blog/draft/",
    ]);
  });
});

describe("sitemap inventory and lastmod", () => {
  const updatedPost = makeItem("updated", "2026-11-01T00:00:00Z", {
    updated: "2026-12-10",
  });
  const plainPost = makeItem("plain", "2026-12-01T00:00:00Z");
  const snippet = {
    url: "/snippets/demo/",
    date: new Date("2026-12-02T00:00:00Z"),
    inputPath: "./src/snippets/demo.md",
    data: { title: "demo", tags: ["snippets"], updated: "2026-12-11" },
  };
  const page = {
    url: "/about/",
    date: new Date("2026-12-03T00:00:00Z"),
    inputPath: "./src/about.njk",
    data: { title: "About", tags: [] },
  };
  const candidates = [
    updatedPost,
    plainPost,
    snippet,
    page,
    makeItem("hidden-post", "2026-12-01T00:00:00Z", { hidden: true }),
    makeItem("future-post", "2026-12-15T00:00:00Z"),
    makeItem("draft-post", "2026-12-01T00:00:00Z", { draft: true }),
    {
      url: "/blog/1990-01-01-template/",
      date: new Date("1990-01-01T00:00:00Z"),
      inputPath: "./src/posts/1990-01-01-template.md",
      data: { tags: ["posts"] },
    },
    {
      url: "/sitemap.xml",
      date: new Date("2026-12-01T00:00:00Z"),
      inputPath: "./src/sitemap.xml.njk",
      data: { eleventyExcludeFromCollections: true },
    },
    {
      url: false,
      date: new Date("2026-12-01T00:00:00Z"),
      inputPath: "./src/posts/no-url.md",
      data: { tags: ["posts"] },
    },
  ];

  it("excludes hidden, future-dated, draft, template, and sitemap entries", () => {
    const inventory = selectSitemapInventory(candidates, { now: NOW });
    assert.deepEqual(urlsOf(inventory), [
      "/about/",
      "/blog/plain/",
      "/blog/updated/",
      "/snippets/demo/",
    ]);
  });

  it("partitions exhaustively with no overlap between children", () => {
    const inventory = selectSitemapInventory(candidates, { now: NOW });
    const partitions = partitionSitemapInventory(inventory);
    assert.deepEqual(urlsOf(partitions.posts), [
      "/blog/plain/",
      "/blog/updated/",
    ]);
    assert.deepEqual(urlsOf(partitions.snippets), ["/snippets/demo/"]);
    assert.deepEqual(urlsOf(partitions.pages), ["/about/"]);

    const union = [
      ...partitions.posts,
      ...partitions.snippets,
      ...partitions.pages,
    ].map((item) => item.url);
    assert.equal(new Set(union).size, union.length);
    assert.deepEqual([...union].sort(), urlsOf(inventory).sort());
  });

  it("uses one lastmod rule (updated || date) in main and child sitemaps", () => {
    assert.equal(sitemapLastmod(updatedPost), "2026-12-10");
    assert.equal(
      new Date(sitemapLastmod(plainPost)).getTime(),
      plainPost.date.getTime(),
    );

    // Rebuild the url -> lastmod maps both templates would emit and compare.
    const inventory = selectSitemapInventory(candidates, { now: NOW });
    const partitions = partitionSitemapInventory(inventory);
    const lastmodOf = (item) =>
      new Date(sitemapLastmod(item)).toISOString().slice(0, 10);
    const main = new Map(inventory.map((item) => [item.url, lastmodOf(item)]));
    const children = new Map(
      [...partitions.posts, ...partitions.snippets, ...partitions.pages].map(
        (item) => [item.url, lastmodOf(item)],
      ),
    );
    assert.deepEqual(children, main);
    assert.equal(main.get("/blog/updated/"), "2026-12-10");
    assert.equal(main.get("/snippets/demo/"), "2026-12-11");
    assert.equal(main.get("/blog/plain/"), "2026-12-01");
  });
});
