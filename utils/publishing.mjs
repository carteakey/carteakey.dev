// Publishing rules for carteakey.dev: what a build is allowed to show, how a
// front matter date becomes a Luxon DateTime, and how feed text is flattened.
//
// These helpers used to live inline in `eleventy.config.mjs`, where the only way
// to exercise them was a full build. They are pure here: `SHOW_HIDDEN_CONTENT`
// arrives as an explicit `{ showHidden }` option instead of a module-level
// constant, so `test/publishing.test.mjs` can cover both the production and the
// dev behaviour of the same function. Visibility semantics are documented in
// `docs/POST_FRONTMATTER.md`.

import { DateTime } from "luxon";

// Tags that group content internally but must never surface as a tag page.
export const RESERVED_TAGS = Object.freeze([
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
 * `hidden: true` is dropped from listings in production, and kept in dev.
 * Takes the Eleventy data object (`item.data`), never the front matter alone.
 */
export function shouldHideContent(item, { showHidden = false } = {}) {
  return item?.data?.hidden === true && !showHidden;
}

/**
 * A page is visible when it is neither hidden in this environment nor dated in
 * the future. Content without a date is always visible.
 */
export function isVisibleContent(
  item,
  now = new Date(),
  { showHidden = false } = {},
) {
  if (shouldHideContent(item, { showHidden })) return false;
  return !item?.date || !(item.date > now);
}

/**
 * `true` when the post belongs in the featured slot: visible, not a draft
 * (drafts publish but never headline), and carrying `featured:`.
 */
export function isFeaturedContent(
  item,
  now = new Date(),
  { showHidden = false } = {},
) {
  return (
    isVisibleContent(item, now, { showHidden }) &&
    item?.data?.draft !== true &&
    Boolean(item?.data?.featured)
  );
}

/**
 * Featured order: explicit `featured.weight` (lowest wins), then `updated` or
 * `date` (newest wins). Returns a new array; the input is left alone.
 */
export function sortFeaturedPosts(
  posts,
  now = new Date(),
  { showHidden = false } = {},
) {
  return (Array.isArray(posts) ? posts : [])
    .filter((post) => isFeaturedContent(post, now, { showHidden }))
    .sort((a, b) => {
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
}

/**
 * The posts collection order: pinned first, then newest. Returns a new array.
 */
export function sortPosts(posts) {
  return (Array.isArray(posts) ? [...posts] : []).sort((a, b) => {
    const aPinned = a.data.pinned ? 1 : 0;
    const bPinned = b.data.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.date - a.date;
  });
}

// /now/archive/: date-shaped inputs only ever arrive as strings, JS Dates, or
// something with a usable toString(); Luxon parses the ISO form itself.
export function archiveDateTime(dateInput) {
  if (typeof dateInput === "string") {
    return DateTime.fromISO(dateInput);
  }
  if (dateInput instanceof Date) {
    return DateTime.fromJSDate(dateInput);
  }
  return DateTime.fromISO(dateInput.toString());
}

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
 * Eleventy hands dates over as Luxon DateTimes, JS Dates, ISO strings, or epoch
 * numbers, and filters need one representation. A JS Date whose UTC clock reads
 * midnight came from a date-only front matter value (`date: 2026-12-07`); it is
 * read as UTC so the calendar day cannot shift into the previous day.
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
 * Flatten rendered HTML into the plain text used for feed summaries and word
 * counts. Scripts and styles drop out entirely; remaining tags become spaces so
 * adjacent words do not fuse.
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

/** Strip the internal grouping tags. */
export function filterTagList(tags) {
  return (tags || []).filter((tag) => !RESERVED_TAGS.includes(tag));
}

/**
 * Every tag used by non-snippet content, in first-seen order, de-duplicated and
 * with the reserved tags removed. Hidden content contributes its tags only when
 * `showHidden` is set.
 */
export function collectTagList(items, { showHidden = false } = {}) {
  const tagSet = new Set();
  for (const item of Array.isArray(items) ? items : []) {
    if (item?.data?.tags?.includes("snippets")) continue;
    if (shouldHideContent(item, { showHidden })) continue;
    for (const tag of item?.data?.tags || []) {
      tagSet.add(tag);
    }
  }

  return filterTagList([...tagSet]);
}
