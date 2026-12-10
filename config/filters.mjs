import { DateTime } from "luxon";
import { buildAskCorpus } from "../utils/ask-corpus.mjs";
import { createBacklinks } from "../utils/backlinks.mjs";
import {
  archiveDateSegment,
  archiveDateTime,
  dateTimeFromInput,
  filterTagList,
  isVisibleContent,
  shouldHideContent,
  stripHtmlToText,
} from "./helpers.mjs";
import { deviceSlugsIn } from "./shortcodes.mjs";

export { filterTagList };

export const TYPE_LABELS = {
  post: "Posts",
  review: "Reviews",
  snippet: "Snippets",
  note: "Notes",
  til: "TIL",
  folio: "Folio",
  now: "Now",
  photo: "Photos",
  quotation: "Quotations",
  lexicon: "Lexicon",
  tool: "Tools",
};

export const VIEW_OPTIONS = {
  stream: { value: "stream", label: "Stream view", icon: "activity" },
  list: { value: "list", label: "List view", icon: "list" },
  grid: { value: "grid", label: "Wall view", icon: "grid" },
};

export function htmlDateString(dateObj) {
  const dateTime = dateTimeFromInput(dateObj, { zone: "utc" });
  return dateTime.isValid ? dateTime.toFormat("yyyy-LL-dd") : "";
}

export function postDate(dateObj) {
  return DateTime.fromJSDate(dateObj).toLocaleString(DateTime.DATE_MED);
}

export function formatDate(dateObj) {
  return DateTime.fromISO(dateObj).toFormat("MMM-yy");
}

export function absoluteUrl(url, base) {
  if (!url) return base;
  try {
    return new URL(url, base).toString();
  } catch (_) {
    return `${base}${url}`;
  }
}

// Curated data lists (bookmarks, projects, uses, quotes, now items, random facts):
// an entry with `enabled: false` stays in the data file as a draft but never renders.
// Entries without the flag, including plain strings, are enabled.
export function filterEnabled(items) {
  return Array.isArray(items)
    ? items.filter(
        (item) => !(item && typeof item === "object" && item.enabled === false),
      )
    : items;
}

// /projects: the GitHub table lists the repos that are not already curated above.
export function excludeRepos(repos, names = []) {
  const curated = new Set(names.map((name) => name.toLowerCase()));
  return (repos || []).filter(
    (repo) => !curated.has((repo.repo_name || "").toLowerCase()),
  );
}

export function readableDate(dateObj) {
  const dateTime = dateTimeFromInput(dateObj);
  return dateTime.isValid ? dateTime.toFormat("MMM d, yyyy") : "";
}

export function shortDate(dateObj, format = "MMM d") {
  const dateTime = dateTimeFromInput(dateObj);
  return dateTime.isValid ? dateTime.toFormat(format) : "";
}

export function collectionDate(item, config) {
  return config.sort === "published" && item.original?.date
    ? item.original.date
    : item.date;
}

