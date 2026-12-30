// Nunjucks filters: curated lists, lists/numbers/strings, URL facets, and the
// reading-time and content-stat helpers.
import { buildAskCorpus } from "../utils/ask-corpus.mjs";
import { shouldHideContent } from "./env.mjs";
import { stripHtmlToText } from "./text.mjs";

// Tag list without the implicit `post` tag and the internal `hidden` tag.
export function filterTagList(tags) {
  return (tags || []).filter(
    (tag) =>
      [
        "all",
        "nav",
        "post",
        "posts",
        "snippets",
        "agent-skills",
        "prompts",
        "quotations",
        "now",
      ].indexOf(tag) === -1,
  );
}

export const parseHostname = (value) => {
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
};

// Helper for safe content access in Eleventy 3.x to avoid PrematureUseError
export const getSafeContent = (item) => {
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
};

// Splits a rendered note into its first image and its text, so the notes stream
// can show one picture beside the text. `more` counts the images left on the
// note's own page. A note that is only an image keeps it in the body.
export function splitNoteMedia(html) {
  const source = String(html ?? "");
  const media = [];
  const body = source.replace(
    /<figure\b[^>]*>(?:(?!<\/figure>)[\s\S])*?<img\b[\s\S]*?<\/figure>|<p>\s*(?:<picture\b[^>]*>(?:(?!<\/picture>)[\s\S])*<\/picture>|<img\b[^>]*>)\s*<\/p>/g,
    (block) => {
      media.push(block.replace(/\bsizes="[^"]*"/g, 'sizes="320px"'));
      return "";
    },
  );
  if (!media.length || !stripHtmlToText(body).trim()) {
    return { media: "", more: 0, body: source };
  }
  return { media: media[0], more: media.length - 1, body };
}

// Registers the filters above plus the plain inline filters.
export function registerFilters(eleventyConfig) {
  eleventyConfig.addFilter("cardForPost", (cards, slug) =>
    cards.find((card) => card.post === slug),
  );
  eleventyConfig.addFilter("absoluteUrl", (url, base) => {
    if (!url) return base;
    try {
      return new URL(url, base).toString();
    } catch (_) {
      return `${base}${url}`;
    }
  });

  // Curated data lists (bookmarks, projects, uses, quotes, now items, random facts):
  // an entry with `enabled: false` stays in the data file as a draft but never renders.
  // Entries without the flag, including plain strings, are enabled.
  eleventyConfig.addFilter("enabled", (items) =>
    Array.isArray(items)
      ? items.filter(
          (item) =>
            !(item && typeof item === "object" && item.enabled === false),
        )
      : items,
  );

  // /projects: the GitHub table lists the repos that are not already curated above.
  eleventyConfig.addFilter("excludeRepos", (repos, names = []) => {
    const curated = new Set(names.map((name) => name.toLowerCase()));
    return (repos || []).filter(
      (repo) => !curated.has((repo.repo_name || "").toLowerCase()),
    );
  });

  // agentcart (/ask/) retrieval corpus: public Markdown chunks + inverted index.
  eleventyConfig.addFilter("askCorpus", (items) =>
    JSON.stringify(buildAskCorpus(items)),
  );

  // Get the first `n` elements of a collection.
  eleventyConfig.addFilter("head", (array, n) => {
    if (!Array.isArray(array) || array.length === 0) {
      return [];
    }
    if (n < 0) {
      return array.slice(n);
    }

    return array.slice(0, n);
  });

  eleventyConfig.addFilter("filterTagList", filterTagList);

  // Sort tags by post count (descending)
  eleventyConfig.addFilter("sortTagsByCount", function (tagList, collections) {
    return tagList
      .map((tag) => ({
        name: tag,
        count: (collections[tag] || []).filter(
          (post) => !shouldHideContent(post),
        ).length,
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
  });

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

  eleventyConfig.addFilter("domainFromUrl", function (value) {
    return parseHostname(value);
  });

  eleventyConfig.addFilter("domainInitial", function (value) {
    const domain = parseHostname(value);
    return domain ? domain[0].toUpperCase() : "#";
  });

  eleventyConfig.addFilter("faviconUrl", function (value) {
    const domain = parseHostname(value);
    return domain ? `https://icons.duckduckgo.com/ip3/${domain}.ico` : null;
  });

  eleventyConfig.addFilter("truncate", function (str, length = 100) {
    if (!str || str.length <= length) return str;
    return str.substring(0, length) + "...";
  });

  // Note: 'uniq' and 'head' filters are already defined above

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
  eleventyConfig.addFilter("readingTime", function (content) {
    if (!content) return "1 min read";

    const text = stripHtmlToText(content);
    const wordCount = text
      .split(/\s+/)
      .filter((word) => word.length > 0).length;

    // Average reading speed: 200 words per minute
    const readingTimeMinutes = Math.ceil(wordCount / 200);

    if (readingTimeMinutes === 1) {
      return "1 min read";
    } else {
      return `${readingTimeMinutes} min read`;
    }
  });

  // Word count filter (returns raw number)
  eleventyConfig.addFilter("wordCount", function (content) {
    if (!content) return 0;
    const text = stripHtmlToText(content);
    return text.split(/\s+/).filter((word) => word.length > 0).length;
  });

  eleventyConfig.addFilter("plainText", function (content) {
    return stripHtmlToText(content);
  });

  eleventyConfig.addFilter("excerptWords", function (content, limit = 300) {
    const words = stripHtmlToText(content).split(/\s+/).filter(Boolean);
    const excerpt = words.slice(0, limit).join(" ");
    return words.length > limit ? `${excerpt}...` : excerpt;
  });

  eleventyConfig.addFilter("isoReadingDuration", function (content) {
    const words = stripHtmlToText(content).split(/\s+/).filter(Boolean).length;
    return `PT${Math.max(1, Math.ceil(words / 200))}M`;
  });

  // Safe content filter for use in templates
  eleventyConfig.addFilter("safeContent", getSafeContent);
  eleventyConfig.addFilter("splitNoteMedia", splitNoteMedia);

  // Sum word counts across a collection of posts (using templateContent)
  eleventyConfig.addFilter("sumWordCounts", function (posts) {
    if (!Array.isArray(posts)) return 0;
    return posts.reduce((total, post) => {
      const content = getSafeContent(post);
      const text = stripHtmlToText(content);
      return total + text.split(/\s+/).filter((w) => w.length > 0).length;
    }, 0);
  });

  // Local builds list hidden pages; published numbers should not count them.
  eleventyConfig.addFilter("withoutHidden", (items) =>
    (items || []).filter((item) => item.data?.hidden !== true),
  );

  // Group collection items by year, return { year: count } map.
  // Dates are UTC midnights: local getters move Jan 1 into the previous year.
  eleventyConfig.addFilter("countByYear", function (posts) {
    if (!Array.isArray(posts)) return {};
    const map = {};
    for (const post of posts) {
      const yr = new Date(post.date).getUTCFullYear().toString();
      map[yr] = (map[yr] || 0) + 1;
    }
    return map;
  });

  // Count posts in a given year+month (both strings like "2026", "2")
  // Year x month counts for a publishing heatmap: newest year first, Jan-Dec columns.
  eleventyConfig.addFilter("countByYearMonth", function (...lists) {
    const counts = {};
    for (const item of lists.flat()) {
      if (!item?.date) continue;
      const d = new Date(item.date);
      const yr = d.getUTCFullYear();
      counts[yr] ??= Array(12).fill(0);
      counts[yr][d.getUTCMonth()] += 1;
    }
    // Newest first, active years only: one backdated post would otherwise add
    // decades of blank rows.
    const rows = Object.keys(counts).sort((a, b) => b - a);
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
  });

  eleventyConfig.addFilter("countInYearMonth", function (posts, year, month) {
    if (!Array.isArray(posts)) return 0;
    return posts.filter((p) => {
      const d = new Date(p.date);
      return (
        d.getUTCFullYear().toString() === year &&
        (d.getUTCMonth() + 1).toString() === month
      );
    }).length;
  });

  // Sort posts by date descending regardless of pinned status
  eleventyConfig.addFilter("sortByDate", function (posts) {
    if (!Array.isArray(posts)) return posts;
    return [...posts].sort((a, b) => new Date(b.date) - new Date(a.date));
  });

  // Compute authorship statistics across collections
  eleventyConfig.addFilter(
    "computeAuthorship",
    function (posts, snippets, notes) {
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
    },
  );

  // Generate a chronological timeline array of recent writings
  eleventyConfig.addFilter(
    "writingsTimeline",
    function (posts, snippets, notes, limit = 15) {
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
    },
  );
}
