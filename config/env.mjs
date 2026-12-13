// Build environment: production detection, the hidden-content policy and the
// directory the build publishes into.
import path from "path";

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

export function isVisibleContent(item, nowOrOptions = new Date()) {
  const isDate = nowOrOptions instanceof Date;
  const now = isDate ? nowOrOptions : (nowOrOptions?.now ?? new Date());
  const showHidden = isDate
    ? SHOW_HIDDEN_CONTENT
    : (nowOrOptions?.showHidden ?? SHOW_HIDDEN_CONTENT);
  return (
    !shouldHideContent(item, { showHidden }) &&
    (!item?.date || !(item.date > now))
  );
}

// Publish directory, resolved against the working directory the build runs in.
export const OUTPUT_ROOT = path.resolve("_site");