export function collectionItems(feed, config) {
  const types = [].concat(config.types || []);
  const items = (feed || []).filter((item) => types.includes(item.type));
  if (config.sort !== "published") return items;
  return [...items].sort(
    (a, b) =>
      (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
      collectionDate(b, config) - collectionDate(a, config),
  );
}

// Groups for the list view: pinned first, then year or first letter.
export function collectionGroups(items, config) {
  if (!config.group || config.group === "none") {
    return [{ id: null, kind: null, label: null, items }];
  }
  const groups = new Map();
  for (const item of items) {
    let id, kind, label;
    if (item.pinned) {
      [id, kind, label] = ["pinned", "pinned", "Pinned"];
    } else if (config.group === "year") {
      const year = String(collectionDate(item, config).getFullYear());
      [id, kind, label] = [`year-${year}`, "year", year];
    } else {
      const letter = (item.title || "#").charAt(0).toUpperCase();
      [id, kind, label] = [`letter-${letter.toLowerCase()}`, "letter", letter];
    }
    if (!groups.has(id)) groups.set(id, { id, kind, label, items: [] });
    groups.get(id).items.push(item);
  }
  const ordered = [...groups.values()];
  if (config.group === "alpha") {
    ordered.sort((a, b) =>
      a.kind === "pinned"
        ? -1
        : b.kind === "pinned"
          ? 1
          : a.label.localeCompare(b.label),
    );
  }
  return ordered;
}

function bodyExcerpt(item) {
  try {
    return stripHtmlToText(item.original?.templateContent || "").slice(0, 160);
  } catch {
    return "";
  }
}

export function collectionSearchText(item) {
  return [
    item.title,
    item.summary,
    item.language,
    ...(item.tags || []),
    bodyExcerpt(item),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[&<>"]/g, "");
}

export function head(array, n) {
  if (!Array.isArray(array) || array.length === 0) {
    return [];
  }
  if (n < 0) {
    return array.slice(n);
  }

  return array.slice(0, n);
}

export function sortTagsByCount(tagList, collections) {
  return tagList
    .map((tag) => ({
      name: tag,
      count: (collections[tag] || []).filter((post) => !shouldHideContent(post))
        .length,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function parseHostname(value) {
  if (!value) return "";
  try {
    const normalized = String(value).trim();
    if (!normalized) return "";
    const url = normalized.startsWith("http")
      ? new URL(normalized)
      : new URL(`https://${normalized}`);
    return url.hostname.replace(/^www\./, "");
  } catch (error) {
    return "";
  }
}

export function domainFromUrl(value) {
  return parseHostname(value);
}

export function domainInitial(value) {
  const domain = parseHostname(value);
  return domain ? domain[0].toUpperCase() : "#";
}

export function faviconUrl(value) {
  const domain = parseHostname(value);
  return domain ? `https://icons.duckduckgo.com/ip3/${domain}.ico` : null;
}

export function formatFilterDate(date, format) {
  if (!date) return "";
  // "now" is the build time ("now" | date("Y")); new Date("now") is Invalid Date.
  const dateObj =
    date === "now"
      ? new Date()
      : typeof date === "string"
        ? new Date(date)
        : date;

  // Simple date formatting - extend as needed
  if (format === 'MMMM d, yyyy "at" h:mm a') {
    return dateObj.toLocaleString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }
  // PHP-style format chars
  if (format === "Y") return dateObj.getFullYear().toString();
  if (format === "n") return (dateObj.getMonth() + 1).toString();
  if (format === "X") return Math.floor(dateObj.getTime() / 1000).toString();
  if (format === "MMM d")
    return dateObj.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  if (format === "h:mm a")
    return dateObj.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  if (format === "YYYY") return dateObj.getFullYear().toString();
  if (format === "MMM d, yyyy")
    return dateObj.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return dateObj.toLocaleDateString();
}

export function truncateText(str, length = 100) {
  if (!str || str.length <= length) return str;
  return str.substring(0, length) + "...";
}

export function readingTime(content) {
  if (!content) return "1 min read";

  const text = stripHtmlToText(content);
  const wordCountValue = text
    .split(/\s+/)
    .filter((word) => word.length > 0).length;

  // Average reading speed: 200 words per minute
  const readingTimeMinutes = Math.ceil(wordCountValue / 200);

  if (readingTimeMinutes === 1) {
    return "1 min read";
  } else {
    return `${readingTimeMinutes} min read`;
  }
}

export function wordCount(content) {
  if (!content) return 0;
  const text = stripHtmlToText(content);
  return text.split(/\s+/).filter((word) => word.length > 0).length;
}

export function excerptWords(content, limit = 300) {
  const words = stripHtmlToText(content).split(/\s+/).filter(Boolean);
  const excerpt = words.slice(0, limit).join(" ");
  return words.length > limit ? `${excerpt}...` : excerpt;
}

export function isoReadingDuration(content) {
  const words = stripHtmlToText(content).split(/\s+/).filter(Boolean).length;
  return `PT${Math.max(1, Math.ceil(words / 200))}M`;
}

// Helper for safe content access in Eleventy 3.x to avoid PrematureUseError
export function getSafeContent(item) {
  if (!item) return "";
  try {
    return item.templateContent || "";
  } catch (e) {
    let content = item.rawInput || "";
    if (content.startsWith("---")) {
      const parts = content.split("---");
      if (parts.length > 2) {
        content = parts.slice(2).join("---");
      }
    }
    return content;
  }
}

export function sumWordCounts(posts) {
  if (!Array.isArray(posts)) return 0;
  return posts.reduce((total, post) => {
    const content = getSafeContent(post);
    const text = stripHtmlToText(content);
    return total + text.split(/\s+/).filter((w) => w.length > 0).length;
  }, 0);
}

export function countByYear(posts) {
  if (!Array.isArray(posts)) return {};
  const map = {};
  for (const post of posts) {
    const yr = new Date(post.date).getFullYear().toString();
    map[yr] = (map[yr] || 0) + 1;
  }
  return map;
}

// Year x month counts for a publishing heatmap: newest year first, Jan-Dec columns.
export function countByYearMonth(...lists) {
  const counts = {};
  for (const item of lists.flat()) {
    if (!item?.date) continue;
    const d = new Date(item.date);
    const yr = d.getFullYear();
    counts[yr] ??= Array(12).fill(0);
    counts[yr][d.getMonth()] += 1;
  }
  const rows = Object.keys(counts).sort().reverse();
  const matrix = rows.map((yr) => counts[yr]);
  let peak = { year: "", month: 0, count: 0 };
  rows.forEach((yr, ri) =>
    matrix[ri].forEach((c, mi) => {
      if (c > peak.count) peak = { year: yr, month: mi, count: c };
    }),
  );
  const cols = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return {
    rows,
    cols,
    matrix,
    peak: { ...peak, label: `${cols[peak.month]} ${peak.year}` },
  };
}

export function countInYearMonth(posts, year, month) {
  if (!Array.isArray(posts)) return 0;
  return posts.filter((p) => {
    const d = new Date(p.date);
    return (
      d.getFullYear().toString() === year &&
      (d.getMonth() + 1).toString() === month
    );
  }).length;
}

export function sortByDate(posts) {
  if (!Array.isArray(posts)) return posts;
  return [...posts].sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function computeAuthorship(posts, snippets, notes) {
  const items = [...(posts || []), ...(snippets || []), ...(notes || [])];
  let human = 0,
    assisted = 0,
    generated = 0,
    unclassified = 0;
  items.forEach((item) => {
    const auth = item.data?.authored_by || item.authored_by;
    if (auth === "human") human++;
    else if (auth === "ai-assisted") assisted++;
    else if (auth === "ai-generated") generated++;
    else unclassified++;
  });
  const total = human + assisted + generated + unclassified;
  return {
    human,
    assisted,
    generated,
    unclassified,
    total,
    pctHuman: total ? Math.round((human / total) * 100) : 0,
    pctAssisted: total ? Math.round((assisted / total) * 100) : 0,
    pctGenerated: total ? Math.round((generated / total) * 100) : 0,
    pctUnclassified: total ? Math.round((unclassified / total) * 100) : 0,
  };
}

export function writingsTimeline(posts, snippets, notes, limit = 15) {
  const items = [];
  const addItems = (arr, typeName) => {
    (arr || []).forEach((item) => {
      items.push({
        title: item.data?.title || item.title || "Untitled",
        date: item.date,
        url: item.url,
        type: typeName,
        authored_by: item.data?.authored_by || item.authored_by || null,
      });
    });
  };
  addItems(posts, "post");
  addItems(snippets, "snippet");
  addItems(notes, "note");
  return items
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, limit);
}

export function mentionsOf(items, slug) {
  return (items || [])
    .filter(
      (item) =>
        item.inputPath &&
        !item.inputPath.includes("/devices/") &&
        isVisibleContent(item) &&
        deviceSlugsIn(item.inputPath).has(slug),
    )
    .sort((a, b) => b.date - a.date);
}

export function registerFilters(eleventyConfig, { markdownLibrary } = {}) {
  // Backlinks: "Linked from" lists, built once per build from content entries.
  const backlinks = createBacklinks({ shouldHide: shouldHideContent });
  eleventyConfig.on("eleventy.before", () => backlinks.reset());
  eleventyConfig.addFilter("backlinks", (url, all) =>
    backlinks.lookup(url, all),
  );

  // https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string
  eleventyConfig.addFilter("htmlDateString", htmlDateString);
  eleventyConfig.addFilter("postDate", postDate);
  eleventyConfig.addFilter("formatDate", formatDate);
  eleventyConfig.addFilter("absoluteUrl", absoluteUrl);
  eleventyConfig.addFilter("enabled", filterEnabled);
  eleventyConfig.addFilter("excludeRepos", excludeRepos);

  // agentcart (/ask/) retrieval corpus: public Markdown chunks + inverted index.
  eleventyConfig.addFilter("askCorpus", (items) =>
    JSON.stringify(buildAskCorpus(items)),
  );

  eleventyConfig.addFilter("readableDate", readableDate);
  eleventyConfig.addFilter("shortDate", shortDate);

  // Collection engine (components/collection-index.njk, configured per page in
  // src/_data/collectionViews.yaml).
  eleventyConfig.addFilter("collectionItems", collectionItems);
  eleventyConfig.addFilter("collectionDate", collectionDate);
  eleventyConfig.addFilter("collectionGroups", collectionGroups);
  // Title, summary, tags and the start of the body (the old Snippets search
  // matched a 160-character excerpt, so commands inside a snippet are findable).
  // A page can render before an item's own content does (Eleventy then throws
  // on templateContent); those items are searchable by metadata only.
  eleventyConfig.addFilter("collectionSearchText", collectionSearchText);
  eleventyConfig.addFilter(
    "collectionTypeLabel",
    (type) => TYPE_LABELS[type] || type,
  );
  eleventyConfig.addFilter("viewToggleOptions", (views) =>
    (views || []).map((view) => VIEW_OPTIONS[view]),
  );

  // Archive-specific date filters
  eleventyConfig.addFilter("archiveTitle", (dateInput) => {
    return `Now (${archiveDateTime(dateInput).toFormat("MMM d, yyyy")})`;
  });
  eleventyConfig.addFilter("archiveHeading", (dateInput) => {
    return archiveDateTime(dateInput).toFormat("MMM d, yyyy");
  });
  eleventyConfig.addFilter("archivePermalink", (dateInput) => {
    return `/now/archive/${archiveDateSegment(dateInput)}/`;
  });
  eleventyConfig.addFilter("archiveReadableDate", (dateInput) => {
    return archiveDateTime(dateInput).toFormat("MMM d, yyyy");
  });

  // Get the first `n` elements of a collection.
  eleventyConfig.addFilter("head", head);
  eleventyConfig.addFilter("filterTagList", filterTagList);
  // Sort tags by post count (descending)
  eleventyConfig.addFilter("sortTagsByCount", sortTagsByCount);

  // Add split filter for breadcrumbs
  eleventyConfig.addFilter("split", function (str, separator) {
    if (typeof str !== "string") return [];
    return str.split(separator);
  });

  // Add utility filters for stats page
  eleventyConfig.addFilter("max", function (value, max) {
    return Math.max(value, max);
  });
  eleventyConfig.addFilter("min", function (value, max) {
    return Math.min(value, max);
  });
  eleventyConfig.addFilter("round", function (value, decimals = 0) {
    return decimals === 0
      ? Math.round(value)
      : Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
  });
  eleventyConfig.addFilter("localeNumber", function (value) {
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString("en-US") : value;
  });
  eleventyConfig.addFilter("uniq", function (array) {
    return [...new Set(array)];
  });
  eleventyConfig.addFilter("map", function (array, property) {
    return array.map((item) => item[property]);
  });
  eleventyConfig.addFilter("flat", function (array) {
    return array.flat();
  });

  eleventyConfig.addFilter("domainFromUrl", domainFromUrl);
  eleventyConfig.addFilter("domainInitial", domainInitial);
  eleventyConfig.addFilter("faviconUrl", faviconUrl);
  eleventyConfig.addFilter("date", formatFilterDate);
  eleventyConfig.addFilter("truncate", truncateText);

  eleventyConfig.addFilter("keys", function (obj) {
    return Object.keys(obj);
  });
  // Format number with commas (e.g. 12345 → "12,345")
  eleventyConfig.addFilter("numberString", function (n) {
    return Number(n).toLocaleString("en-US");
  });
  // Merge two objects (for building maps in templates)
  eleventyConfig.addFilter("merge", function (obj, extra) {
    return Object.assign({}, obj, extra);
  });

  // Add reading time filter (estimates based on average reading speed of 200 words per minute)
  eleventyConfig.addFilter("readingTime", readingTime);
  // Word count filter (returns raw number)
  eleventyConfig.addFilter("wordCount", wordCount);
  eleventyConfig.addFilter("plainText", function (content) {
    return stripHtmlToText(content);
  });
  eleventyConfig.addFilter("excerptWords", excerptWords);
  eleventyConfig.addFilter("isoReadingDuration", isoReadingDuration);
  // Safe content filter for use in templates
  eleventyConfig.addFilter("safeContent", getSafeContent);
  // Sum word counts across a collection of posts (using templateContent)
  eleventyConfig.addFilter("sumWordCounts", sumWordCounts);
  // Group collection items by year, return { year: count } map
  eleventyConfig.addFilter("countByYear", countByYear);
  // Count posts in a given year+month (both strings like "2026", "2")
  eleventyConfig.addFilter("countByYearMonth", countByYearMonth);
  eleventyConfig.addFilter("countInYearMonth", countInYearMonth);
  // Sort posts by date descending regardless of pinned status
  eleventyConfig.addFilter("sortByDate", sortByDate);
  // Compute authorship statistics across collections
  eleventyConfig.addFilter("computeAuthorship", computeAuthorship);
  // Generate a chronological timeline array of recent writings
  eleventyConfig.addFilter("writingsTimeline", writingsTimeline);
  eleventyConfig.addFilter("mentionsOf", mentionsOf);

  // Render a string as markdown. Used by the sidebar partial so `sidebar.content:`
  // frontmatter can contain real markdown instead of raw HTML.
  eleventyConfig.addFilter("markdownify", function (str) {
    if (!str || typeof str !== "string" || !markdownLibrary) return "";
    return markdownLibrary.render(str);
  });
}
