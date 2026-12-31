import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractDraftTodos,
  renderDraftTodos,
  stripDraftTodos,
} from "../config/draft-todos.mjs";

describe("draft-todos", () => {
  it("extracts single-line and multi-line TODO comments while ignoring code blocks", () => {
    const html = [
      "<p>Ends fast.<!-- TODO: add second weak point --></p>",
      "<pre><code><!-- TODO: inside pre --></code></pre>",
      "<p>Inline <code><!-- TODO: inside code --></code></p>",
      "<!-- todo: check\n  second line -->",
    ].join("\n");

    assert.deepEqual(extractDraftTodos(html), [
      "add second weak point",
      "check second line",
    ]);
  });

  it("renders visible inline markers in dev mode and escapes HTML", () => {
    const html = "<p>Draft.<!-- TODO: compare <script> & notes --></p>";
    const out = renderDraftTodos(html, { isDev: true });
    assert.match(out, /class="draft-todo not-prose"/);
    assert.match(out, /<span class="draft-todo-tag">TODO<\/span>/);
    assert.match(out, /compare &lt;script&gt; &amp; notes/);
  });

  it("strips TODO comments in production builds without touching code blocks", () => {
    const html =
      "<p>Draft.<!-- TODO: remove me --></p><pre><code><!-- TODO: keep --></code></pre>";
    const out = renderDraftTodos(html, { isDev: false });
    assert.equal(
      out,
      "<p>Draft.</p><pre><code><!-- TODO: keep --></code></pre>",
    );
  });

  it("removes whole reminders containing code but keeps examples of reminders", () => {
    const md = [
      "One.<!-- TODO: verify `git log` before sharing --> Two.",
      "Use `<!-- TODO: example -->`.<!-- todo: compare",
      "  `a` and `b` -->",
    ].join("\n");
    assert.equal(
      stripDraftTodos(md),
      "One. Two.\nUse `<!-- TODO: example -->`.",
    );
  });

  it("strips TODO comments from raw markdown outside fenced code blocks", () => {
    const md = [
      "Paragraph.<!-- TODO: finish this -->",
      "Write `<!-- TODO: like this -->` inline.",
      "```html",
      "<!-- TODO: example comment -->",
      "```",
    ].join("\n");
    const out = stripDraftTodos(md);
    assert.equal(
      out,
      [
        "Paragraph.",
        "Write `<!-- TODO: like this -->` inline.",
        "```html",
        "<!-- TODO: example comment -->",
        "```",
      ].join("\n"),
    );
  });
});
