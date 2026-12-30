import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { load } from "js-yaml";
import sharp from "sharp";

// Preserve the existing A byte for byte. New stamps use black ink with the
// light areas knocked out so that the page colour shows through in both themes.
async function stamp(file, current) {
  const input = await readFile(file);
  const image = sharp(input);
  const { format, hasAlpha } = await image.metadata();
  if (format !== "png" || !hasAlpha) {
    throw new Error(`Expected a transparent PNG: ${file}`);
  }
  const { data, info } = await image
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let left = width,
    right = -1,
    top = height,
    bottom = -1;
  let clear = false;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) clear = true;
    const grey = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const alpha = Math.round(data[i + 3] * (1 - grey / 255));
    data[i] = data[i + 1] = data[i + 2] = 0;
    data[i + 3] = alpha > 9 ? alpha : 0;
    // Keep soft strokes inside the drawing, but don't let faint haze set its scale.
    if (alpha < 60) continue;
    const x = (i / 4) % width;
    const y = Math.floor(i / (4 * width));
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right < 0 || !clear) throw new Error(`Blank or opaque sketch: ${file}`);
  if (current) return input;
  const background = "#00000000";
  return sharp(data, { raw: info })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize(600, 600, { fit: "contain", background })
    .extend({ top: 20, right: 20, bottom: 20, left: 20, background })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

export async function reviewThumbnail(
  [post, ...args],
  output = path.join(homedir(), "Downloads", "carteakey-proofs"),
) {
  if (![2, 4].includes(args.length)) {
    throw new Error(
      'Usage: npm run review:thumbnail -- post.md [a.png "Alt A"] b.png "Alt B"',
    );
  }
  const file = path.relative(process.cwd(), post).split(path.sep).join("/");
  const slug = path.basename(file, ".md").replace(/^\d{4}-\d{2}-\d{2}-/, "");
  if (
    !file.startsWith("src/posts/") ||
    !file.endsWith(".md") ||
    !/^[\w-]+$/.test(slug) ||
    slug === "template"
  ) {
    throw new Error("Choose a Markdown post under src/posts/.");
  }
  const source = await readFile(file, "utf8");
  const front = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  const meta = front && load(front[1]);
  if (!meta?.title) throw new Error("Post needs a title in front matter.");
  const current = args.length === 2;
  if (current) {
    if (!/^\/img\/blog-sketches\/unique\/[\w.-]+\.png$/.test(meta.image)) {
      throw new Error(
        "No current sketch. Supply two candidates and their alt text.",
      );
    }
    args.unshift("src/static" + meta.image, meta.imageAlt);
  }
  const [a, altA, b, altB] = args;
  if (![altA, altB].every((s) => typeof s === "string" && s.trim())) {
    throw new Error("Describe both sketches.");
  }
  const [A, B] = await Promise.all([stamp(a, current), stamp(b, false)]);
  if (A.equals(B) || (current && (await stamp(a, false)).equals(B))) {
    throw new Error("Supply two different sketches.");
  }
  const id = createHash("sha256")
    .update(A)
    .update(B)
    .digest("hex")
    .slice(0, 16);
  const dir = path.join(output, slug, id);
  const proof = {
    file,
    slug,
    id,
    title: meta.title,
    description: meta.description,
    current,
    alt: { A: altA.trim(), B: altB.trim() },
  };
  const template = await readFile(
    new URL("./thumbnail-proof.html", import.meta.url),
    "utf8",
  );
  const html = template.replace("PROOF_DATA", () =>
    JSON.stringify(proof).replaceAll("<", "\\u003c"),
  );
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await writeFile(path.join(dir, "A.png"), A);
  await writeFile(path.join(dir, "B.png"), B);
  const index = path.join(dir, "index.html");
  await writeFile(index, html);
  return pathToFileURL(index).href;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    console.log(await reviewThumbnail(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
