// Editorial shortcodes and the build-time chart shortcodes.
import { readFileSync } from "node:fs";
import { load } from "js-yaml";
import { chart } from "../utils/charts.mjs";
import { modelPrint, wrapCard } from "../utils/wrap-cards.mjs";
import { escapeHtml } from "./text.mjs";

import { renderVibeCat } from "./vibe-cat.mjs";

// ═══════════════════════════════════════════════════════════════════════════
// 📰 Editorial shortcodes — minimal set
//   {% wide %}      full-bleed scrollable wrapper for wide tables
//   {% callout %}   compact semantic note/warning/example/todo blocks
//   {% update %}    dated inline update blocks
//   {% define %}    inline term definition popovers
//   {% sidenote %}  editorial sidenotes, distinct from handwritten annotates
//   {% annotate %}  handwritten comment + squiggly arrow on highlighted text
//   {% wrap %}      a year-in-review card beside its text ({% wrap_card %}: card only)
// ═══════════════════════════════════════════════════════════════════════════

// The Markdown library is passed in so the paired shortcodes render their
// inner Markdown with the same settings as templates.
export function registerShortcodes(eleventyConfig, { markdownLibrary }) {
  eleventyConfig.addShortcode("modelPrint", modelPrint);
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

  // {% vibe_cat %}
  // Transparent LeChat braille animation with a reduced-motion static pose.
  eleventyConfig.addShortcode("vibe_cat", renderVibeCat);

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

  // {% wrap_card "2026", "commits" %}
  // One year-in-review card (utils/wrap-cards.mjs) from src/_data/wraps/<year>.yaml.
  // An unknown year or card throws, so a typo fails the build.
  const renderWrapCard = (year, id) => {
    const key = String(year).trim();
    if (!/^\d{4}$/.test(key)) throw new Error(`Bad wrap card year "${key}"`);
    const data = load(readFileSync(`src/_data/wraps/${key}.yaml`, "utf-8"));
    return wrapCard(data, String(id).trim());
  };
  const wrapFigure = (year, id) =>
    `<figure class="wrap-figure not-prose">${renderWrapCard(year, id)}</figure>`;
  eleventyConfig.addShortcode(
    "wrap_card",
    (year, id) => `\n\n${wrapFigure(year, id)}\n\n`,
  );

  // {% wrap "2026", "commits" %} markdown {% endwrap %}
  // The same card beside its text on wide screens. A heading that opens the
  // block stays first in the source, so on phones it sits above the card.
  eleventyConfig.addPairedShortcode("wrap", function (content, year, id) {
    const html = renderInnerMarkdown(content)
      .trim()
      .replace(/\n{2,}/g, "\n");
    const [head = ""] = html.match(/^<h([23])\b[\s\S]*?<\/h\1>/) || [];
    const body = html.slice(head.length).trim();
    return `\n\n<div class="wrap-row">${head}${wrapFigure(year, id)}<div class="wrap-text">${body}</div></div>\n\n`;
  });

  // {% benchmark_table "dataset-id" %}
  // Renders a data-backed local inference benchmark table from src/_data/benchmarks.yaml.
  let cachedBenchmarks = null;
  const getBenchmarksData = (ctx) => {
    if (ctx && ctx.benchmarks && typeof ctx.benchmarks === "object") {
      return ctx.benchmarks;
    }
    if (!cachedBenchmarks) {
      try {
        cachedBenchmarks =
          load(readFileSync("src/_data/benchmarks.yaml", "utf-8")) || {};
      } catch {
        cachedBenchmarks = {};
      }
    }
    return cachedBenchmarks;
  };

  eleventyConfig.addShortcode("benchmark_table", function (datasetId = "") {
    const id = String(datasetId || "").trim();
    const allDatasets = getBenchmarksData(this?.ctx);
    const dataset = allDatasets?.[id];
    if (!dataset || !Array.isArray(dataset.rows)) {
      return `<aside class="editorial-callout" data-kind="warning"><p class="editorial-callout-label">Benchmark dataset missing</p><div class="editorial-callout-body"><p>Unknown dataset: <code>${escapeHtml(id)}</code></p></div></aside>`;
    }

    const rows = dataset.rows;
    const engines = [
      ...new Set(rows.map((r) => r.engine).filter(Boolean)),
    ].sort();
    const quants = [
      ...new Set(rows.map((r) => r.quant).filter(Boolean)),
    ].sort();
    const hasVram = rows.some(
      (r) => typeof r.vram_gb === "number" && Number.isFinite(r.vram_gb),
    );

    const formatNum = (val, decimals = 0) => {
      if (typeof val !== "number" || !Number.isFinite(val)) return "—";
      return decimals > 0
        ? val.toFixed(decimals)
        : Math.round(val).toLocaleString("en-US");
    };

    const engineOptions = engines
      .map((e) => `<option value="${escapeHtml(e)}">${escapeHtml(e)}</option>`)
      .join("");
    const quantOptions = quants
      .map((q) => `<option value="${escapeHtml(q)}">${escapeHtml(q)}</option>`)
      .join("");

    const vramFilterHtml = hasVram
      ? `<label class="benchmark-filter-field">
          <span class="benchmark-filter-label">VRAM</span>
          <select class="benchmark-select" data-benchmark-filter="vram" aria-label="Filter by max VRAM">
            <option value="">Any</option>
            <option value="10">&le; 10 GB</option>
            <option value="12">&le; 12 GB</option>
          </select>
        </label>`
      : "";

    const rowsHtml = rows
      .map((row) => {
        const vramVal =
          typeof row.vram_gb === "number" && Number.isFinite(row.vram_gb)
            ? row.vram_gb
            : "";
        const ppVal =
          typeof row.pp_tps === "number" && Number.isFinite(row.pp_tps)
            ? row.pp_tps
            : "";
        const tgVal =
          typeof row.tg_tps === "number" && Number.isFinite(row.tg_tps)
            ? row.tg_tps
            : "";
        const cmd = row.command ? String(row.command).trim() : "";
        const cmdHtml = cmd
          ? `<button type="button" class="benchmark-copy-btn" data-copy-cmd="${escapeHtml(cmd)}" title="${escapeHtml(cmd)}" aria-label="Copy launch command for ${escapeHtml(row.model || "model")}">Copy cmd</button>`
          : `<span class="benchmark-dash">—</span>`;
        const notesHtml = row.notes
          ? `<span class="benchmark-note">${escapeHtml(row.notes)}</span>`
          : "";

        return `<tr data-benchmark-row data-engine="${escapeHtml(row.engine || "")}" data-quant="${escapeHtml(row.quant || "")}" data-vram="${escapeHtml(String(vramVal))}" data-pp="${escapeHtml(String(ppVal))}" data-tg="${escapeHtml(String(tgVal))}">
          <td class="benchmark-cell-model">
            <span class="benchmark-model-name">${escapeHtml(row.model || "")}</span>
            ${notesHtml}
          </td>
          <td>${escapeHtml(row.engine || "—")}</td>
          <td><code class="benchmark-quant">${escapeHtml(row.quant || "—")}</code></td>
          <td class="benchmark-num">${vramVal !== "" ? `${formatNum(vramVal, 1)} GB` : "—"}</td>
          <td class="benchmark-num">${ppVal !== "" ? formatNum(ppVal, 0) : "—"}</td>
          <td class="benchmark-num benchmark-num-strong">${tgVal !== "" ? formatNum(tgVal, 1) : "—"}</td>
          <td class="benchmark-num">${escapeHtml(row.context || "—")}</td>
          <td class="benchmark-cell-cmd">${cmdHtml}</td>
        </tr>`;
      })
      .join("\n");

    const kicker = dataset.hardware
      ? escapeHtml(dataset.hardware)
      : "Local Inference · Benchmarks";
    const titleHtml = dataset.title
      ? `<h3 class="benchmark-title">${escapeHtml(dataset.title)}</h3>`
      : "";
    const subtitleHtml = dataset.subtitle
      ? `<p class="benchmark-subtitle">${escapeHtml(dataset.subtitle)}</p>`
      : "";

    return `<section class="benchmark-table-wrap not-prose" data-benchmark-table="${escapeHtml(id)}">
  <header class="benchmark-header">
    <p class="benchmark-kicker">${kicker}</p>
    ${titleHtml}
    ${subtitleHtml}
  </header>
  <div class="benchmark-filters">
    <label class="benchmark-filter-field">
      <span class="benchmark-filter-label">Engine</span>
      <select class="benchmark-select" data-benchmark-filter="engine" aria-label="Filter by engine">
        <option value="">All engines</option>
        ${engineOptions}
      </select>
    </label>
    <label class="benchmark-filter-field">
      <span class="benchmark-filter-label">Quant</span>
      <select class="benchmark-select" data-benchmark-filter="quant" aria-label="Filter by quant">
        <option value="">All quants</option>
        ${quantOptions}
      </select>
    </label>
    ${vramFilterHtml}
    <span class="benchmark-count" data-benchmark-count>${rows.length} ${rows.length === 1 ? "run" : "runs"}</span>
  </div>
  <div class="benchmark-scroll">
    <table class="benchmark-table">
      <thead>
        <tr>
          <th scope="col">Model</th>
          <th scope="col">Engine</th>
          <th scope="col">Quant</th>
          <th scope="col" class="benchmark-num"><button type="button" class="benchmark-sort-btn" data-benchmark-sort="vram" aria-sort="none">VRAM</button></th>
          <th scope="col" class="benchmark-num"><button type="button" class="benchmark-sort-btn" data-benchmark-sort="pp" aria-sort="none">PP tok/s</button></th>
          <th scope="col" class="benchmark-num"><button type="button" class="benchmark-sort-btn" data-benchmark-sort="tg" aria-sort="none">TG tok/s</button></th>
          <th scope="col" class="benchmark-num">Context</th>
          <th scope="col">Command</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  </div>
  <p class="benchmark-empty hidden" data-benchmark-empty>No benchmark runs match the current filters.</p>
</section>
<script defer src="/static/js/benchmark-table.js"></script>`;
  });
}
