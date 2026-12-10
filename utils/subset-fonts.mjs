#!/usr/bin/env node
// Reproducibly subset Ioskeley Mono woff2 files to Latin + glyphs used in _site/.
// Requires `pyftsubset` (fonttools[woff]) on PATH, at PYFTSUBSET, or in /tmp/fonttools-venv/bin/pyftsubset.
//
// Usage:
//   npm run build:11ty
//   node utils/subset-fonts.mjs [--source-dir <dir>] [--site-dir _site] [--dry-run]
//
// Fraunces (self-hosted under src/static/fonts/fraunces/) was generated from
// google/fonts/ofl/fraunces TTFs by pinning SOFT=0, WONK=1, wght=(300, 900)
// via fontTools.varLib.instancer and subsetting with pyftsubset using
// FRAUNCES_LATIN_UNICODES (--flavor=woff2 --layout-features="kern,liga,calt,locl,ccmp,mark,mkmk" --no-hinting --desubroutinize).

import { execFileSync } from "node:child_process";
import {
  access,
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const FONT_DIR = path.resolve("src/static/fonts/ioskeley-mono");
const DEFAULT_SITE_DIR = path.resolve("_site");

// Mirrors docs/FONT_STRATEGY.md plus box drawing, block elements, geometric shapes,
// and math/arrow symbols used in built code blocks, trees, and /ask/.
const BASE_UNICODES = [
  "U+0000-017F",
  "U+0192",
  "U+02B0-02FF",
  "U+0300-036F",
  "U+2000-206F",
  "U+20AC",
  "U+2122",
  "U+2190-21FF",
  "U+2212",
  "U+221A",
  "U+221E",
  "U+2248",
  "U+2260",
  "U+2264-2265",
  "U+2500-257F",
  "U+2580-259F",
  "U+25A0-25FF",
  "U+2605",
  "U+2713",
  "U+2715",
  "U+2717",
  "U+2E3B",
];

export const FRAUNCES_LATIN_UNICODES =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";

function parseArgs(argv) {
  const opts = {
    sourceDir: FONT_DIR,
    siteDir: DEFAULT_SITE_DIR,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--source-dir" && argv[i + 1]) {
      opts.sourceDir = path.resolve(argv[++i]);
    } else if (arg === "--site-dir" && argv[i + 1]) {
      opts.siteDir = path.resolve(argv[++i]);
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "-h" || arg === "--help") {
      console.log(
        "Usage: node utils/subset-fonts.mjs [--source-dir <dir>] [--site-dir _site] [--dry-run]",
      );
      process.exit(0);
    }
  }
  return opts;
}

async function resolvePyftsubset() {
  const candidates = [
    process.env.PYFTSUBSET,
    "pyftsubset",
    "/tmp/fonttools-venv/bin/pyftsubset",
  ].filter(Boolean);

  for (const bin of candidates) {
    try {
      execFileSync(bin, ["--help"], { stdio: "ignore" });
      return bin;
    } catch {
      // try next candidate
    }
  }
  throw new Error(
    "pyftsubset not found. Install fonttools[woff] in a one-off venv or via pipx and retry (or set PYFTSUBSET=/path/to/pyftsubset).",
  );
}

async function walk(dir) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (/\.(html|svg|css|js)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/&nbsp;/g, "\u00A0")
    .replace(/&mdash;/g, "\u2014")
    .replace(/&ndash;/g, "\u2013")
    .replace(/&hellip;/g, "\u2026")
    .replace(/&lsquo;/g, "\u2018")
    .replace(/&rsquo;/g, "\u2019")
    .replace(/&ldquo;/g, "\u201C")
    .replace(/&rdquo;/g, "\u201D")
    .replace(/&rarr;/g, "\u2192")
    .replace(/&larr;/g, "\u2190")
    .replace(/&uarr;/g, "\u2191")
    .replace(/&darr;/g, "\u2193")
    .replace(/&times;/g, "\u00D7")
    .replace(/&minus;/g, "\u2212")
    .replace(/&approx;/g, "\u2248")
    .replace(/&ne;/g, "\u2260")
    .replace(/&le;/g, "\u2264")
    .replace(/&ge;/g, "\u2265")
    .replace(/&middot;/g, "\u00B7")
    .replace(/&bull;/g, "\u2022")
    .replace(/&copy;/g, "\u00A9")
    .replace(/&deg;/g, "\u00B0");
}

function inRanges(cp, ranges) {
  for (const r of ranges) {
    const clean = r.replace(/^U\+/i, "");
    if (clean.includes("-")) {
      const [a, b] = clean.split("-").map((x) => parseInt(x, 16));
      if (cp >= a && cp <= b) return true;
    } else if (cp === parseInt(clean, 16)) {
      return true;
    }
  }
  return false;
}

async function scanSiteCodepoints(siteDir) {
  try {
    await access(siteDir);
  } catch {
    throw new Error(
      `Built site directory not found at ${siteDir}. Run "npm run build:11ty" first.`,
    );
  }
  const files = await walk(siteDir);
  const codepoints = new Set();
  for (const file of files) {
    let text = await readFile(file, "utf8");
    if (file.endsWith(".html")) {
      text = text
        .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ");
      text = decodeHtmlEntities(text);
    }
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x80) codepoints.add(cp);
    }
  }
  return { fileCount: files.length, codepoints };
}

const opts = parseArgs(process.argv.slice(2));
const { fileCount, codepoints } = await scanSiteCodepoints(opts.siteDir);
const extraHex = [...codepoints]
  .filter((cp) => !inRanges(cp, BASE_UNICODES))
  .sort((a, b) => a - b)
  .map((cp) => `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`);

const unicodeSpec = [...BASE_UNICODES, ...extraHex].join(",");
console.log(
  `Scanned ${fileCount} built files in ${path.relative(process.cwd(), opts.siteDir) || "_site"}: ${codepoints.size} non-ASCII codepoints found (${extraHex.length} outside base Latin/symbol ranges).`,
);

const entries = (await readdir(opts.sourceDir))
  .filter((name) => name.endsWith(".woff2"))
  .sort();

if (!entries.length) {
  throw new Error(`No .woff2 files found in ${opts.sourceDir}`);
}

if (opts.dryRun) {
  console.log(
    `Dry run: would subset ${entries.length} files with unicodes:\n${unicodeSpec}`,
  );
  process.exit(0);
}

const pyftsubset = await resolvePyftsubset();
const tmpDir = await mkdtemp(path.join(os.tmpdir(), "ioskeley-subset-"));

try {
  await mkdir(FONT_DIR, { recursive: true });
  for (const file of entries) {
    const srcPath = path.join(opts.sourceDir, file);
    const outPath = path.join(FONT_DIR, file);
    const tmpOut = path.join(tmpDir, file);
    const beforeSize = (await stat(srcPath)).size;

    execFileSync(
      pyftsubset,
      [
        srcPath,
        `--unicodes=${unicodeSpec}`,
        "--flavor=woff2",
        "--layout-features=kern,liga,calt,locl,ccmp,mark,mkmk,zero",
        "--no-hinting",
        "--desubroutinize",
        `--output-file=${tmpOut}`,
      ],
      { stdio: "inherit" },
    );

    const afterSize = (await stat(tmpOut)).size;
    await copyFile(tmpOut, outPath);
    const pct = (((beforeSize - afterSize) / beforeSize) * 100).toFixed(1);
    console.log(
      `${file}: ${beforeSize.toLocaleString()} B -> ${afterSize.toLocaleString()} B (-${pct}%)`,
    );
  }
} finally {
  await rm(tmpDir, { recursive: true, force: true });
}
