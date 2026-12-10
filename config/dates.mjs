// Date parsing helpers and the date-formatting filters.
import { DateTime } from "luxon";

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

export function registerDateFilters(eleventyConfig) {
  // https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string
  eleventyConfig.addFilter("htmlDateString", (dateObj) => {
    const dateTime = dateTimeFromInput(dateObj, { zone: "utc" });
    return dateTime.isValid ? dateTime.toFormat("yyyy-LL-dd") : "";
  });

  eleventyConfig.addFilter("postDate", (dateObj) => {
    return DateTime.fromJSDate(dateObj).toLocaleString(DateTime.DATE_MED);
  });

  eleventyConfig.addFilter("formatDate", (dateObj) => {
    return DateTime.fromISO(dateObj).toFormat("MMM-yy");
  });

  eleventyConfig.addFilter("readableDate", (dateObj) => {
    const dateTime = dateTimeFromInput(dateObj);
    return dateTime.isValid ? dateTime.toFormat("MMM d, yyyy") : "";
  });
  eleventyConfig.addFilter("shortDate", (dateObj, format = "MMM d") => {
    const dateTime = dateTimeFromInput(dateObj);
    return dateTime.isValid ? dateTime.toFormat(format) : "";
  });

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

  eleventyConfig.addFilter("date", function (date, format) {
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
  });
}
