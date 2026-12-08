import { DateTime } from "luxon";

const RESERVED_TAGS = new Set([
  "all",
  "nav",
  "post",
  "posts",
  "snippets",
  "agent-skills",
  "prompts",
  "quotations",
  "now",
]);

/**
 * Return true when an item has `hidden: true` and hidden content is disabled.
 */
export function shouldHideContent(item, { showHidden = false } = {}) {
  return item?.data?.hidden === true && !showHidden;
}

/**
 * Return true when an item is visible at `now` (not hidden and not future-dated).
 */
export function isVisibleContent(
  item,
  { now = new Date(), showHidden = false } = {},
) {
  return (
    !shouldHideContent(item, { showHidden }) &&
    (!item?.date || !(item.date > now))
  );
}

/**
 * Parse a `/now/` archive date input into a Luxon DateTime.
 */
export function archiveDateTime(dateInput) {
  if (typeof dateInput === "string") {
    return DateTime.fromISO(dateInput);
  }
  if (dateInput instanceof Date) {
    return DateTime.fromJSDate(dateInput);
  }
  return DateTime.fromISO(dateInput.toString());
}

/**
 * Format a `/now/` archive date input as a `yyyy-MM-dd` URL segment.
 */
export function archiveDateSegment(dateInput) {
  if (typeof dateInput === "string") {
    return dateInput;
  }
  if (dateInput instanceof Date) {
    return DateTime.fromJSDate(dateInput).toFormat("yyyy-MM-dd");
  }
  return dateInput.toString();
}

/**
 * Normalize a DateTime, JS Date, ISO/date string, or epoch ms into a Luxon DateTime.
 * Midnight-UTC JS Dates are interpreted in UTC so date-only frontmatter keeps its calendar day.
 */
export function dateTimeFromInput(dateInput, options = {}) {
  if (dateInput instanceof DateTime) {
    return dateInput;
  }
  if (dateInput instanceof Date) {
    const isUtcDateOnly =
      !options.zone &&
      dateInput.getUTCHours() === 0 &&
      dateInput.getUTCMinutes() === 0 &&
      dateInput.getUTCSeconds() === 0 &&
      dateInput.getUTCMilliseconds() === 0;
    if (isUtcDateOnly) {
      return DateTime.fromJSDate(dateInput, { zone: "utc" });
    }
    return DateTime.fromJSDate(dateInput, options);
  }
  if (typeof dateInput === "string") {
    const parsed = DateTime.fromISO(dateInput, options);
    if (parsed.isValid) {
      return parsed;
    }

    return DateTime.fromJSDate(new Date(dateInput), options);
  }
  if (typeof dateInput === "number") {
    return DateTime.fromMillis(dateInput, options);
  }

  return DateTime.invalid("invalid input");
}

/**
 * Strip script/style blocks and HTML tags, decode common entities, and collapse whitespace.
 */
export function stripHtmlToText(content = "") {
  return String(content)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Remove internal collection/routing tags from a tag array.
 */
export function filterTagList(tags) {
  return (tags || []).filter((tag) => !RESERVED_TAGS.has(tag));
}

/**
 * Collect unique public tags across items, excluding snippet items and hidden items.
 */
export function collectTagList(items, { showHidden = false } = {}) {
  const tagSet = new Set();
  (items || [])
    .filter((item) => !item?.data?.tags?.includes("snippets"))
    .filter((item) => !shouldHideContent(item, { showHidden }))
    .forEach((item) => {
      (item?.data?.tags || []).forEach((tag) => tagSet.add(tag));
    });

  return filterTagList([...tagSet]);
}

/**
 * Sort posts with pinned posts first, then newest first by `date`.
 */
export function sortPosts(posts) {
  return [...(posts || [])].sort((a, b) => {
    const aPinned = a?.data?.pinned ? 1 : 0;
    const bPinned = b?.data?.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.date - a.date;
  });
}

/**
 * Pick the featured post: visible, non-draft, truthy `featured`, sorted by weight then newest updated/date.
 */
export function selectFeaturedPost(
  posts,
  { now = new Date(), showHidden = false } = {},
) {
  const candidates = (posts || []).filter(
    (post) =>
      isVisibleContent(post, { now, showHidden }) &&
      post?.data?.draft !== true &&
      post?.data?.featured,
  );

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
