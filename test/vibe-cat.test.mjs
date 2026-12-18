import test from "node:test";
import assert from "node:assert/strict";

import { VIBE_CAT_FRAMES, renderVibeCat } from "../config/vibe-cat.mjs";

test("vibe_cat preserves the seamless 27-frame LeChat round", () => {
  assert.equal(VIBE_CAT_FRAMES.length, 27);
  assert.equal(VIBE_CAT_FRAMES[0], VIBE_CAT_FRAMES.at(-1));
  assert.ok(VIBE_CAT_FRAMES[0].includes("⡠⣒⠄"));

  for (const frame of VIBE_CAT_FRAMES) {
    const rows = frame.split("\n");
    assert.equal(rows.length, 3);
    assert.ok(rows.every((row) => row.length === 14));
  }
});

test("vibe_cat renders an accessible transparent reel and escapes its label", () => {
  const html = renderVibeCat();
  assert.ok(html.includes('class="vibe-cat-easter-egg"'));
  assert.ok(html.includes('role="img"'));
  assert.ok(
    html.includes(
      'aria-label="LeChat, the animated braille cat from Mistral Vibe"',
    ),
  );
  assert.equal((html.match(/<pre>/g) || []).length, 27);
  assert.ok(
    renderVibeCat("").includes(
      'aria-label="LeChat, the animated braille cat from Mistral Vibe"',
    ),
  );
  assert.ok(!html.includes("mistral-ascii"));
  assert.ok(!html.includes("style="));

  const escaped = renderVibeCat('<img src="x">');
  assert.ok(!escaped.includes('<img src="x">'));
  assert.ok(escaped.includes("&lt;img src=&quot;x&quot;&gt;"));
});
