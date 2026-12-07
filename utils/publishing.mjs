// Pure publishing helpers extracted from eleventy.config.mjs so the site's
// visibility, date, and feed-text rules can be unit tested (node:test) without
// an Eleventy build. Everything here is side-effect free: helpers that depend
// on the environment (hidden content) take it as an explicit option.
//
// Visibility semantics are documented in docs/POST_FRONTMATTER.md:
//   - hidden: true hides an item in production builds only; SHOW_HIDDEN=true
//     (or any non-production build) shows hidden items again.
//   - draft: true still publishes; drafts stay visible everywhere.
import { DateTime } from "luxon";

// Tags that are plumbing for Eleventy collections, never user-facing tags.
const RESERVED_TAGS = [
  "all",
  "nav",
  "post",
  "posts",
  "snippets",
  "agent-skills",
  "prompts",
  "quotations",
  "now",
];

export function shouldHideContent(item, options = {}) {
  return item?.data?.hidden === true && !options.showHidden;
}

export function isVisibleContent(item, now = new Date(), options = {}) {
  return (
    !shouldHideContent(item, options) && (!item?.date || !(item.date > now))
  );
}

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

export function filterTagList(tags) {
  return (tags || []).filter((tag) => RESERVED_TAGS.indexOf(tag) === -1);
}

// Collects the user-facing tag set from a list of collection items:
// snippet-tagged items are excluded, and hidden items follow the showHidden
// option (production builds hide them). Mirrors the tagList collection.
export function collectTagList(items, { showHidden = false } = {}) {
  const tagSet = new Set();
  items
    .filter((item) => !item.data.tags?.includes("snippets"))
    .filter((item) => !shouldHideContent(item, { showHidden }))
    .forEach((item) => {
      (item.data.tags || []).forEach((tag) => tagSet.add(tag));
    });

  return filterTagList([...tagSet]);
}

// Orders posts for the archive: pinned posts first, then newest first.
// Mirrors the posts collection. Returns a new array; input is untouched.
export function sortPosts(posts) {
  return [...posts].sort((a, b) => {
    const aPinned = a.data.pinned ? 1 : 0;
    const bPinned = b.data.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.date - a.date;
  });
}
