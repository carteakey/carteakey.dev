import { DateTime } from "luxon";

// Reserved tags excluded from public tag lists.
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

export function shouldHideContent(item, { showHidden = false } = {}) {
  return item?.data?.hidden === true && !showHidden;
}

export function isVisibleContent(item, now = new Date(), { showHidden = false } = {}) {
  return (
    !shouldHideContent(item, { showHidden }) && (!item?.date || !(item.date > now))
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

export function collectTagList(items, { showHidden = false } = {}) {
  const tagSet = new Set();
  (items || [])
    .filter((item) => !item.data?.tags?.includes("snippets"))
    .filter((item) => !shouldHideContent(item, { showHidden }))
    .forEach((item) => {
      (item.data?.tags || []).forEach((tag) => tagSet.add(tag));
    });

  return filterTagList([...tagSet]);
}

export function sortPosts(posts) {
  return [...posts].sort((a, b) => {
    const aPinned = a.data?.pinned ? 1 : 0;
    const bPinned = b.data?.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.date - a.date;
  });
}

export function selectFeaturedPost(posts) {
  const eligible = (posts || []).filter(
    (post) => post.data?.draft !== true && post.data?.featured,
  );

  eligible.sort((a, b) => {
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

  return eligible[0] || null;
}
