// Build environment: production detection, the hidden-content policy and the
// directory the build publishes into.
//
// Visibility is three distinct predicates, kept apart on purpose:
// - render:    emit HTML at all. In production, hidden (unless SHOW_HIDDEN)
//              and future-dated items render nothing. Locally they still
//              render so they can be previewed by URL.
// - list:      appear in collections/listings. Hidden (per SHOW_HIDDEN) and
//              future-dated items are never listed; public drafts are.
// - syndicate: appear in feeds. Hidden, draft, and future-dated items are
//              always out, regardless of the dev SHOW_HIDDEN policy.
import path from "path";

export const IS_PRODUCTION_BUILD =
  process.env.ELEVENTY_ENV === "production" ||
  process.env.CONTEXT === "production" ||
  process.env.NODE_ENV === "production";

export const SHOW_HIDDEN_CONTENT =
  process.env.SHOW_HIDDEN === "true" || !IS_PRODUCTION_BUILD;

function itemData(item) {
  return item?.data ?? item ?? {};
}

function toTime(value) {
  if (value == null) return NaN;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (typeof value === "string") return new Date(value).getTime();
  if (typeof value?.toMillis === "function") return value.toMillis();
  return new Date(value).getTime();
}

function itemTime(item) {
  return toTime(item?.date ?? itemData(item).date);
}

// Accepts a Date directly (legacy callers) or an options object.
function resolveOptions(nowOrOptions, defaults = {}) {
  const isDate = nowOrOptions instanceof Date;
  return {
    now: isDate
      ? nowOrOptions
      : (nowOrOptions?.now ?? defaults.now ?? new Date()),
    showHidden: isDate
      ? (defaults.showHidden ?? SHOW_HIDDEN_CONTENT)
      : (nowOrOptions?.showHidden ??
        defaults.showHidden ??
        SHOW_HIDDEN_CONTENT),
    isProduction: isDate
      ? (defaults.isProduction ?? IS_PRODUCTION_BUILD)
      : (nowOrOptions?.isProduction ??
        defaults.isProduction ??
        IS_PRODUCTION_BUILD),
  };
}

export function shouldHideContent(
  item,
  { showHidden = SHOW_HIDDEN_CONTENT } = {},
) {
  return item?.data?.hidden === true && !showHidden;
}

export function isFutureDated(item, nowOrOptions = new Date()) {
  const { now } = resolveOptions(nowOrOptions);
  const time = itemTime(item);
  return Number.isFinite(time) && time > toTime(now);
}

// Render predicate: may this item emit output in this build at all?
export function isRenderableContent(item, nowOrOptions) {
  const { now, showHidden, isProduction } = resolveOptions(nowOrOptions);
  if (shouldHideContent(item, { showHidden })) return false;
  if (isProduction && isFutureDated(item, now)) return false;
  return true;
}

// List predicate: may this item appear in collections and listings?
export function isVisibleContent(item, nowOrOptions = new Date()) {
  const { now, showHidden } = resolveOptions(nowOrOptions);
  return !shouldHideContent(item, { showHidden }) && !isFutureDated(item, now);
}

export const isListableContent = isVisibleContent;

// Syndicate predicate: may this item appear in feeds? Drafts are public on
// the writing index but never syndicated.
export function isSyndicatableContent(item, nowOrOptions = new Date()) {
  const { now } = resolveOptions(nowOrOptions);
  const time = itemTime(item);
  return (
    Boolean(item?.url) &&
    itemData(item).hidden !== true &&
    itemData(item).draft !== true &&
    Number.isFinite(time) &&
    time <= toTime(now)
  );
}

// The one sitemap lastmod rule, shared by the main sitemap and every child.
export function sitemapLastmod(item) {
  return itemData(item).updated || item?.date || itemData(item).date;
}

// Publish directory, resolved against the working directory the build runs in.
export const OUTPUT_ROOT = path.resolve("_site");
