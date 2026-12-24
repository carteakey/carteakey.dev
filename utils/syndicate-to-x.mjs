#!/usr/bin/env node
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import * as yaml from "js-yaml";
import { TwitterApi } from "twitter-api-v2";
import "dotenv/config";

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const NOTES_DIR = path.join(REPO_ROOT, "src", "notes");
const POSTS_DIR = path.join(REPO_ROOT, "src", "posts");

function parseContent(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    throw new Error("Could not parse frontmatter");
  }
  const frontmatter = yaml.load(match[1]) || {};
  const body = match[2].trim();
  return { frontmatter, body, rawFrontmatter: match[1] };
}

function getCanonicalUrl(filePath, frontmatter) {
  const relativePath = path.relative(REPO_ROOT, filePath);

  if (frontmatter.permalink) {
    let p = frontmatter.permalink;
    const fileSlug = path
      .basename(filePath, path.extname(filePath))
      .replace(/^\d{4}-\d{2}-\d{2}-/, "");
    p = p.replace("{{ page.fileSlug }}", fileSlug);
    return `https://carteakey.dev${p.startsWith("/") ? p : "/" + p}`;
  }

  if (relativePath.startsWith("src/notes/")) {
    const fileSlug = path
      .basename(filePath, path.extname(filePath))
      .replace(/^\d{4}-\d{2}-\d{2}-/, "");
    return `https://carteakey.dev/notes/${fileSlug}/`;
  }

  if (relativePath.startsWith("src/posts/")) {
    const withoutSrc = relativePath
      .replace(/^src\/posts\//, "")
      .replace(/\.md$/, "");
    const parts = withoutSrc.split("/");
    const lastPart = parts[parts.length - 1].replace(/^\d{4}-\d{2}-\d{2}-/, "");
    parts[parts.length - 1] = lastPart;
    return `https://carteakey.dev/blog/${parts.join("/")}/`;
  }

  return "https://carteakey.dev/";
}

async function resolveImagePath(imgPath, postDir) {
  const clean = imgPath.replace(/^\.\//, "");
  const candidates = clean.startsWith("/")
    ? [
        path.join(REPO_ROOT, "src", clean),
        path.join(REPO_ROOT, "src", "static", clean),
        path.join(REPO_ROOT, clean),
      ]
    : [
        path.resolve(postDir, clean),
        path.join(REPO_ROOT, "src", clean),
        path.join(REPO_ROOT, clean),
      ];
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch (_) {}
  }
  return null;
}

// X media upload needs a local file, so fetch img.carteakey.dev images to a temp dir.
async function downloadRemoteImage(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "syndicate-"));
    const file = path.join(dir, path.basename(new URL(url).pathname));
    await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
    return file;
  } catch (err) {
    console.warn(`Warning: could not download image "${url}": ${err.message}`);
    return null;
  }
}

async function extractImages(body, frontmatter, postDir) {
  const raw = [];
  if (frontmatter.image) raw.push(frontmatter.image);
  const imageRegex = /{% image(?:_cc)?\s+"([^"]+)"/g;
  let match;
  while ((match = imageRegex.exec(body)) !== null) {
    raw.push(match[1]);
  }
  const remoteRegex = /{% remote_image(?:_cc)?\s+"(https:\/\/[^"]+)"/g;
  while ((match = remoteRegex.exec(body)) !== null) {
    raw.push(match[1]);
  }
  const resolved = [];
  for (const img of new Set(raw)) {
    if (img.startsWith("https://")) {
      const file = await downloadRemoteImage(img);
      if (file) resolved.push(file);
      continue;
    }
    const full = await resolveImagePath(img, postDir);
    if (full) resolved.push(full);
    else console.warn(`Warning: could not locate image "${img}", skipping`);
  }
  return resolved;
}

