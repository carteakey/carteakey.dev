import test from "node:test";
import assert from "node:assert/strict";

import { registerImages } from "../config/images.mjs";

function remoteShortcodes() {
  const shortcodes = new Map();
  registerImages({
    addAsyncShortcode() {},
    addShortcode(name, fn) {
      shortcodes.set(name, fn);
    },
    on() {},
  });
  return shortcodes;
}

test("remote_image adds optional intrinsic dimensions", () => {
  const shortcodes = remoteShortcodes();
  const html = shortcodes.get("remote_image")(
    "https://img.carteakey.dev/carteakey/posts/nemochonk-95b-on-an-rtx-4070/orcherd-swarm.webp",
    "Orcherd seats",
    "",
    326,
    398,
  );

  assert.match(html, /width="326" height="398"/);
  assert.match(html, /data-remote-sized/);
  assert.match(html, /style="width:326px;height:auto"/);
  assert.match(html, /alt="Orcherd seats"/);
});

test("remote_image_cc preserves caption order and legacy calls", () => {
  const shortcodes = remoteShortcodes();
  const captioned = shortcodes.get("remote_image_cc")(
    "https://img.carteakey.dev/example.webp",
    "Alt text",
    "",
    "Visible caption",
    326,
    398,
  );
  const legacy = shortcodes.get("remote_image")(
    "https://img.carteakey.dev/example.webp",
    "Alt text",
    "w-full",
  );

  assert.match(captioned, /<figure><img/);
  assert.match(captioned, /width="326" height="398"/);
  assert.match(
    captioned,
    /<figcaption class="font-thin italic">Visible caption<\/figcaption>/,
  );
  assert.doesNotMatch(legacy, /\s(?:width|height)=/);
  assert.doesNotMatch(legacy, /data-remote-sized|style=/);
  assert.match(legacy, /class="w-full"/);
});
