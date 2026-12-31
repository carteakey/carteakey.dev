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
  // Highlighted text with a handwritten note. two-column.mjs moves the note to the
  // end of its paragraph, so it can sit in the margin or under the text.
  eleventyConfig.addPairedShortcode("annotate", function (content, comment) {
    const safeComment = escapeHtml(comment || "");
    return `<span class="note"><span class="note-target">${content}</span><span class="note-comment" aria-label="Note">${safeComment}</span></span>`;
  });

  // {% vibe_cat %}
  // Transparent LeChat braille animation with a reduced-motion static pose.
  eleventyConfig.addShortcode("vibe_cat", renderVibeCat);

  // {% chart { type: "line", data: rows, x: "month", y: "plays", ... } %}
  // Build-time SVG charts (utils/charts.mjs, docs/BLOG_POST_FEATURES.md).
  eleventyConfig.addShortcode("chart", (opts = {}) => chart(opts));
  // Same renderer as a function, for markup passed into macros (stat tile sparklines).
  eleventyConfig.addNunjucksGlobal("chartSvg", (opts = {}) => chart(opts));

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

  // {% shootoutCard %} — wide printed-paper HTML comparison matrix (engines as
  // columns, metrics as rows) using the site's real loaded fonts.
  eleventyConfig.addShortcode("shootoutCard", function (mode = "inline") {
    const engines = [
      {
        name: "Basalt-Ada",
        sub: "v0.12.0-ada.2 · fp8 hostkv",
        tag: "Fastest (text)",
        badge: "fast",
        decode: "108.8",
        greedy: "110.7",
        decode120k: "96.8–107.6 (8/8)",
        prefill: "2,458 / 2,578",
        switch16k: "0.23 s (28.5×)",
        load: "24.3 s",
        wall1k: "33.5 s",
        vision: "off (1.04–1.49 s*)",
        kld: "0.0240",
        top1: "93.8%",
        ppl: "+0.32%",
        weights: "MXFP4 + MXFP8",
        kv: "128K fp8 (host)",
        ssd: "0 GiB · 5.8 GiB free",
      },
      {
        name: "NimbleChonk",
        sub: "v1.2.5 + PRs · 100% RAM",
        tag: "Best balance",
        badge: "hi",
        decode: "104.2",
        greedy: "101.6",
        decode120k: "87.1 (8/8)",
        prefill: "1,735 / 2,109",
        switch16k: "0.43 s¶ (22×)",
        load: "86.1 s",
        wall1k: "95.7 s",
        vision: "5.21 s (GPU)",
        kld: "0.0077",
        top1: "96.5%",
        ppl: "-0.21%",
        weights: "MXFP4 (MXFP8 GDP)",
        kv: "128K fp8 (VRAM)",
        ssd: "0 GiB · 16.9 GiB free",
      },
      {
        name: "Strata ncx",
        sub: "v0.2.44 + v0.2.47 ports",
        tag: "",
        badge: "",
        decode: "74.3",
        greedy: "79.4",
        decode120k: "70–73 (8/8)‖",
        prefill: "2,032 / 1,880‖",
        switch16k: "0.29 s (26.4×)",
        load: "54.5 s",
        wall1k: "68.0 s",
        vision: "2.17 s (GPU)",
        kld: "0.0421‡",
        top1: "92.8%‡",
        ppl: "+2.7%‡",
        weights: "IQ3_S (3-bit)",
        kv: "128K q8_0",
        ssd: "0 GiB · 16.2 GiB free",
      },
      {
        name: "chonk.cpp",
        sub: "v2.1.0 · MegaChonk",
        tag: "Cleanest",
        badge: "clean",
        decode: "~49.0",
        greedy: "~49.0",
        decode120k: "43.1 (8/8)",
        prefill: "~1,150 / 701",
        switch16k: "-",
        load: "~30.0 s",
        wall1k: "50.4 s",
        vision: "CPU (~5 s)§",
        kld: "0.0033",
        top1: "98.1%",
        ppl: "-",
        weights: "MXFP4 (GGUF)",
        kv: "128K q8_0",
        ssd: "0 GiB · ~7 GiB free",
      },
      {
        name: "llama.cpp",
        sub: "e5d71b5 · Dec 18 2K ref",
        tag: "",
        badge: "",
        decode: "19.4†",
        greedy: "5.9–9.9 (CPU)",
        decode120k: "-",
        prefill: "18.7†",
        switch16k: "-",
        load: "25.6 s",
        wall1k: "~77 s",
        vision: "-",
        kld: "0.0000",
        top1: "100.0%",
        ppl: "4.7030",
        weights: "MXFP4 (GGUF)",
        kv: "2K f16 (ref)",
        ssd: "0 GiB",
      },
    ];

    const groups = [
      {
        title: "Speed & Latency",
        rows: [
          {
            key: "decode",
            label: "Matched decode (T=1.0)",
            unit: "t/s",
            cls: "sc-hero-val",
          },
          { key: "greedy", label: "Matched greedy (T=0)", unit: "t/s" },
          { key: "decode120k", label: "120K–122K decode", unit: "t/s" },
          { key: "prefill", label: "18K / 120K prefill", unit: "t/s" },
          { key: "switch16k", label: "16K chat switchback", unit: "" },
          { key: "load", label: "Cold load", unit: "" },
          { key: "wall1k", label: "1K wall time", unit: "" },
          { key: "vision", label: "Vision (1288×728)", unit: "" },
        ],
      },
      {
        title: "Quality vs llama.cpp f16 KV",
        rows: [
          { key: "kld", label: "Mean KLD", unit: "4,088 pos", cls: "sc-kld" },
          { key: "top1", label: "Top-1 agreement", unit: "" },
          { key: "ppl", label: "PPL vs 4.7030", unit: "" },
        ],
      },
      {
        title: "Setup & Footprint (64 GB RAM)",
        rows: [
          { key: "weights", label: "Weights", unit: "" },
          { key: "kv", label: "Context & KV", unit: "" },
          { key: "ssd", label: "SSD spill · RAM left", unit: "" },
        ],
      },
    ];

    const headCols = engines
      .map(
        (e) =>
          `<th scope="col" class="${e.badge === "hi" ? "sc-hi" : ""}">` +
          (e.tag
            ? `<span class="sc-tag sc-tag-${e.badge}">${escapeHtml(e.tag)}</span>`
            : `<span class="sc-tag sc-tag-empty">·</span>`) +
          `<span class="sc-eng-name">${escapeHtml(e.name)}</span>` +
          `<span class="sc-eng-sub">${escapeHtml(e.sub)}</span>` +
          `</th>`,
      )
      .join("");

    const colSpan = engines.length + 1;
    const bodyRows = groups
      .map((g) => {
        const headerRow = `<tr class="sc-group-row"><th colspan="${colSpan}" scope="colgroup">${escapeHtml(g.title)}</th></tr>`;
        const dataRows = g.rows
          .map((m) => {
            const cells = engines
              .map((e) => {
                const raw = e[m.key];
                const val = escapeHtml(raw);
                const classes = [
                  e.badge === "hi" ? "sc-hi" : "",
                  m.cls || "",
                  m.key === "kld" && (e.kld === "0.0033" || e.kld === "0.0077")
                    ? "sc-good"
                    : "",
                  raw === "-" ? "sc-muted" : "",
                  raw === "to run" ? "sc-todo" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                return `<td class="${classes}">${val}</td>`;
              })
              .join("");
            const unitHtml = m.unit
              ? ` <span class="sc-unit">${escapeHtml(m.unit)}</span>`
              : "";
            return `<tr><th scope="row">${escapeHtml(m.label)}${unitHtml}</th>${cells}</tr>`;
          })
          .join("");
        return headerRow + dataRows;
      })
      .join("");

    const wrapClass =
      mode === "standalone"
        ? "shootout-card shootout-card-standalone not-prose"
        : "shootout-card not-prose";
    return `<section class="${wrapClass}" aria-label="NemoChonk 95B engine shootout comparison matrix">
  <header class="sc-top">
    <div class="sc-kicker-row">
      <span class="sc-brand">L3MS</span>
      <span class="sc-kicker">ENGINE SHOOTOUT · MISTRAL 5 NANO (95B-A7B)</span>
      <span class="sc-date">31 DEC 2026</span>
    </div>
    <div class="sc-title-row">
      <h2 class="sc-title">NemoChonk 95B across five engines</h2>
      <p class="sc-hw">RTX 4070 12 GB (sm_89) · i5-12600K (AVX-VNNI) · 64 GB DDR5-5200</p>
    </div>
  </header>
  <div class="sc-scroll">
    <table class="sc-table">
      <thead>
        <tr>
          <th scope="col" class="sc-metric-col">Metric</th>
          ${headCols}
        </tr>
      </thead>
      <tbody>
        ${bodyRows}
      </tbody>
    </table>
  </div>
  <footer class="sc-foot">
    <div class="sc-notes">
      <span>*Basalt-Ada 108.8 / 110.7 t/s runs are text-only (52+ GiB RAM needed; even 0.9 GiB SSD spill drops decode to 86.0 / 87.7 t/s). Enabling dynamic vision forces 3.1–3.5 GiB onto SSD on 64 GB RAM and drops decode to 75.0–77.5 t/s (1.04–1.49 s ViT encode). 120K decode: 96.8 t/s on fp8 hostkv, 107.6 on int8 hostkv, 104.5 on int8 GPU KV.</span>
      <span>¶NimbleChonk restores a 16K chat in 0.43 s (47 ms restore, 110 MiB/chat, zero SSD wear) when --disk-cache-dir points to /dev/shm tmpfs and Turn 1 ends cleanly (EOS). With --no-disk-spillover (or truncated turns), switching back re-ingests in 8.51 s.</span>
      <span>‡Strata IQ3_S KLD (0.0421, +2.7% PPL) was scored on top-64 logprobs over 4,094 positions (quant loss, not engine loss); all MXFP4 rows are full 262,144-vocab KLD over 4,088 positions. ‖Strata long-context row measured at 116K.</span>
      <span>§MegaChonk moved from ~2.2 s on-demand GPU vision to ~5 s CPU vision (512px) after a 3-image 72K VRAM OOM. †llama.cpp is an older Dec 18 (e5d71b5) 2K baseline (19.4 t/s with GPU expert cache, 5.9–9.9 CPU-only); newer mainline builds were not retested after reclaiming the 50 GiB GGUF shards.</span>
    </div>
    <span class="sc-site">carteakey.dev</span>
  </footer>
</section>`;
  });
}