function cleanMarkdown(text) {
  return text
    .replace(/{% image[\s\S]*?%}/g, "")
    .replace(/{% remote_image[\s\S]*?%}/g, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/^>\s*/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitLongSentence(sentence, maxLength) {
  const chunks = [];
  let cur = "";
  for (const word of sentence.split(/\s+/)) {
    if (word.length > maxLength) {
      if (cur) chunks.push(cur);
      cur = "";
      for (let i = 0; i < word.length; i += maxLength)
        chunks.push(word.slice(i, i + maxLength));
    } else if (!cur) {
      cur = word;
    } else if ((cur + " " + word).length <= maxLength) {
      cur += " " + word;
    } else {
      chunks.push(cur);
      cur = word;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function buildThread(text, canonicalUrl, maxLength = 250) {
  const paragraphs = text.split(/\n\n+/).filter(Boolean);
  const rawTweets = [];

  for (const para of paragraphs) {
    if (para.length <= maxLength) {
      rawTweets.push(para);
    } else {
      const sentences = para
        .split(/(?<=[.?!])\s+/)
        .filter(Boolean)
        .flatMap((sent) =>
          sent.length > maxLength ? splitLongSentence(sent, maxLength) : [sent],
        );
      let cur = "";
      for (const s of sentences) {
        if (!cur) {
          cur = s;
        } else if ((cur + " " + s).trim().length <= maxLength) {
          cur = (cur + " " + s).trim();
        } else {
          rawTweets.push(cur);
          cur = s;
        }
      }
      if (cur) rawTweets.push(cur);
    }
  }

  if (rawTweets.length === 0) {
    return [`${canonicalUrl}`];
  }

  // Append permalink to final tweet if it fits, else append as concluding tweet
  const permalinkNotice = `\n\n${canonicalUrl}`;
  const lastIdx = rawTweets.length - 1;
  // X shortens every link to 23 characters (t.co), so count it that way.
  if (rawTweets[lastIdx].length + 2 + 23 <= maxLength) {
    rawTweets[lastIdx] += permalinkNotice;
  } else {
    rawTweets.push(`Read more on carteakey.dev:\n${canonicalUrl}`);
  }

  if (rawTweets.length === 1) {
    return rawTweets;
  }

  return rawTweets.map((t, idx, arr) => `(${idx + 1}/${arr.length}) ${t}`);
}

function buildPromoTweet(frontmatter, canonicalUrl) {
  const title = frontmatter.title || "New post";
  const desc = frontmatter.description || frontmatter.seoDescription || "";
  const tags = (frontmatter.tags || [])
    .filter((t) => t.toLowerCase() !== "posts")
    .map((t) => `#${t.replace(/\s+/g, "")}`)
    .join(" ");

  const parts = [title];
  if (desc) parts.push(desc);
  parts.push(canonicalUrl);
  if (tags) parts.push(tags);

  return [parts.join("\n\n")];
}

async function updateFrontmatterWithTweetUrl(filePath, rawContent, tweetUrl) {
  const updated = rawContent.replace(
    /^---\r?\n([\s\S]*?)\r?\n---/,
    (match, fmText) => {
      if (/tweet_url:/i.test(fmText)) {
        return match.replace(/tweet_url:.*$/m, `tweet_url: "${tweetUrl}"`);
      }
      return `---\n${fmText.trim()}\ntweet_url: "${tweetUrl}"\n---`;
    },
  );
  await fs.writeFile(filePath, updated, "utf-8");
}

// ── Browse CLI transport (no API credentials needed) ────────────────────────
// Drives the user's logged-in Chrome through the `browse` CLI relay. The
// driver template lives in utils/browse-x-driver.js; CONFIG is injected in
// front of it. Images are copied into the temp dir first because the relay
// only reads files inside its file roots (the temp dirs by default).

function parseBrowseOutput(stdout) {
  // The CLI prints the returned JSON, sometimes preceded by tab/status lines.
  const lines = stdout.trim().split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();
    if (line.startsWith("{")) {
      try {
        return JSON.parse(line);
      } catch (_) {
        // Multi-line JSON: try parsing from this line to the end.
        try {
          return JSON.parse(lines.slice(i).join("\n"));
        } catch (_) {}
      }
    }
  }
  throw new Error(`Could not parse browse output:\n${stdout}`);
}

async function postViaBrowse({ tweets, images, reply, dryRun }) {
  const tmpRoot = await fs.realpath(os.tmpdir());
  const tmpDir = await fs.mkdtemp(path.join(tmpRoot, "syndicate-browse-"));

  const localImages = [];
  for (const img of images.slice(0, 4)) {
    const dest = path.join(tmpDir, path.basename(img));
    await fs.copyFile(img, dest);
    localImages.push(dest);
  }

  const config = { tweets, images: localImages, reply: reply || null, dryRun };
  const template = await fs.readFile(
    path.join(REPO_ROOT, "utils", "browse-x-driver.js"),
    "utf-8",
  );
  const driverPath = path.join(tmpDir, "driver.js");
  await fs.writeFile(
    driverPath,
    `globalThis.__SYNDICATE_CONFIG__ = ${JSON.stringify(config)};\n${template}`,
  );
  console.log(`\nDriver: ${driverPath}`);

  if (dryRun) {
    console.log(
      "\n[browse dry-run] Filling the composer in your browser WITHOUT posting, to validate selectors.",
    );
  } else {
    console.log(
      "\nPosting via the browse CLI (your logged-in browser). Do not click around mid-flow.",
    );
  }

  const { stdout } = await execFileAsync(
    "browse",
    ["execute", "--file", driverPath, "--timeoutMs", "240000"],
    { maxBuffer: 32 * 1024 * 1024, timeout: 300000 },
  );
  return parseBrowseOutput(stdout);
}

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes("--dry-run") || args.includes("--draft");
  const force = args.includes("--force");
  const viaBrowse = args.includes("--via-browse");
  const setUrlIndex = args.indexOf("--set-url");
  const manualTweetUrl = setUrlIndex !== -1 ? args[setUrlIndex + 1] : null;
  const modeIndex = args.indexOf("--mode");
  const requestedMode = modeIndex !== -1 ? args[modeIndex + 1] : null;
  const replyIndex = args.indexOf("--reply");
  const replyText = replyIndex !== -1 ? args[replyIndex + 1] : null;
  const textIndex = args.indexOf("--text");
  const customText = textIndex !== -1 ? args[textIndex + 1] : null;

  let targetFile = args.find((a) => !a.startsWith("--") && a.endsWith(".md"));

  // Default to latest note if nothing specified
  if (!targetFile) {
    const files = (await fs.readdir(NOTES_DIR))
      .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
      .sort()
      .reverse();
    if (files.length === 0) {
      console.error("No notes found in src/notes/");
      process.exit(1);
    }
    targetFile = path.join(NOTES_DIR, files[0]);
    console.log(`Using latest note: ${path.relative(REPO_ROOT, targetFile)}`);
  } else if (!path.isAbsolute(targetFile)) {
    targetFile = path.resolve(REPO_ROOT, targetFile);
  }

  const isPost = targetFile.includes("/src/posts/");
  const rawContent = await fs.readFile(targetFile, "utf-8");
  const { frontmatter, body } = parseContent(rawContent);
  const canonicalUrl = getCanonicalUrl(targetFile, frontmatter);
  const mode = requestedMode || (isPost ? "promo" : "thread");

  console.log(`\n========================================`);
  console.log(`Target: ${path.relative(REPO_ROOT, targetFile)}`);
  console.log(`Type:   ${isPost ? "Blog Post" : "Note"}`);
  console.log(`Title:  "${frontmatter.title || "Untitled"}"`);
  console.log(`Link:   ${canonicalUrl}`);
  console.log(`Mode:   ${mode}`);
  console.log(`========================================`);

  if (manualTweetUrl) {
    await updateFrontmatterWithTweetUrl(targetFile, rawContent, manualTweetUrl);
    console.log(`\nLinked note/post to tweet URL: ${manualTweetUrl}`);
    return;
  }

  if (frontmatter.tweet_url) {
    console.log(`\nAlready syndicated to X: ${frontmatter.tweet_url}`);
    if (!force) {
      console.log("Pass --force to preview draft or re-syndicate.");
      return;
    }
  }

  const images = await extractImages(
    body,
    frontmatter,
    path.dirname(targetFile),
  );
  let tweets = [];

  if (mode === "promo") {
    tweets = buildPromoTweet(frontmatter, canonicalUrl);
  } else if (customText) {
    // Hand-written copy wins over the auto-thread; append the permalink the
    // same way buildThread does (X weights every URL as 23 chars).
    const withLink =
      customText.length + 2 + 23 <= 280
        ? `${customText}\n\n${canonicalUrl}`
        : customText;
    tweets = [withLink];
    if (withLink === customText) {
      console.log(
        "Warning: --text plus permalink exceeds 280 chars; posting text without the link.",
      );
    }
  } else {
    const cleanText = cleanMarkdown(body);
    tweets = buildThread(cleanText, canonicalUrl);
  }

  console.log(
    `\nDraft for X/Twitter (${tweets.length} tweet${tweets.length > 1 ? "s" : ""}):`,
  );
  // X weights every URL as 23 chars (t.co), so show the weighted length.
  const weightedLength = (t) =>
    t.replace(/https?:\/\/\S+/g, "x".repeat(23)).length;
  tweets.forEach((chunk, i) => {
    console.log(
      `\n--- [Tweet ${i + 1}/${tweets.length}] (${weightedLength(chunk)}/280 weighted) ---`,
    );
    console.log(chunk);
  });

  if (images.length > 0) {
    console.log(`\nAttached media (${images.length}):`);
    images.forEach((img) => console.log(`- ${path.relative(REPO_ROOT, img)}`));
  }

  const hasTwitterCreds =
    process.env.TWITTER_API_KEY &&
    process.env.TWITTER_API_SECRET &&
    process.env.TWITTER_ACCESS_TOKEN &&
    process.env.TWITTER_ACCESS_TOKEN_SECRET;

  if (isDryRun && !viaBrowse) {
    console.log("\n[Status] Draft ready for review / manual publishing.");
    console.log(
      "To post without API keys, pass --via-browse (drives your logged-in browser via the browse CLI).",
    );
    console.log(
      "To enable automated 1-click posting, ensure all 4 keys are set in .env:",
    );
    console.log("- TWITTER_API_KEY");
    console.log("- TWITTER_API_SECRET");
    console.log("- TWITTER_ACCESS_TOKEN");
    console.log("- TWITTER_ACCESS_TOKEN_SECRET");
    console.log(`To link after manual posting:`);
    console.log(
      `node utils/syndicate-to-x.mjs "${path.relative(REPO_ROOT, targetFile)}" --set-url <tweet_url>`,
    );
    return;
  }

  if (viaBrowse) {
    let result;
    try {
      result = await postViaBrowse({
        tweets,
        images,
        reply: replyText,
        dryRun: isDryRun,
      });
    } catch (err) {
      console.error("\nBrowse transport failed:", err.message);
      process.exit(1);
    }

    if (result.dryRun) {
      console.log("\n[browse dry-run] Composer filled, nothing posted:");
      console.log(result.filled);
      console.log(`Images attached: ${result.images}`);
      console.log(
        "Close the composer tab to discard. Re-run without --dry-run to post for real.",
      );
      return;
    }

    const statusUrl =
      result.statusUrl ||
      (result.progress && result.progress.statusUrl) ||
      null;
    if (statusUrl) {
      // Persist even on partial failure so a re-run cannot double-post.
      await updateFrontmatterWithTweetUrl(targetFile, rawContent, statusUrl);
    }

    if (result.ok) {
      console.log("\nSuccessfully syndicated to X via browse!");
      console.log(`Thread URL: ${statusUrl}`);
      if (
        result.replyPosted ||
        (result.progress && result.progress.replyPosted)
      ) {
        console.log("Reply posted under the first tweet.");
      }
      console.log(
        `Updated ${path.relative(REPO_ROOT, targetFile)} with tweet_url: "${statusUrl}"`,
      );
      return;
    }

    console.error("\nBrowse posting failed:", result.error || "unknown error");
    if (statusUrl) {
      console.error(`Partial progress persisted to frontmatter: ${statusUrl}`);
      console.error(
        "Finish the remaining tweets manually, or re-run with --force.",
      );
    }
    process.exit(1);
  }

  if (!hasTwitterCreds) {
    console.log("\n[Status] Draft ready for review / manual publishing.");
    console.log("No Twitter API keys found in .env.");
    console.log("Option 1: post via your logged-in browser, no keys needed:");
    console.log(
      `  node utils/syndicate-to-x.mjs "${path.relative(REPO_ROOT, targetFile)}" --via-browse [--reply "text"]`,
    );
    console.log("Option 2: set all 4 keys in .env for direct API posting:");
    console.log("- TWITTER_API_KEY");
    console.log("- TWITTER_API_SECRET");
    console.log("- TWITTER_ACCESS_TOKEN");
    console.log("- TWITTER_ACCESS_TOKEN_SECRET");
    console.log(`To link after manual posting:`);
    console.log(
      `node utils/syndicate-to-x.mjs "${path.relative(REPO_ROOT, targetFile)}" --set-url <tweet_url>`,
    );
    return;
  }

  console.log("\nPosting live to X...");
  const client = new TwitterApi({
    appKey: process.env.TWITTER_API_KEY,
    appSecret: process.env.TWITTER_API_SECRET,
    accessToken: process.env.TWITTER_ACCESS_TOKEN,
    accessSecret: process.env.TWITTER_ACCESS_TOKEN_SECRET,
  });

  // Upload media if present (up to 4 images for the first tweet)
  let mediaIds = [];
  if (images.length > 0) {
    console.log(`Uploading ${Math.min(images.length, 4)} media asset(s)...`);
    for (const fullImgPath of images.slice(0, 4)) {
      const imgPath = path.relative(REPO_ROOT, fullImgPath);
      try {
        const mediaId = await client.v1.uploadMedia(fullImgPath);
        mediaIds.push(mediaId);
        console.log(`  Uploaded: ${imgPath} (media ID: ${mediaId})`);
      } catch (err) {
        console.warn(
          `  Warning: Failed to upload media ${imgPath}:`,
          err.message,
        );
      }
    }
  }

  let previousTweetId = null;
  let firstTweetUrl = null;
  let firstTweetId = null;

  for (let i = 0; i < tweets.length; i++) {
    const text = tweets[i];
    const payload = { text };

    if (i === 0 && mediaIds.length > 0) {
      payload.media = { media_ids: mediaIds };
    }

    if (previousTweetId) {
      payload.reply = { in_reply_to_tweet_id: previousTweetId };
    }

    console.log(`Publishing tweet ${i + 1}/${tweets.length}...`);
    const result = await client.v2.tweet(payload);
    const tweetId = result.data.id;
    previousTweetId = tweetId;

    if (i === 0) {
      firstTweetId = tweetId;
      let handle = "_carteakey";
      try {
        const me = await client.v2.me();
        if (me?.data?.username) handle = me.data.username;
      } catch (_) {}
      firstTweetUrl = `https://x.com/${handle}/status/${tweetId}`;
      // Persist immediately so a mid-thread failure can't lead to a double-post on re-run.
      await updateFrontmatterWithTweetUrl(
        targetFile,
        rawContent,
        firstTweetUrl,
      );
    }
  }

  if (replyText && firstTweetId) {
    console.log("Posting the reply under the first tweet...");
    await client.v2.tweet({
      text: replyText,
      reply: { in_reply_to_tweet_id: firstTweetId },
    });
    console.log("Reply posted.");
  }

  console.log(`\nSuccessfully syndicated to X!`);
  console.log(`Thread URL: ${firstTweetUrl}`);
  console.log(
    `Updated ${path.relative(REPO_ROOT, targetFile)} with tweet_url: "${firstTweetUrl}"`,
  );
}

main().catch((err) => {
  console.error("Syndication error:", err);
  process.exit(1);
});
