import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chartColourProblems,
  handDrawnProblems,
  libraryPackages,
  loadsLibrary,
  postChartProblems,
} from "../utils/chart-rules.mjs";

const block = (body) => `{% chart { type: "bars", ${body} } %}`;

describe("chart rules", () => {
  it("wants a title and a source on the chart itself", () => {
    const ok = block('title: "A {b} [c]", source: "x", data: [{ a: 1 }]');
    assert.deepEqual(postChartProblems(ok), []);
    assert.equal(postChartProblems(block('title: "source: x"')).length, 1);
    assert.equal(
      postChartProblems(block('data: [{ title: "a", source: "b" }]')).length,
      2,
    );
  });

  it("rejects per-chart colours, but not the word in a title", () => {
    const bad = block('points: [{ val: 1, color: "#eab308" }]');
    assert.equal(chartColourProblems(bad).length, 1);
    assert.deepEqual(chartColourProblems(block('title: "color: loud"')), []);
  });

  it("rejects unlisted drawings of data", () => {
    const img = (n) => `{% image_cc "./src/static/img/diagrams/${n}.png" %}`;
    const isData = () => true;
    assert.equal(handDrawnProblems(img("new-bench"), isData).length, 1);
    assert.deepEqual(handDrawnProblems(img("rtx-4070-engines"), isData), []);
    assert.deepEqual(
      handDrawnProblems(img("some-flow"), () => false),
      [],
    );
  });

  it("spots charting libraries without tripping on similar names", () => {
    const cdn = '<script src="https://cdn.example/npm/chart.js@4/x.js">';
    assert.ok(loadsLibrary("src/a.njk", cdn));
    assert.ok(loadsLibrary("src/a.js", 'import * as d3 from "d3"'));
    assert.ok(!loadsLibrary("src/a.njk", '<img src="/img/d3-photo.png">'));
    assert.deepEqual(
      libraryPackages({ dependencies: { "chart.js": "4", luxon: "3" } }),
      ["chart.js"],
    );
  });
});
