#!/usr/bin/env node
// Advisory PR report formatter for carteakey/aidar (#153).
// Maps changed src/posts/** and src/notes/** markdown files to their built
// HTML under _site/, runs `aidar --output json analyze`, and formats a sticky
// PR comment (marked with <!-- aidar-advisory-report -->).
//
// Always exits 0 on aidar scores so the check stays strictly advisory.
import { execFileSync } from "node:child_process";
import { accessSync, constants } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { load } from "js-yaml";

export const COMMENT_MARKER = "<!-- aidar-advisory-report -->";
const TOP_PATTERNS_INLINE = 5;

function exists(filePath) {
  try {
    accessSync(filePath, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

function parseArgs(argv) {
  const opts = {
    aidarBin: "aidar",
    aidarSha: "",
    htmlRoot: "_site",
    out: "",
    filesFrom: "",
    evalFallback: false,
    files: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--aidar-bin") opts.aidarBin = argv[++i] ?? opts.aidarBin;
    else if (arg === "--aidar-sha") opts.aidarSha = argv[++i] ?? "";
    else if (arg === "--html-root") opts.htmlRoot = argv[++i] ?? opts.htmlRoot;
    else if (arg === "--out") opts.out = argv[++i] ?? "";
    else if (arg === "--files-from") opts.filesFrom = argv[++i] ?? "";
    else if (arg === "--files") {
      const raw = argv[++i] ?? "";
      for (const item of raw.split(/[\s,]+/)) {
        if (item.trim()) opts.files.push(item.trim());
      }
    } else if (arg === "--eval-fallback") {
      opts.evalFallback = true;
    } else if (!arg.startsWith("-")) {
      opts.files.push(arg);
    }
  }
  return opts;
}

export function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return { data: {}, body: text };
  let data = {};
  try {
    data = load(match[1]) || {};
  } catch {
    data = {};
  }
  return { data, body: text.slice(match[0].length) };
}

export function countProseEmDashes(body) {
  const prose = body
    .replace(/```[\s\S]*?```/g, "")
    .replace(/~~~[\s\S]*?~~~/g, "")
    .replace(/`[^`\n]*`/g, "");
  return (prose.match(/—/g) || []).length;
}

export function isTemplateOrMeta(relPath) {
  const base = path.basename(relPath);
  return (
    base.startsWith("_") ||
    base === "README.md" ||
    relPath.toLowerCase().includes("template")
  );
}

export function resolveBuiltHtml(relPath, data, htmlRoot) {
  if (data.permalink === false) {
    return { htmlPath: null, skipReason: "permalink is false" };
  }

  const permalink =
    typeof data.permalink === "string" ? data.permalink.trim() : "";
  if (permalink && !permalink.includes("{{") && !permalink.includes("{%")) {
    const clean = permalink.replace(/^\/+|\/+$/g, "");
    const relOut = !clean
      ? "index.html"
      : /\.(?:html|htm)$/i.test(clean)
        ? clean
        : `${clean}/index.html`;
    const candidate = path.join(htmlRoot, relOut);
    return exists(candidate)
      ? { htmlPath: candidate, skipReason: null }
      : { htmlPath: null, skipReason: `built HTML not found at ${candidate}` };
  }

  const norm = relPath.replace(/\\/g, "/").replace(/^\.\//, "");
  let outPrefix = null;
  let inner = null;
  if (norm.startsWith("src/posts/")) {
    outPrefix = "blog";
    inner = norm.slice("src/posts/".length);
  } else if (norm.startsWith("src/notes/")) {
    outPrefix = "notes";
    inner = norm.slice("src/notes/".length);
  } else {
    return { htmlPath: null, skipReason: "not under src/posts or src/notes" };
  }

  const innerDir = path.posix.dirname(inner);
  const stem = path.posix.basename(inner, path.posix.extname(inner));
  const slug = stem.replace(/^\d{4}-\d{2}-\d{2}-/, "");
  const dirParts = innerDir === "." ? [] : innerDir.split("/");

  const candidates = [
    path.join(htmlRoot, outPrefix, ...dirParts, slug, "index.html"),
    path.join(htmlRoot, outPrefix, ...dirParts, stem, "index.html"),
  ];
  for (const candidate of candidates) {
    if (exists(candidate)) return { htmlPath: candidate, skipReason: null };
  }
  return {
    htmlPath: null,
    skipReason: `built HTML not found (checked ${candidates[0]})`,
  };
}

function runAidarAnalyze(aidarBin, htmlPath) {
  const stdout = execFileSync(
    aidarBin,
    ["--output", "json", "analyze", htmlPath],
    {
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  return JSON.parse(stdout);
}

function runAidarEval(aidarBin, contentDir, htmlRoot) {
  const stdout = execFileSync(
    aidarBin,
    [
      "eval",
      "--from-frontmatter",
      contentDir,
      "--html-root",
      htmlRoot,
      "--label-field",
      "authored_by",
      "--negative",
      "human",
      "--output",
      "json",
    ],
    {
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  return JSON.parse(stdout);
}

function escapeCell(value) {
  return String(value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function formatScore(score) {
  return typeof score === "number" ? `${score}/100` : "n/a";
}

function formatFiredInline(fired) {
  if (!fired.length) return "_none_";
  const top = fired
    .slice(0, TOP_PATTERNS_INLINE)
    .map((p) => `\`${p.pattern_id}\` (${p.normalized_score.toFixed(2)})`);
  const extra = fired.length - top.length;
  return extra > 0 ? `${top.join(", ")} (+${extra} more)` : top.join(", ");
}

function formatFooter(aidarSha) {
  const pin = aidarSha ? ` Pinned aidar: \`${aidarSha}\`.` : "";
  return [
    "---",
    `<sub>Advisory only: aidar scores are uncalibrated style signals and never fail the build. Blocking rules (\`check:content\`, \`check:design\`, \`check:version\`) ran during \`pnpm run build\`.${pin}</sub>`,
  ].join("\n");
}

function formatAnalyzeReport(entries, aidarSha) {
  const lines = [COMMENT_MARKER, "## aidar advisory report", ""];
  const scored = entries.filter((e) => e.result);
  const skipped = entries.filter((e) => !e.result);

  if (scored.length) {
    lines.push(
      "| File | Authored | Words | Score | Signal | Top fired patterns |",
      "| --- | --- | ---: | ---: | --- | --- |",
    );
    for (const entry of scored) {
      const r = entry.result;
      const words =
        typeof r.word_count === "number"
          ? r.word_count.toLocaleString("en-US")
          : "n/a";
      lines.push(
        `| \`${escapeCell(entry.file)}\` | \`${escapeCell(entry.authoredBy)}\` | ${words} | ${formatScore(r.aggregate_score)} | \`${escapeCell(r.label)}\` | ${formatFiredInline(entry.fired)} |`,
      );
    }
    lines.push("");

    const proseNotes = [];
    for (const entry of scored) {
      if (entry.authoredBy === "human") {
        proseNotes.push(
          `- \`${entry.file}\`: \`authored_by: human\` (Mode C: typo fixes only).`,
        );
      }
      if (entry.emDashes > 0) {
        proseNotes.push(
          `- \`${entry.file}\`: ${entry.emDashes} em dash${entry.emDashes === 1 ? "" : "es"} found in prose (site prose rule: zero em dashes).`,
        );
      }
    }
    if (proseNotes.length) {
      lines.push("**Prose reminders**", ...proseNotes, "");
    }

    lines.push(
      "<details>",
      "<summary>Category breakdown and all fired patterns</summary>",
      "",
    );
    for (const entry of scored) {
      const vec = entry.result.score_vector || {};
      const cats = [
        "tropes",
        "phrases",
        "punctuation",
        "structure",
        "vocabulary",
        "emoji",
      ]
        .map((k) => `${k} \`${Number(vec[k] ?? 0).toFixed(2)}\``)
        .join(" · ");
      lines.push(
        `#### \`${entry.file}\``,
        `- **Built page:** \`${entry.htmlPath}\``,
        `- **Categories:** ${cats}`,
        `- **Prose em dashes:** ${entry.emDashes}`,
      );
      if (entry.fired.length) {
        lines.push(`- **Fired patterns (${entry.fired.length}):**`);
        for (const p of entry.fired) {
          lines.push(
            `  - \`${p.pattern_id}\` (\`${p.category}\`): \`${p.normalized_score.toFixed(2)}\` — ${p.label}`,
          );
        }
      } else {
        lines.push("- **Fired patterns:** none");
      }
      lines.push("");
    }
    lines.push("</details>", "");
  } else {
    lines.push("No scorable post or note files changed in this diff.", "");
  }

  if (skipped.length) {
    lines.push(
      "<details>",
      `<summary>Skipped or errored files (${skipped.length})</summary>`,
      "",
    );
    for (const entry of skipped) {
      lines.push(`- \`${entry.file}\`: ${entry.skipReason || entry.error}`);
    }
    lines.push("", "</details>", "");
  }

  lines.push(formatFooter(aidarSha));
  return `${lines.join("\n")}\n`;
}

function formatEvalFallbackReport(results, aidarSha) {
  const lines = [
    COMMENT_MARKER,
    "## aidar advisory corpus eval (manual dispatch)",
    "",
  ];
  for (const { dir, report, error } of results) {
    lines.push(`### \`${dir}\``, "");
    if (error) {
      lines.push(`Eval failed: ${error}`, "");
      continue;
    }
    const auc =
      typeof report.aggregate_auc === "number"
        ? report.aggregate_auc.toFixed(2)
        : "n/a";
    lines.push(
      `Scored **${report.corpus?.scored ?? 0}** docs (skipped ${report.corpus?.skipped ?? 0}) · aggregate AUC \`${auc}\``,
      "",
      "| Label | Count | Median | Range |",
      "| --- | ---: | ---: | ---: |",
    );
    for (const [label, stats] of Object.entries(report.labels || {})) {
      lines.push(
        `| \`${label}\` | ${stats.count} | ${Number(stats.median_score).toFixed(1)} | ${stats.min_score}-${stats.max_score} |`,
      );
    }
    lines.push("");
  }
  lines.push(formatFooter(aidarSha));
  return `${lines.join("\n")}\n`;
}

async function collectFiles(opts) {
  const set = new Set(opts.files);
  if (opts.filesFrom && exists(opts.filesFrom)) {
    const content = await readFile(opts.filesFrom, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) set.add(trimmed);
    }
  }
  return [...set].sort();
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const files = await collectFiles(opts);

  let markdown;
  if (!files.length && opts.evalFallback) {
    const evalResults = [];
    for (const dir of ["src/posts", "src/notes"]) {
      try {
        evalResults.push({
          dir,
          report: runAidarEval(opts.aidarBin, dir, opts.htmlRoot),
        });
      } catch (err) {
        evalResults.push({
          dir,
          error: err.stderr?.toString()?.trim() || err.message,
        });
      }
    }
    markdown = formatEvalFallbackReport(evalResults, opts.aidarSha);
  } else {
    const entries = [];
    for (const file of files) {
      if (!exists(file)) {
        entries.push({ file, skipReason: "file not found (deleted or moved)" });
        continue;
      }
      if (isTemplateOrMeta(file)) {
        entries.push({ file, skipReason: "template or metadata file" });
        continue;
      }

      const raw = await readFile(file, "utf8");
      const { data, body } = parseFrontmatter(raw);
      const authoredBy = data.authored_by
        ? String(data.authored_by).trim()
        : "unset";
      const emDashes = countProseEmDashes(body);
      const { htmlPath, skipReason } = resolveBuiltHtml(
        file,
        data,
        opts.htmlRoot,
      );
      if (!htmlPath) {
        entries.push({ file, authoredBy, emDashes, skipReason });
        continue;
      }

      try {
        const result = runAidarAnalyze(opts.aidarBin, htmlPath);
        const fired = (result.pattern_results || [])
          .filter((p) => Number(p.normalized_score) > 0)
          .sort((a, b) => b.normalized_score - a.normalized_score);
        entries.push({ file, authoredBy, emDashes, htmlPath, result, fired });
      } catch (err) {
        const msg = err.stderr?.toString()?.trim() || err.message;
        entries.push({
          file,
          authoredBy,
          emDashes,
          htmlPath,
          error: `aidar analyze failed: ${msg}`,
        });
      }
    }
    markdown = formatAnalyzeReport(entries, opts.aidarSha);
  }

  if (opts.out) {
    await writeFile(opts.out, markdown, "utf8");
  } else {
    process.stdout.write(markdown);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
