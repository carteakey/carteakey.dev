import path from "node:path";
import { DateTime } from "luxon";

export const OUTPUT_ROOT = path.resolve("_site");

export const IS_PRODUCTION_BUILD =
  process.env.ELEVENTY_ENV === "production" ||
  process.env.CONTEXT === "production" ||
  process.env.NODE_ENV === "production";

export const SHOW_HIDDEN_CONTENT =
  process.env.SHOW_HIDDEN === "true" || !IS_PRODUCTION_BUILD;

export function shouldHideContent(
  item,
  { showHidden = SHOW_HIDDEN_CONTENT } = {},
) {
  return item?.data?.hidden === true && !showHidden;
}

export function isVisibleContent(item, now = new Date(), options = undefined) {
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

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const INTERNAL_TAGS = new Set([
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

export function filterTagList(tags) {
  return (tags || []).filter((tag) => !INTERNAL_TAGS.has(tag));
}
