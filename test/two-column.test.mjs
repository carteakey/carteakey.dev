import assert from "node:assert/strict";
import test from "node:test";
import {
  foldOpeningUpdate,
  splitOpening,
  twoColumn,
} from "../config/two-column.mjs";

const p = (id, words = 60) => `<p>${id} ${"word ".repeat(words)}</p>`;
const img =
  '<p><picture><img src="a.png" width="560" height="200"></picture></p>';
const table = (columns) =>
  `<div class="table-scroll"><table><tr>${"<th>h</th>".repeat(columns)}</tr></table></div>`;
const unwrap = (html) => html.replace(/<\/?div[^>]*>/g, "");

test("a post without visuals is unchanged", () => {
  const html = `<h2>One</h2>${p("a")}\n<ul><li>b</li></ul>`;
  assert.equal(twoColumn(html), html);
});

test("a visual starts beside the paragraph before it", () => {
  const out = twoColumn(`<h2>One</h2>${p("a")}${p("b")}${img}${p("c")}`);
  assert.match(out, /<div class="post-row"><div><p>b /);
});

test("every kind of visual moves, code included", () => {
  for (const visual of [
    img,
    table(3),
    "<figure><svg></svg></figure>",
    "<pre><code>npm test</code></pre>",
    '<div class="post-gallery"><img></div>',
  ])
    assert.match(twoColumn(p("a") + visual + p("b")), /class="post-visual"/);
});

test("wide tables use both columns", () => {
  assert.match(twoColumn(p("a") + table(8)), /class="post-band"/);
  const marked = `<div class="wide-wrap">${table(2)}</div>`;
  assert.match(twoColumn(p("a") + marked), /class="post-band"/);
});

test("a visual under a bare heading still goes right, but a changelog does not", () => {
  assert.match(twoColumn(`<h2>Glossary</h2>${table(2)}`), /"post-visual"/);
  const log = twoColumn(`<h2>Changelog</h2>${table(2)}`);
  assert.match(log, /class="post-log"/);
  assert.doesNotMatch(log, /post-visual|post-band/);
});

test("stacked graphics are counted, and code beside one is not", () => {
  assert.match(twoColumn(p("a") + img + table(3)), /data-graphics="2"/);
  assert.doesNotMatch(
    twoColumn(`${p("a")}${img}<pre>x</pre>`),
    /data-graphics/,
  );
});

test("a wide table does not drag its neighbours out of the right column", () => {
  const out = twoColumn(p("a") + img + table(8) + p("b"));
  assert.match(out, /class="post-visual".*a\.png.*class="post-band"/s);
});

test("a visual does not follow the reader past a bold section title", () => {
  const next = `<p><strong>On Coding</strong></p>${p("c")}`;
  const out = twoColumn(p("a") + img + p("b") + next);
  assert.ok(out.endsWith(next));
});

test("a scribble moves after its paragraph's words", () => {
  const note = '<span class="note-comment" aria-label="Note">ha</span>';
  const phrase = (inner) =>
    `<span class="note"><span class="note-target">x</span>${inner}</span>`;
  assert.equal(
    twoColumn(`<p>a ${phrase(note)}, b.</p>`),
    `<p>a ${phrase("")}, b.${note}</p>`,
  );
});

test("the opening stops at the first visual", () => {
  const html = twoColumn(p("a") + p("b") + img + p("c"));
  const [opening, rest] = splitOpening(html);
  assert.match(opening, /^<p>a [^<]*<\/p>$/);
  assert.match(rest, /^<div class="post-row/);
  assert.deepEqual(splitOpening(p("a")), [p("a"), ""]);
});

test("only an opening update folds, and never a correction", () => {
  const update = (title) =>
    `<aside class="editorial-update">\n<p class="editorial-update-label"><span>${title}</span><time>d</time></p>\n<div class="editorial-update-body"><p>x</p></div>\n</aside>`;
  const folded = foldOpeningUpdate(update("Now faster") + p("a"));
  assert.match(folded, /^<details.*<summary[^>]*><span>Now faster<\/span>/s);
  assert.match(folded, /<p>x<\/p>.*<\/details><p>a/s);
  for (const html of [
    update("Correction"),
    update("Update"),
    p("a") + update("Now faster"),
  ])
    assert.equal(foldOpeningUpdate(html), html);
});

test("nothing is lost, repeated or reordered", () => {
  const html = `loose ${p("a")}${img}${table(3)}${p("b", 5)}<h2>Two</h2>${table(7)}${p("c")}<hr>${img}${p("d")}${img}${p("e")} tail`;
  assert.equal(unwrap(twoColumn(html)), unwrap(html));
});
