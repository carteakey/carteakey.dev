import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildToc } from "../config/toc.mjs";

describe("toc filter", () => {
  it("nests headings, escapes text, and drops the anchor mark", () => {
    assert.equal(
      buildToc(
        '<h2 id="a">A &amp; <code>&lt;b&gt;</code> <a href="#a">#</a></h2><p>x</p><h3 id="b">B</h3><h2 id="c">C</h2>',
        { ul: true, label: "Contents" },
      ),
      '<nav class="toc" aria-label="Contents"><ul><li><a href="#a">A &amp; &lt;b&gt;</a><ul><li><a href="#b">B</a></li></ul></li><li><a href="#c">C</a></li></ul></nav>',
    );
  });

  it("skips headings without an id and headings inside code or comments", () => {
    const html =
      '<h2>none</h2><!-- <h2 id="x">X</h2> --><pre>&lt;h2 id="y"&gt;</pre>';
    assert.equal(buildToc(html), undefined);
    assert.equal(buildToc(undefined), undefined);
  });

  it("does not nest under a heading from another container", () => {
    assert.equal(
      buildToc('<h2 id="a">A</h2><div><h3 id="b">B</h3></div>'),
      '<nav class="toc"><ol><li><a href="#a">A</a></li><li><a href="#b">B</a></li></ol></nav>',
    );
  });
});
