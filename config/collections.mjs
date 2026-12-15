// Content collections: posts and their groupings, reviews, prompts, pages,
// snippets, notes, sheets, TIL and quotations.
import {
  SHOW_HIDDEN_CONTENT,
  isFutureDated,
  isRenderableContent,
  isSyndicatableContent,
  isVisibleContent,
  shouldHideContent,
} from "./env.mjs";
import { filterTagList } from "./filters.mjs";

export function collectTagList(
  items,
  { showHidden = SHOW_HIDDEN_CONTENT } = {},
) {
  const tagSet = new Set();
  (items || [])
    .filter((item) => !item?.data?.tags?.includes("snippets")) // Only include non-snippet content
    .filter((item) => !shouldHideContent(item, { showHidden }))
    .forEach((item) => {
      (item?.data?.tags || []).forEach((tag) => tagSet.add(tag));
    });

  return filterTagList([...tagSet]);
}

export function sortPosts(posts) {
  return [...(posts || [])].sort((a, b) => {
    // Pinned posts first, then by date (newest first)
    const aPinned = a?.data?.pinned ? 1 : 0;
    const bPinned = b?.data?.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.date - a.date;
  });
}

export function selectFeaturedPost(
  posts,
  { now = new Date(), showHidden = SHOW_HIDDEN_CONTENT } = {},
) {
  const candidates = (posts || []).filter(
    (post) =>
      isVisibleContent(post, { now, showHidden }) &&
      post?.data?.draft !== true &&
      post?.data?.featured,
  );

  // Sort by weight (lower first), then by updated/date (newest first)
  candidates.sort((a, b) => {
    const wA =
      (typeof a.data.featured === "object"
        ? a.data.featured.weight
        : undefined) ?? Infinity;
    const wB =
      (typeof b.data.featured === "object"
        ? b.data.featured.weight
        : undefined) ?? Infinity;
    if (wA !== wB) return wA - wB;
    const dateA = new Date(a.data.updated || a.date).getTime() || 0;
    const dateB = new Date(b.data.updated || b.date).getTime() || 0;
    return dateB - dateA;
  });

  return candidates[0] || null;
}

// Shared source for Atom (/feed.xml) and JSON Feed (/feed.json). Hidden and
// draft posts stay out regardless of the dev SHOW_HIDDEN policy, and order is
// purely by date (no pinned boost) so both feeds emit identical URLs.
export function selectSyndicatedPosts(posts, { now = new Date() } = {}) {
  const timeOf = (post) => new Date(post?.date).getTime();
  return (posts || [])
    .filter((post) => isSyndicatableContent(post, { now }))
    .sort((a, b) => timeOf(b) - timeOf(a));
}

// Raw-text (.txt) companions exist only for items that render in this build,
// so production hidden/future-dated items emit neither HTML nor raw.txt.
// Public drafts keep theirs, matching their rendered pages.
const RAW_TYPES = ["posts", "snippets", "prompts", "notes", "til", "lexicon"];
const RAW_SOURCE_DIRS = [
  "/posts/",
  "/snippets/",
  "/prompts/",
  "/notes/",
  "/til/",
  "/lexicon/",
  "/reviews/",
];

export function selectRawPages(items, nowOrOptions) {
  return (items || []).filter((item) => {
    if (!item?.url || !isRenderableContent(item, nowOrOptions)) return false;
    const tags = item.data?.tags || [];
    const inputPath = item.inputPath || "";
    return (
      RAW_TYPES.some((t) => tags.includes(t)) ||
      RAW_SOURCE_DIRS.some((dir) => inputPath.includes(dir))
    );
  });
}

// Sitemaps share one public inventory. Hidden, future-dated, and draft items
// are always out (public drafts stay rendered and listed, just unindexed),
// as are template files, sitemap files themselves, and anything excluded
// from collections. The inventory partitions exhaustively into posts,
// snippets, and pages so /sitemap.xml and the child sitemaps cannot drift.
const SITEMAP_URL = /^\/sitemap(?:-[a-z]+)?\.xml$/;
const TEMPLATE_PATH = /(^|\/)_(?:template)(?:\.|\/)|\/1990-01-01-template\./;

