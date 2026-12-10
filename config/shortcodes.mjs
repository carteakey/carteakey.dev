import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { chart } from "../utils/charts.mjs";
import { escapeHtml } from "./helpers.mjs";

const DEVICES_DIR = path.resolve("src/devices");
const DEVICE_TAG_RE = /\{%-?\s*device\s+["']([^"']+)["']/g;
let deviceIndexCache = null;
const deviceMentionCache = new Map();

export function normalizeCalloutKind(kind) {
  const normalized = String(kind || "note")
    .trim()
    .toLowerCase();
  return ["note", "warning", "example", "todo", "aside"].includes(normalized)
    ? normalized
    : "note";
}

export function renderInnerMarkdown(markdownLibrary, content, env = {}) {
  if (!content || typeof content !== "string") return "";
  const trimmed = content.replace(/^\s*\n/, "").replace(/\n\s*$/, "");
  return markdownLibrary.render(trimmed, env);
}

export function renderWideShortcode(markdownLibrary, content) {
  const body = renderInnerMarkdown(markdownLibrary, content, {
    wideTable: true,
  });
  return `\n\n<div class="wide-wrap not-prose">\n${body}\n</div>\n\n`;
}

export function renderCalloutShortcode(
  markdownLibrary,
  content,
  kind = "note",
  title = "",
) {
  const normalizedKind = normalizeCalloutKind(kind);
  const safeTitle = title ? escapeHtml(title) : normalizedKind;
  const body = renderInnerMarkdown(markdownLibrary, content);
  return `\n\n<aside class="editorial-callout" data-kind="${normalizedKind}">\n<p class="editorial-callout-label">${safeTitle}</p>\n<div class="editorial-callout-body">${body}</div>\n</aside>\n\n`;
}

export function renderUpdateShortcode(
  markdownLibrary,
  content,
  date = "",
  title = "Update",
) {
  const safeDate = escapeHtml(date);
  const safeTitle = escapeHtml(title || "Update");
  const dateHtml = safeDate
    ? `<time datetime="${safeDate}">${safeDate}</time>`
    : "";
  const body = renderInnerMarkdown(markdownLibrary, content);
  return `\n\n<aside class="editorial-update">\n<p class="editorial-update-label"><span>${safeTitle}</span>${dateHtml}</p>\n<div class="editorial-update-body">${body}</div>\n</aside>\n\n`;
}

export function renderDefineShortcode(term = "", definition = "") {
  const safeTerm = escapeHtml(term);
  const safeDefinition = escapeHtml(definition);
  return `<span class="definition-popover" tabindex="0"><span class="definition-term">${safeTerm}</span><span class="definition-body" role="tooltip">${safeDefinition}</span></span>`;
}

export function renderSidenoteShortcode(content, note = "", side = "right") {
  const normalizedSide =
    String(side || "right")
      .trim()
      .toLowerCase() === "left"
      ? "left"
      : "right";
  const safeNote = escapeHtml(note || "");
  return `<span class="sidenote sidenote-${normalizedSide}"><span class="sidenote-anchor">${content}</span><span class="sidenote-body">${safeNote}</span></span>`;
}

export function renderAnnotateShortcode(content, comment, side = "right") {
  const safeComment = escapeHtml(comment || "");
  const normalizedSide = String(side || "right")
    .trim()
    .toLowerCase();
  const sideClass = normalizedSide === "left" ? "note-left" : "note-right";
  return `<span class="note ${sideClass}"><span class="note-target">${content}</span><span class="note-comment" aria-label="Note">${safeComment}</span></span>`;
}

export function loadDeviceIndex(loadYaml) {
  if (deviceIndexCache) return deviceIndexCache;
  const index = new Map();
  let files = [];
  try {
    files = readdirSync(DEVICES_DIR).filter((f) => f.endsWith(".md"));
  } catch {
    /* no devices dir yet */
  }
  for (const file of files) {
    const fm = readFileSync(path.join(DEVICES_DIR, file), "utf8").match(
      /^---\r?\n([\s\S]*?)\r?\n---/,
    );
    const data = (fm && loadYaml(fm[1])) || {};
    index.set(file.replace(/\.md$/, ""), {
      name: data.title || file,
      emoji: data.emoji || "",
    });
  }
  return (deviceIndexCache = index);
}

export function deviceSlugsIn(inputPath) {
  if (!deviceMentionCache.has(inputPath)) {
    let slugs = new Set();
    if (/\.(md|njk|html)$/.test(inputPath)) {
      try {
        slugs = new Set(
          [...readFileSync(inputPath, "utf8").matchAll(DEVICE_TAG_RE)].map(
            (m) => m[1],
          ),
        );
      } catch {
        /* unreadable (virtual) template */
      }
    }
    deviceMentionCache.set(inputPath, slugs);
  }
  return deviceMentionCache.get(inputPath);
}

export function resetDeviceCaches() {
  deviceIndexCache = null;
  deviceMentionCache.clear();
}

export function registerShortcodes(
  eleventyConfig,
  { markdownLibrary, loadYaml },
) {
  // ═══════════════════════════════════════════════════════════════════════════
  // 📰 Editorial shortcodes — minimal set
  //   {% wide %}      full-bleed scrollable wrapper for wide tables
  //   {% callout %}   compact semantic note/warning/example/todo blocks
  //   {% update %}    dated inline update blocks
  //   {% define %}    inline term definition popovers
  //   {% sidenote %}  editorial sidenotes, distinct from handwritten annotates
  //   {% annotate %}  handwritten comment + squiggly arrow on highlighted text
  // ═══════════════════════════════════════════════════════════════════════════

  // {% wide %} markdown table (or anything wide) {% endwide %}
  // Breaks out of article container; horizontally scrollable on mobile.
  eleventyConfig.addPairedShortcode("wide", function (content) {
    return renderWideShortcode(markdownLibrary, content);
  });

  // {% callout "note", "Optional title" %} markdown {% endcallout %}
  eleventyConfig.addPairedShortcode(
    "callout",
    function (content, kind = "note", title = "") {
      return renderCalloutShortcode(markdownLibrary, content, kind, title);
    },
  );

  // {% update "2026-04-30", "Optional title" %} markdown {% endupdate %}
  eleventyConfig.addPairedShortcode(
    "update",
    function (content, date = "", title = "Update") {
      return renderUpdateShortcode(markdownLibrary, content, date, title);
    },
  );

  // {% define "term", "Short definition" %}
  eleventyConfig.addShortcode("define", renderDefineShortcode);

  // {% sidenote "Short note" %}anchor text{% endsidenote %}
  eleventyConfig.addPairedShortcode("sidenote", renderSidenoteShortcode);

  // {% annotate "handwritten comment here" %}phrase to highlight{% endannotate %}
  // Renders highlighted text with a Caveat-font note and squiggly arrow.
  eleventyConfig.addPairedShortcode("annotate", renderAnnotateShortcode);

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

  // ── Devices: linkable entities (src/devices/<slug>.md) ─────────────────────
  // {% device "yeti-cachy" %} links to /devices/yeti-cachy/ with its emoji + name;
  // {% device "yeti-cachy", "label" %} overrides the text. An unknown slug fails the
  // build so a typo can't ship a dead link. The device page lists every post/note
  // that uses the shortcode via the `mentionsOf` filter.
  eleventyConfig.on("eleventy.before", resetDeviceCaches);
  eleventyConfig.addShortcode("device", function (slug, label) {
    const device = loadDeviceIndex(loadYaml).get(slug);
    if (!device)
      throw new Error(`{% device "${slug}" %}: no src/devices/${slug}.md`);
    const text = label
      ? escapeHtml(label)
      : `${device.emoji ? `${device.emoji} ` : ""}${escapeHtml(device.name)}`;
    return `<a class="device-link" href="/devices/${slug}/">${text}</a>`;
  });
}
