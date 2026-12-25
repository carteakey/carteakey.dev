import assert from "node:assert/strict";
import test from "node:test";
import { visibleThumbnail } from "../config/images.mjs";

const sketch = (slug) => `/img/blog-sketches/unique/${slug}-stamp-trim.png`;

test("a drawn thumbnail is kept", async () => {
  const src = sketch("strata-on-an-rtx-4070");
  assert.equal(await visibleThumbnail(src), src);
});

test("a fully transparent placeholder, or no image, gives no thumbnail", async () => {
  assert.equal(await visibleThumbnail(sketch("repo-names-ranked")), null);
  assert.equal(await visibleThumbnail(undefined), null);
});
