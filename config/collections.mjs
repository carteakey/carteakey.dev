import upvotesData from "../src/_data/upvotes.js";
import {
  filterTagList,
  isVisibleContent,
  shouldHideContent,
} from "./helpers.mjs";

export function sortPostsByPinnedAndDate(posts) {
  return [...posts].sort((a, b) => {
    // Pinned posts first, then by date (newest first)
    const aPinned = a.data.pinned ? 1 : 0;
    const bPinned = b.data.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.date - a.date;
  });
}

export function selectFeaturedPost(
  posts,
  now = new Date(),
  options = undefined,
) {
  const candidates = (posts || []).filter(
    (post) =>
      isVisibleContent(post, now, options) &&
      post.data.draft !== true &&
      post.data.featured,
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

export function humanizeFolderSegment(value = "") {
  return value
    .replace(/[-_]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function normalizePostRelativePath(inputPath) {
  return inputPath.replace(/^.*?src\/?posts\//, "");
}

export function buildPostFolders(posts, now = new Date()) {
  const folderMap = new Map();

  (posts || [])
    .filter((post) => isVisibleContent(post, now))
    .forEach((post) => {
      const relativePath = normalizePostRelativePath(post.inputPath);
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
          label: humanizeFolderSegment(segment),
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
}

export function isPublicPage(page, now = new Date()) {
  const inputPath = page.inputPath || "";
  if (!page.url || page.data?.permalink === false) return false;
  if (page.data?.hidden === true) return false;
  if (page.date && page.date > now) return false;
  if (/(^|\/)_(?:template)(?:\.|\/)|\/1990-01-01-template\./.test(inputPath))
    return false;
  return true;
}

export function isRawPage(item) {
  const types = ["posts", "snippets", "prompts", "notes", "til", "lexicon"];
  const sourceDirs = [
    "/posts/",
    "/snippets/",
    "/prompts/",
    "/notes/",
    "/til/",
    "/lexicon/",
    "/reviews/",
  ];
  if (!item.url) return false; // skip items without a URL
  if (shouldHideContent(item)) return false;
  const tags = item.data.tags || [];
  const inputPath = item.inputPath || "";
  return (
    types.some((t) => tags.includes(t)) ||
    sourceDirs.some((dir) => inputPath.includes(dir))
  );
}

export function buildQuotationTags(items) {
  const tags = {};
  (items || []).forEach((item) => {
    (item.data.tags || []).forEach((tag) => {
      if (tag !== "quotations") {
        tags[tag] = (tags[tag] || 0) + 1;
      }
    });
  });

  return Object.entries(tags)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function buildQuotationYears(items) {
  const years = {};
  (items || []).forEach((item) => {
    if (item.date) {
      const year = new Date(item.date).getFullYear();
      years[year] = (years[year] || 0) + 1;
    }
  });
  // Return sorted descending array of {year, count}
  return Object.entries(years)
    .map(([year, count]) => ({ year: parseInt(year), count }))
    .sort((a, b) => b.year - a.year);
}

export function registerCollections(eleventyConfig) {
  // Add snippet tags collection
  eleventyConfig.addCollection("snippetTags", function (collection) {
    const tagSet = new Set();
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
    const tagSet = new Set();
    collection
      .getAll()
      .filter((item) => !item.data.tags?.includes("snippets")) // Only include non-snippet content
      .filter((item) => !shouldHideContent(item))
      .forEach((item) => {
        (item.data.tags || []).forEach((tag) => tagSet.add(tag));
      });

    return filterTagList([...tagSet]);
  });

  // Custom posts collection: hide hidden posts in production, show them in dev.
  eleventyConfig.addCollection("posts", function (collectionApi) {
    const now = new Date();
    return sortPostsByPinnedAndDate(
      collectionApi
        .getFilteredByGlob("./src/posts/**/*.md")
        .filter((post) => isVisibleContent(post, now)),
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
      new Date(),
    );
  });

  // Group posts by folder for /blog/{folder}/ listings
  eleventyConfig.addCollection("postFolders", function (collectionApi) {
    return buildPostFolders(
      collectionApi.getFilteredByGlob("./src/posts/**/*.md"),
      new Date(),
    );
  });

  // Public page inventory: omit non-rendered, hidden, template, and future-dated entries.
  eleventyConfig.addCollection("allPages", function (collectionApi) {
    const now = new Date();
    return collectionApi.getAll().filter((page) => isPublicPage(page, now));
  });

  // Collection for raw.txt generation
  eleventyConfig.addCollection("rawPages", function (collectionApi) {
    return collectionApi.getAll().filter(isRawPage);
  });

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
    return buildQuotationTags(
      collection.getFilteredByGlob("src/quotations/**/*.md"),
    );
  });

  // Group quotations by year for the sidebar
  eleventyConfig.addCollection("quotationYears", function (collection) {
    return buildQuotationYears(
      collection.getFilteredByGlob("src/quotations/**/*.md"),
    );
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

  eleventyConfig.addCollection("popularPosts", async function (collectionApi) {
    const now = new Date();
    const upvoteMap = (await upvotesData())?.posts || {};

    return collectionApi
      .getFilteredByGlob("./src/posts/**/*.md")
      .filter((post) => isVisibleContent(post, now))
      .map((post) => ({
        title: post.data.title,
        url: post.url,
        count: Number(upvoteMap[post.fileSlug] || 0),
        date: post.date,
      }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count || b.date - a.date);
  });
}
