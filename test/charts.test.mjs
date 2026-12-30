import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { chart } from "../utils/charts.mjs";

const rows = (...labels) => labels.map((label, i) => ({ label, value: i + 1 }));

describe("charts", () => {
  it("draws a wide and a narrow version, with the narrow one off by default", () => {
    const all = [
      { type: "line", data: rows("2026-01", "2026-02") },
      { type: "bars", data: rows("a", "b") },
      { type: "steps", points: [{ val: 1, lbl: "a" }] },
      { type: "scatter", data: [{ x: 1, y: 2 }] },
      { type: "heatmap", matrix: [[1, 2]] },
    ];
    for (const opts of all) {
      const html = chart(opts);
      assert.equal(html.match(/<svg[^>]*chart-wide"/g)?.length, 1, opts.type);
      assert.equal(
        html.match(/<svg[^>]*chart-narrow" display="none"/g)?.length,
        1,
        opts.type,
      );
    }
  });

  it("highlights rank rows by label or index", () => {
    const data = rows("a", "b");
    const byLabel = chart({ type: "rank", data, highlight: "b" });
    assert.equal(byLabel, chart({ type: "rank", data, highlight: [1] }));
    assert.equal(byLabel.match(/is-hl/g).length, 1);
  });

  it("labels months when a line stays inside one year", () => {
    const html = chart({
      type: "line",
      data: rows("2026-05", "2026-06"),
      table: false,
    });
    assert.match(html, />2026-06<\/text>/);
  });
});

describe("scatter", () => {
  const cx = (html) =>
    [
      ...html
        .split("chart-narrow")[0]
        .matchAll(/<circle cx="([\d.]+)"[^>]*class="chart-dot-/g),
    ].map((m) => Number(m[1]));
  const data = [
    { x: 1, y: 1 },
    { x: 10, y: 2 },
    { x: 100, y: 3 },
  ];

  it("keeps real x spacing, or log spacing when asked", () => {
    const [a, b, c] = cx(chart({ type: "scatter", data }));
    assert.ok(Math.abs((c - b) / (b - a) - 10) < 0.2);
    const [d, e, f] = cx(chart({ type: "scatter", data, log: true }));
    assert.ok(Math.abs(f - e - (e - d)) < 0.3);
  });

  it("rejects a log axis at zero", () => {
    assert.throws(() =>
      chart({ type: "scatter", data: [{ x: 0, y: 1 }], log: true }),
    );
  });
});
