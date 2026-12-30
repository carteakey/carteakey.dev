import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { splitNoteMedia } from "../config/filters.mjs";

const pic =
  '<picture><source sizes="720px"><img src="/a.png" alt="A" sizes="720px"></picture>';

describe("splitNoteMedia", () => {
  it("keeps the first image and counts the rest", () => {
    const { media, more, body } = splitNoteMedia(
      `<p>One</p><figure>${pic}<figcaption>Cap</figcaption></figure><p>Two</p><p>${pic}</p>`,
    );
    assert.equal(body, "<p>One</p><p>Two</p>");
    assert.equal(media.match(/<picture>/g).length, 1);
    assert.match(media, /Cap/);
    assert.equal(more, 1);
    assert.doesNotMatch(media, /720px/);
  });

  it("keeps an image-only note whole", () => {
    const html = `<figure>${pic}</figure>`;
    assert.deepEqual(splitNoteMedia(html), {
      media: "",
      more: 0,
      body: html,
    });
  });

  it("leaves text and figures without images alone", () => {
    const html = "<p>Hi</p><figure><blockquote>Q</blockquote></figure>";
    assert.deepEqual(splitNoteMedia(html), {
      media: "",
      more: 0,
      body: html,
    });
  });
});
