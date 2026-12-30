// Chart rules for utils/check-design.mjs (docs/DESIGN_LANGUAGE.md, "Numbers are
// charts, ideas are sketches"). Each exception names its reason; adding one is a
// deliberate choice, so ask the site owner first.
import { existsSync } from "node:fs";

// Drawings of measured data that a post may use: the shape is the argument.
export const HAND_DRAWN = {
  "rtx-4070-engines":
    "the highlighted path from llama.cpp to Strata is the whole argument",
};

// Files that may load a charting library.
export const LIBRARY_EXCEPTIONS = {
  "src/_includes/components/skills-radar.njk":
    "the /cv/ skills radar; {% chart %} has no radar type",
};

const LIBRARIES =
  "chart\\.js|chartjs|d3|echarts|plotly(?:\\.js)?|highcharts|apexcharts|vega(?:-lite)?|recharts|mermaid|uplot|nivo";
const LIBRARY_PACKAGE = new RegExp(`^(?:@[\\w-]+/)?(?:${LIBRARIES})\\b`, "i");
// A script src, import or require whose path names a library.
const LIBRARY_LOAD = new RegExp(
  `(?:\\bsrc\\s*=|\\bfrom|\\bimport\\s*\\(?|\\brequire\\s*\\()\\s*["'](?:[^"']*/)?(?:${LIBRARIES})(?:[@/.][^"']*)?["']`,
  "i",
);

// Option text of every {% chart %} block with string contents blanked, so words
// inside titles and labels cannot match an option name.
export function chartBlocks(text) {
  return [
    ...text.matchAll(
      /\{%-?\s*chart\s+(\{(?:"(?:\\.|[^"\\])*"|[^"])*?\})\s*-?%\}/g,
    ),
  ].map((m) => m[1].replace(/"(?:\\.|[^"\\])*"/g, '""'));
}

// Options of the chart itself, without the ones nested in its data.
function topLevel(block) {
  let s = block.trim().replace(/^\{|\}$/g, "");
  let before;
  do {
    before = s;
    s = s.replace(/\[[^[\]{}]*\]|\{[^[\]{}]*\}/g, "");
  } while (s !== before);
  return s;
}

export function chartColourProblems(text) {
  return chartBlocks(text).some((b) => /(?<![\w-])"?colou?r"?\s*:/.test(b))
    ? ["a chart sets its own colour; use `highlight`, there is one accent"]
    : [];
}

export function postChartProblems(text) {
  const problems = [];
  for (const block of chartBlocks(text)) {
    const top = topLevel(block);
    const has = (key) => new RegExp(`\\b${key}\\s*:`).test(top);
    // A waffle's label is its sentence, so it needs no title.
    if (!has("title") && !has("label"))
      problems.push("a chart has no `title`; state the finding");
    if (!has("source"))
      problems.push("a chart has no `source`; say where the numbers came from");
  }
  return problems;
}

export function handDrawnProblems(text, isData = hasSpec) {
  const names = [...text.matchAll(/\/diagrams\/([\w-]+)\.png/g)].map(
    (m) => m[1],
  );
  return [...new Set(names)]
    .filter((name) => isData(name) && !HAND_DRAWN[name])
    .map(
      (name) =>
        `"${name}.png" draws measured data by hand; use {% chart %}, or add it to HAND_DRAWN in utils/chart-rules.mjs with a reason`,
    );
}

const hasSpec = (name) => existsSync(`diagrams/${name}.spec.json`);

export const loadsLibrary = (file, text) =>
  !LIBRARY_EXCEPTIONS[file] && LIBRARY_LOAD.test(text);

export const libraryPackages = (pkg) =>
  Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((name) =>
    LIBRARY_PACKAGE.test(name),
  );
