// Filters for the shared collection engine (components/collection-index.njk,
// configured per page in src/_data/collectionViews.yaml).
import { stripHtmlToText } from "./text.mjs";

const TYPE_LABELS = {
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

const bodyExcerpt = (item, limit = 400) => {
  try {
    return stripHtmlToText(item.original?.templateContent || "").slice(
      0,
      limit,
    );
  } catch {
    return "";
  }
};

export function buildCollectionSearchText(item) {
  return [
    item.title,
    item.summary,
    item.language,
    item.original?.data?.author,
    item.original?.data?.source,
    TYPE_LABELS[item.type] || item.type,
    ...(item.tags || []),
    bodyExcerpt(item),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[&<>"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function registerCollectionEngineFilters(eleventyConfig) {
  // Collection engine (components/collection-index.njk, configured per page in
  // src/_data/collectionViews.yaml).
  const collectionDate = (item, config) =>
    config.sort === "published" && item.original?.date
      ? item.original.date
      : item.date;

  eleventyConfig.addFilter("collectionItems", (feed, config) => {
    const types = [].concat(config.types || []);
    const items = (feed || []).filter((item) => types.includes(item.type));
    if (config.sort !== "published") return items;
    return [...items].sort(
      (a, b) =>
        (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
        collectionDate(b, config) - collectionDate(a, config),
    );
  });

  eleventyConfig.addFilter("collectionDate", collectionDate);

  // Groups for the list view: pinned first, then year or first letter.
  eleventyConfig.addFilter("collectionGroups", (items, config) => {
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
        [id, kind, label] = [
          `letter-${letter.toLowerCase()}`,
          "letter",
          letter,
        ];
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
  });

  // Title, summary, author/source, type, tags, and a 400-character body excerpt.
  // A page can render before an item's own content does (Eleventy then throws
  // on templateContent); those items are searchable by metadata only.
  eleventyConfig.addFilter("collectionSearchText", buildCollectionSearchText);

  eleventyConfig.addFilter(
    "collectionTypeLabel",
    (type) => TYPE_LABELS[type] || type,
  );

  eleventyConfig.addFilter(
    "collectionTypeCount",
    (items, type) => (items || []).filter((item) => item.type === type).length,
  );

  const VIEW_OPTIONS = {
    stream: { value: "stream", label: "Stream view", icon: "activity" },
    list: { value: "list", label: "List view", icon: "list" },
    grid: { value: "grid", label: "Wall view", icon: "grid" },
  };
  eleventyConfig.addFilter("viewToggleOptions", (views) =>
    (views || []).map((view) => VIEW_OPTIONS[view]),
  );
}