export function isSitemapEntry(item, { now = new Date() } = {}) {
  if (!item?.url || item.data?.permalink === false) return false;
  if (item.data?.eleventyExcludeFromCollections) return false;
  if (item.data?.hidden === true || item.data?.draft === true) return false;
  if (isFutureDated(item, now)) return false;
  if (SITEMAP_URL.test(item.url)) return false;
  if (TEMPLATE_PATH.test(item.inputPath || "")) return false;
  return true;
}

export function sitemapPartitionOf(item) {
  const tags = item?.data?.tags || [];
  const inputPath = item?.inputPath || "";
  if (tags.includes("posts") || inputPath.includes("/posts/")) return "posts";
  if (tags.includes("snippets") || inputPath.includes("/snippets/")) {
    return "snippets";
  }
  return "pages";
}

export function selectSitemapInventory(items, { now = new Date() } = {}) {
  return (items || [])
    .filter((item) => isSitemapEntry(item, { now }))
    .sort((a, b) => String(a.url).localeCompare(String(b.url)));
}

export function partitionSitemapInventory(items) {
  const partitions = { posts: [], snippets: [], pages: [] };
  for (const item of items || []) {
    partitions[sitemapPartitionOf(item)].push(item);
  }
  return partitions;
}

export function registerCollections(eleventyConfig) {
  // Add snippet tags collection
  eleventyConfig.addCollection("snippetTags", function (collection) {
    let tagSet = new Set();
    collection.getFilteredByTag("snippets").forEach((item) => {
      (item.data.tags || []).forEach((tag) => {
        if (tag !== "snippets") {
          tagSet.add(tag);
        }
      });
    });
    return [...tagSet];
  });

  eleventyConfig.addCollection("snippets", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/snippets/**/*.md")
      .filter((snippet) => isVisibleContent(snippet, now))
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("agentSkills", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/skill-library/**/*.md")
      .filter((skill) => isVisibleContent(skill, now))
      .sort((a, b) => b.date - a.date);
  });

  // Create an array of all tags (excluding snippet tags)
  eleventyConfig.addCollection("tagList", function (collection) {
    return collectTagList(collection.getAll());
  });

  // Custom posts collection: hide hidden posts in production, show them in dev.
  eleventyConfig.addCollection("posts", function (collectionApi) {
    const now = new Date();
    return sortPosts(
      collectionApi
        .getFilteredByGlob("./src/posts/**/*.md")
        .filter((post) => isVisibleContent(post, now)),
    );
  });

  eleventyConfig.addCollection("syndicatedPosts", function (collectionApi) {
    return selectSyndicatedPosts(
      collectionApi.getFilteredByGlob("./src/posts/**/*.md"),
    );
  });

  eleventyConfig.addCollection("pinnedPosts", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/posts/**/*.md")
      .filter(
        (post) => isVisibleContent(post, now) && post.data.pinned === true,
      )
      .sort((a, b) => b.date - a.date);
  });

  // Product reviews and buying essays live outside the main writing archive.
  eleventyConfig.addCollection("reviews", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/reviews/**/*.md")
      .filter((review) => isVisibleContent(review, now))
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("prompts", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByTag("prompts")
      .filter((prompt) => isVisibleContent(prompt, now))
      .sort((a, b) => b.date - a.date);
  });

  // Featured post: pick the best post with featured: true from the posts collection
  eleventyConfig.addCollection("featuredPost", function (collectionApi) {
    return selectFeaturedPost(
      collectionApi.getFilteredByGlob("./src/posts/**/*.md"),
    );
  });

  // Group posts by folder for /blog/{folder}/ listings
  eleventyConfig.addCollection("postFolders", function (collectionApi) {
    const now = new Date();
    const humanize = (value = "") => {
      return value
        .replace(/[-_]+/g, " ")
        .split(" ")
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
    };

    const normalizeRelativePath = (inputPath) => {
      return inputPath.replace(/^.*?src\/?posts\//, "");
    };

    const folderMap = new Map();

    collectionApi
      .getFilteredByGlob("./src/posts/**/*.md")
      .filter((post) => isVisibleContent(post, now))
      .forEach((post) => {
        const relativePath = normalizeRelativePath(post.inputPath);
        const parts = relativePath.split("/");
        parts.pop(); // remove filename

        if (parts.length === 0) {
          return; // root-level posts live at /blog/ directly
        }

        const key = parts.join("/");
        const url = `/blog/${key}/`;

        if (!folderMap.has(key)) {
          const segments = parts.map((segment) => ({
            raw: segment,
            label: humanize(segment),
          }));

          folderMap.set(key, {
            key,
            url,
            name: segments[segments.length - 1].label,
            segments,
            posts: [],
          });
        }

        folderMap.get(key).posts.push(post);
      });

    folderMap.forEach((folder) => {
      folder.posts.sort((a, b) => b.date - a.date);
      folder.displayPath = folder.segments
        .map((segment) => segment.label)
        .join(" / ");
    });

    return Array.from(folderMap.values()).sort((a, b) =>
      a.url.localeCompare(b.url),
    );
  });

  // Public page inventory: omit non-rendered, hidden, template, and future-dated entries.
  eleventyConfig.addCollection("allPages", function (collectionApi) {
    const now = new Date();
    return collectionApi.getAll().filter((page) => {
      const inputPath = page.inputPath || "";
      if (!page.url || page.data?.permalink === false) return false;
      if (page.data?.hidden === true) return false;
      if (page.date && page.date > now) return false;
      if (
        /(^|\/)_(?:template)(?:\.|\/)|\/1990-01-01-template\./.test(inputPath)
      )
        return false;
      return true;
    });
  });

  // Collection for raw.txt generation
  eleventyConfig.addCollection("rawPages", function (collectionApi) {
    return selectRawPages(collectionApi.getAll(), { now: new Date() });
  });

  // Sitemap inventory: one filtered set, partitioned for the child sitemaps.
  // /sitemap.xml renders sitemapAll; children render their partition.
  eleventyConfig.addCollection("sitemapAll", function (collectionApi) {
    return selectSitemapInventory(collectionApi.getAll(), {
      now: new Date(),
    });
  });

  for (const partition of ["posts", "snippets", "pages"]) {
    eleventyConfig.addCollection(
      `sitemap${partition[0].toUpperCase()}${partition.slice(1)}`,
      function (collectionApi) {
        return partitionSitemapInventory(
          selectSitemapInventory(collectionApi.getAll(), {
            now: new Date(),
          }),
        )[partition];
      },
    );
  }

  // Add a collection for now page lookbacks
  eleventyConfig.addCollection("nowLookback", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/now/lookback/*.md");
  });

  // Add a collection for now page archive
  eleventyConfig.addCollection("nowArchive", function (collectionApi) {
    return collectionApi
      .getFilteredByGlob("src/now/archive/*.md")
      .filter((item) => !item.inputPath.includes("_template.md"));
  });

  // TIL collection
  eleventyConfig.addCollection("til", function (collectionApi) {
    return collectionApi
      .getFilteredByGlob("src/til/**/*.md")
      .sort((a, b) => b.date - a.date);
  });

  // Quotations collection
  eleventyConfig.addCollection("quotations", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("src/quotations/**/*.md")
      .filter((quote) => isVisibleContent(quote, now))
      .sort((a, b) => b.date - a.date);
  });

  // Quotation specific tags
  eleventyConfig.addCollection("quotationTags", function (collection) {
    const items = collection.getFilteredByGlob("src/quotations/**/*.md");
    const tags = {};
    items.forEach((item) => {
      (item.data.tags || []).forEach((tag) => {
        if (tag !== "quotations") {
          tags[tag] = (tags[tag] || 0) + 1;
        }
      });
    });

    return Object.entries(tags)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  });

  // Group quotations by year for the sidebar
  eleventyConfig.addCollection("quotationYears", function (collection) {
    const items = collection.getFilteredByGlob("src/quotations/**/*.md");
    const years = {};
    items.forEach((item) => {
      if (item.date) {
        const year = new Date(item.date).getFullYear();
        years[year] = (years[year] || 0) + 1;
      }
    });
    // Return sorted descending array of {year, count}
    return Object.entries(years)
      .map(([year, count]) => ({ year: parseInt(year), count }))
      .sort((a, b) => b.year - a.year);
  });

  // Notes collection
  eleventyConfig.addCollection("notes", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/notes/**/*.md")
      .filter((note) => isVisibleContent(note, now))
      .sort((a, b) => b.date - a.date);
  });

  // Sheets collection
  eleventyConfig.addCollection("sheets", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/sheets/**/*.md")
      .filter((entry) => isVisibleContent(entry, now))
      .sort((a, b) => b.date - a.date);
  });
}
