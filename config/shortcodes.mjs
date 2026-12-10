// Editorial shortcodes and the build-time chart shortcodes.
import { chart } from "../utils/charts.mjs";
import { escapeHtml } from "./text.mjs";

// ═══════════════════════════════════════════════════════════════════════════
// 📰 Editorial shortcodes — minimal set
//   {% wide %}      full-bleed scrollable wrapper for wide tables
//   {% callout %}   compact semantic note/warning/example/todo blocks
//   {% update %}    dated inline update blocks
//   {% define %}    inline term definition popovers
//   {% sidenote %}  editorial sidenotes, distinct from handwritten annotates
//   {% annotate %}  handwritten comment + squiggly arrow on highlighted text
// ═══════════════════════════════════════════════════════════════════════════

// The Markdown library is passed in so the paired shortcodes render their
// inner Markdown with the same settings as templates.
export function registerShortcodes(eleventyConfig, { markdownLibrary }) {
  const normalizeCalloutKind = (kind) => {
    const normalized = String(kind || "note")
      .trim()
      .toLowerCase();
    return ["note", "warning", "example", "todo", "aside"].includes(normalized)
      ? normalized
      : "note";
  };

  const renderInnerMarkdown = (content, env = {}) => {
    if (!content || typeof content !== "string") return "";
    const trimmed = content.replace(/^\s*\n/, "").replace(/\n\s*$/, "");
    return markdownLibrary.render(trimmed, env);
  };

  // {% wide %} markdown table (or anything wide) {% endwide %}
  // Breaks out of article container; horizontally scrollable on mobile.
  eleventyConfig.addPairedShortcode("wide", function (content) {
    const body = renderInnerMarkdown(content, { wideTable: true });
    return `\n\n<div class="wide-wrap not-prose">\n${body}\n</div>\n\n`;
  });

  // {% callout "note", "Optional title" %} markdown {% endcallout %}
  eleventyConfig.addPairedShortcode(
    "callout",
    function (content, kind = "note", title = "") {
      const normalizedKind = normalizeCalloutKind(kind);
      const safeTitle = title ? escapeHtml(title) : normalizedKind;
      const body = renderInnerMarkdown(content);
      return `\n\n<aside class="editorial-callout" data-kind="${normalizedKind}">\n<p class="editorial-callout-label">${safeTitle}</p>\n<div class="editorial-callout-body">${body}</div>\n</aside>\n\n`;
    },
  );

  // {% update "2026-04-30", "Optional title" %} markdown {% endupdate %}
  eleventyConfig.addPairedShortcode(
    "update",
    function (content, date = "", title = "Update") {
      const safeDate = escapeHtml(date);
      const safeTitle = escapeHtml(title || "Update");
      const dateHtml = safeDate
        ? `<time datetime="${safeDate}">${safeDate}</time>`
        : "";
      const body = renderInnerMarkdown(content);
      return `\n\n<aside class="editorial-update">\n<p class="editorial-update-label"><span>${safeTitle}</span>${dateHtml}</p>\n<div class="editorial-update-body">${body}</div>\n</aside>\n\n`;
    },
  );

  // {% define "term", "Short definition" %}
  eleventyConfig.addShortcode("define", function (term = "", definition = "") {
    const safeTerm = escapeHtml(term);
    const safeDefinition = escapeHtml(definition);
    return `<span class="definition-popover" tabindex="0"><span class="definition-term">${safeTerm}</span><span class="definition-body" role="tooltip">${safeDefinition}</span></span>`;
  });

  // {% sidenote "Short note" %}anchor text{% endsidenote %}
  eleventyConfig.addPairedShortcode(
    "sidenote",
    function (content, note = "", side = "right") {
      const normalizedSide =
        String(side || "right")
          .trim()
          .toLowerCase() === "left"
          ? "left"
          : "right";
      const safeNote = escapeHtml(note || "");
      return `<span class="sidenote sidenote-${normalizedSide}"><span class="sidenote-anchor">${content}</span><span class="sidenote-body">${safeNote}</span></span>`;
    },
  );

  // {% annotate "handwritten comment here" %}phrase to highlight{% endannotate %}
  // Renders highlighted text with a Caveat-font note and squiggly arrow.
  eleventyConfig.addPairedShortcode(
    "annotate",
    function (content, comment, side = "right") {
      const safeComment = escapeHtml(comment || "");
      const normalizedSide = String(side || "right")
        .trim()
        .toLowerCase();
      const sideClass = normalizedSide === "left" ? "note-left" : "note-right";
      return `<span class="note ${sideClass}"><span class="note-target">${content}</span><span class="note-comment" aria-label="Note">${safeComment}</span></span>`;
    },
  );

  // {% chart { type: "line", data: rows, x: "month", y: "plays", ... } %}
  // Build-time SVG charts (utils/charts.mjs, docs/BLOG_POST_FEATURES.md).
  eleventyConfig.addShortcode("chart", (opts = {}) => chart(opts));
  // Same renderer as a function, for markup passed into macros (stat tile sparklines).
  eleventyConfig.addNunjucksGlobal("chartSvg", (opts = {}) => chart(opts));

  // {% progression_chart { kicker: "...", title: "...", points: [...] } %}
  // Kept for existing posts: the "steps" chart type with the same options.
  eleventyConfig.addShortcode("progression_chart", (opts = {}) =>
    chart({ ...opts, type: "steps" }),
  );
}
