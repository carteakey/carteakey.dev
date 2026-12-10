// Post attachments: the non-image files that ship next to a post's own output,
// plus the transform that rewrites their relative links in rendered HTML.
import path from "path";
import { promises as fsPromises } from "fs";

import { OUTPUT_ROOT } from "./env.mjs";

export const POST_ASSET_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".avif",
  ".svg",
  ".bmp",
  ".heic",
  ".heif",
  ".mp4",
  ".mp3",
  ".wav",
  ".ogg",
  ".webm",
  ".mov",
  ".pdf",
  ".txt",
  ".csv",
  ".json",
  ".yaml",
  ".yml",
  ".zip",
  ".tar",
  ".gz",
  ".tgz",
  ".bz2",
  ".7z",
  ".html",
  ".htm",
  ".xml",
  ".py",
  ".ipynb",
  ".js",
  ".ts",
  ".css",
]);

export function resolveRelativeUrl(url, options = {}) {
  if (typeof url !== "string") {
    return url;
  }

  if (!/^\.\.?(\/|$)/.test(url)) {
    return url;
  }

  const { sourceDir } = options;

  const urlMatch = url.match(/^([^?#]+)([?#].*)?$/);
  const relativePath = urlMatch?.[1] ?? url;
  const suffix = urlMatch?.[2] ?? "";

  if (!sourceDir) {
    const fallback = path.posix.normalize(
      path.posix.join(options.baseDir ?? "/", relativePath),
    );
    const absolute = fallback.startsWith("/") ? fallback : `/${fallback}`;
    return `${absolute}${suffix}`;
  }

  const resolved = path.posix.normalize(
    path.posix.join(sourceDir, relativePath),
  );

  let sitePath;
  if (resolved.startsWith("src/posts/")) {
    sitePath = resolved.replace(/^src\/posts/, "/blog");
  } else if (resolved.startsWith("src/")) {
    sitePath = resolved.replace(/^src\//, "/");
  } else {
    sitePath = `/${resolved}`;
  }

  return `${sitePath}${suffix}`;
}

export async function isEleventyDataTemplate(filePath) {
  // Files like src/posts/posts.json configure a rendered page instead of shipping
  // an attachment, so they must not be copied next to the post output.
  if (!/\.json$/i.test(filePath)) return false;
  try {
    const parsed = JSON.parse(await fsPromises.readFile(filePath, "utf8"));
    return Boolean(
      parsed &&
      typeof parsed === "object" &&
      (parsed.layout || parsed.permalink),
    );
  } catch {
    return false;
  }
}

export async function copyPostAssets(srcDir, destDir) {
  let entries;
  try {
    entries = await fsPromises.readdir(srcDir, { withFileTypes: true });
  } catch (_) {
    return;
  }

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      await copyPostAssets(srcPath, destPath);
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    const extension = path.extname(entry.name).toLowerCase();
    if (!POST_ASSET_EXTENSIONS.has(extension)) {
      continue;
    }

    if (await isEleventyDataTemplate(srcPath)) {
      continue;
    }

    await fsPromises.mkdir(path.dirname(destPath), { recursive: true });
    await fsPromises.copyFile(srcPath, destPath);
  }
}

// Rewrites relative asset links and the legacy /posts/ asset prefix.
export function registerPostAssets(eleventyConfig) {
  eleventyConfig.addTransform(
    "normalizePostAssetLinks",
    function (content, outputPath) {
      if (!outputPath || !outputPath.endsWith(".html")) {
        return content;
      }

      const relativeOutput = path
        .relative(OUTPUT_ROOT, outputPath)
        .split(path.sep)
        .join("/");
      const directoryName = path.posix.dirname(relativeOutput);
      const baseDir = directoryName === "." ? "/" : `/${directoryName}`;

      let sourceDir;
      const inputPath = this?.page?.inputPath;
      if (inputPath) {
        const relativeInput = path
          .relative(process.cwd(), inputPath)
          .split(path.sep)
          .join("/");
        const inputDirectory = path.posix.dirname(relativeInput);
        if (inputDirectory && inputDirectory !== ".") {
          sourceDir = inputDirectory;
        }
      }

      let transformed = content.replace(
        /\b(href|src)=("|')([.]{1,2}\/(?:[^"']*))("|')/g,
        (match, attr, quoteStart, url, quoteEnd) => {
          const normalized = resolveRelativeUrl(url, { sourceDir, baseDir });
          return `${attr}=${quoteStart}${normalized}${quoteEnd}`;
        },
      );

      transformed = transformed.replace(
        /\b(href|src)=("|')\/posts\/(?!\s)([^"']*)("|')/g,
        (match, attr, quoteStart, rest, quoteEnd) => {
          return `${attr}=${quoteStart}/blog/${rest}${quoteEnd}`;
        },
      );

      return transformed;
    },
  );

  eleventyConfig.on("eleventy.after", async (event = {}) => {
    // Post attachments are served from the post's own output directory. Copying
    // them a second time under /posts/ doubled every screenshot in the deploy.
    const srcDir = path.resolve("src/posts");
    const outputDir = path.resolve(event?.directories?.output || "_site");
    const destDirs = [path.join(outputDir, "blog")];

    try {
      for (const destDir of destDirs) {
        await fsPromises.mkdir(destDir, { recursive: true });
        await copyPostAssets(srcDir, destDir);
      }
    } catch (error) {
      console.warn("Failed to copy post assets", error);
    }
  });
}
