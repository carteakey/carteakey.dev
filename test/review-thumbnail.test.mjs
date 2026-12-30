import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { load } from "js-yaml";
import { reviewThumbnail } from "../utils/review-thumbnail.mjs";

const post = "src/posts/2026-12-31-2026-in-review.md";

async function setup(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "thumbnail-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const [name, width] of [
    ["a", 20],
    ["b", 40],
    ["empty", 0],
  ]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="70" height="70"><rect x="10" y="10" width="${width}" height="40"/></svg>`;
    await sharp(Buffer.from(svg))
      .png()
      .toFile(path.join(dir, name + ".png"));
  }
  return { dir, a: path.join(dir, "a.png"), b: path.join(dir, "b.png") };
}

test("a local proof preserves the post, separates redraws and escapes text", async (t) => {
  const { dir, a, b } = await setup(t);
  const before = await readFile(post);
  const args = [post, a, "A tall rectangle", b, "</script><script>"];
  const url = await reviewThumbnail(args, dir);
  assert.equal(await reviewThumbnail(args, dir), url);
  assert.notEqual(
    await reviewThumbnail([post, b, "Square", a, "Tall"], dir),
    url,
  );
  const html = await readFile(new URL(url), "utf8");
  assert.ok(!html.includes("</script><script>"));
  const proof = JSON.parse(html.match(/id="proof">(.+?)<\/script>/)[1]);
  assert.equal(proof.alt.B, args[4]);
  assert.equal(proof.current, false);
  for (const letter of ["A", "B"]) {
    const image = sharp(await readFile(new URL(letter + ".png", url)));
    const { width, height, hasAlpha } = await image.metadata();
    assert.deepEqual([width, height, hasAlpha], [640, 640, true]);
    const alpha = await image.extractChannel("alpha").raw().toBuffer();
    assert.equal(alpha[0], 0);
    assert.equal(alpha[320 * 640 + 320], 255);
  }
  assert.deepEqual(await readFile(post), before);
});

test("faint marks outside the ink leave the framing unchanged", async (t) => {
  const { dir, a, b } = await setup(t);
  const haze = path.join(dir, "haze.png");
  await sharp(a)
    .composite([
      {
        input: Buffer.from(
          '<svg width="70" height="70"><rect x="55" y="55" width="10" height="10" opacity=".2"/></svg>',
        ),
      },
    ])
    .png()
    .toFile(haze);
  const proof = (input) =>
    reviewThumbnail([post, input, "Tall", b, "Square"], dir);
  assert.equal(await proof(haze), await proof(a));
});

test("current A stays byte-identical and invalid pairs are rejected", async (t) => {
  const { dir, a } = await setup(t);
  const { image } = load((await readFile(post, "utf8")).split("---")[1]);
  const original = "src/static" + image;
  const before = await readFile(original);
  const url = await reviewThumbnail([post, a, "A tall rectangle"], dir);
  assert.deepEqual(await readFile(new URL("A.png", url)), before);
  assert.deepEqual(await readFile(original), before);
  await assert.rejects(
    reviewThumbnail([post, original, "Same"], dir),
    /different sketches/,
  );
  await assert.rejects(
    reviewThumbnail([post, a, "First", a, "Second"], dir),
    /different sketches/,
  );
  await assert.rejects(reviewThumbnail([post, a, "  "], dir), /Describe both/);
  await assert.rejects(
    reviewThumbnail([post, path.join(dir, "empty.png"), "Empty"], dir),
    /Blank or opaque/,
  );
});
