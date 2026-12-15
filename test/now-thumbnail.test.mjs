import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { fileURLToPath } from "url";

import { registerImages } from "../config/images.mjs";

const nowSource = readFileSync(
  fileURLToPath(new URL("../src/now.njk", import.meta.url)),
  "utf-8",
);

function largestSketchPng() {
  const dir = fileURLToPath(
    new URL("../src/static/img/blog-sketches/unique/", import.meta.url),
  );
  const pngs = readdirSync(dir).filter((name) => name.endsWith(".png"));
  assert.ok(pngs.length > 0, "expected at least one sketch PNG");
  return pngs
    .map((name) => ({ name, size: statSync(`${dir}/${name}`).size }))
    .sort((a, b) => b.size - a.size)[0].name;
}

describe("/now/ latest-post thumbnail", () => {
  it("renders through post_thumbnail, not a raw img of the source PNG", () => {
    assert.match(nowSource, /class="now-latest-thumb/);
    assert.match(
      nowSource,
      /\{%\s*post_thumbnail\s+latestPost\.data\.image,\s*"",\s*"[^"]*stamp-cobalt[^"]*",\s*104\s*%\}/,
    );
    assert.doesNotMatch(nowSource, /<img[\s\S]{0,300}latestPost\.data\.image/);
    assert.doesNotMatch(nowSource, /src="\{\{\s*latestPost\.data\.image/);
  });

  it("post_thumbnail emits AVIF picture markup for a real sketch", async () => {
    const shortcodes = new Map();
    registerImages({
      addAsyncShortcode(name, fn) {
        shortcodes.set(name, fn);
      },
      addShortcode() {},
      on() {},
    });
    const postThumbnail = shortcodes.get("post_thumbnail");
    assert.equal(typeof postThumbnail, "function");

    const sketch = fileURLToPath(
      new URL(
        `../src/static/img/blog-sketches/unique/${largestSketchPng()}`,
        import.meta.url,
      ),
    );
    const markup = await postThumbnail(
      sketch,
      "",
      "stamp-cobalt block aspect-square h-[5.2rem] w-[5.2rem] object-contain",
      104,
    );

    assert.match(markup, /<picture>/);
    assert.match(markup, /type="image\/avif"/);
    assert.match(markup, /-128\.avif 128w/);
    assert.match(markup, /-256\.avif 256w/);
    assert.match(markup, /sizes="104px"/);
    assert.match(markup, /alt=""/);
    assert.match(markup, /stamp-cobalt/);
    assert.doesNotMatch(markup, /\/img\/blog-sketches\//);
  });

  it("built /now/ page uses AVIF derivatives when a build exists", () => {
    const builtPath = fileURLToPath(
      new URL("../_site/now/index.html", import.meta.url),
    );
    if (!existsSync(builtPath)) return;
    const html = readFileSync(builtPath, "utf-8");
    const start = html.indexOf("now-latest-thumb");
    assert.notEqual(start, -1, "built page keeps the latest-thumb block");
    const block = html.slice(start, start + 1500);
    assert.match(block, /\.avif/);
    assert.doesNotMatch(block, /blog-sketches/);
  });
});
