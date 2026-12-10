import { promises as fsPromises } from "fs";
import path from "path";

import Image, { generateHTML } from "@11ty/eleventy-img";
import "dotenv/config";

import { escapeHtml, mapSrcToPublicUrl } from "./helpers.mjs";
import {
  clearSocialImageCache,
  resolveSocialImage,
} from "../src/_utils/socialImage.js";

export { mapSrcToPublicUrl };

// Keep expensive transforms outside the clean publish directory. Eleventy Image
// keys its output by source contents and encoding options; publish only the
// derivatives requested during this build so removed artwork cannot linger.
export const IMAGE_CACHE_DIR = "./.cache/image-output";
const generatedImagePaths = new Set();

async function cachedImage(src, options) {
  const metadata = await Image(src, options);
  for (const variants of Object.values(metadata)) {
    for (const variant of variants) {
      if (variant.outputPath) generatedImagePaths.add(variant.outputPath);
    }
  }
  return metadata;
}

const POST_ASSET_EXTENSIONS = new Set([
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

export const OUTPUT_ROOT = path.resolve("_site");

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

async function isEleventyDataTemplate(filePath) {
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

export function responsiveImageFormats(src) {
  // Preserve alpha for PNG/WebP sources: medium-zoom clones the fallback <img>
  // outside <picture> (using its srcset), so a JPEG fallback flattens
  // transparent diagrams onto a solid black background when zoomed.
  return /\.(png|webp)$/i.test(src)
    ? ["avif", "webp", "png"]
    : ["avif", "webp", "jpeg"];
}

async function imageShortcode(src, alt, css, zoomSrc) {
  // Preserve animation for GIFs by bypassing transformation
  if (/\.gif$/i.test(src)) {
    return buildRemoteImageMarkup(mapSrcToPublicUrl(src), alt, css);
  }
  let metadata = await cachedImage(src, {
    widths: [400, 800, 1200, "auto"],
    formats: responsiveImageFormats(src),
    outputDir: `${IMAGE_CACHE_DIR}/`,
  });

  let imageAttributes = {
    class: css ?? "",
    alt,
    sizes: "(min-width: 768px) 720px, 100vw",
    loading: "lazy",
    decoding: "async",
    "data-zoomable": "",
  };

  if (zoomSrc) {
    imageAttributes["data-zoom-src"] = mapSrcToPublicUrl(zoomSrc);
  }

  return generateHTML(metadata, imageAttributes, {
    whitespaceMode: "inline",
  });
}

async function imageShortcodeWithCaptions(src, alt, css, caption) {
  // Preserve animation for GIFs by bypassing transformation
  if (/\.gif$/i.test(src)) {
    return wrapImageInFigure(
      buildRemoteImageMarkup(mapSrcToPublicUrl(src), alt, css),
      caption,
    );
  }
  let metadata = await cachedImage(src, {
    widths: [400, 800, 1200, "auto"],
    formats: responsiveImageFormats(src),
    outputDir: `${IMAGE_CACHE_DIR}/`,
  });

  let imageAttributes = {
    class: css ?? "",
    alt,
    sizes: "(min-width: 768px) 720px, 100vw",
    loading: "lazy",
    decoding: "async",
    "data-zoomable": "",
  };

  const imageMarkup = generateHTML(metadata, imageAttributes, {
    whitespaceMode: "inline",
  });

  return wrapImageInFigure(imageMarkup, caption);
}

// {% gallery [ { src, alt, caption }, ... ] %}
// A dense, uncropped masonry of images for a post (the "wall" archetype). Each
// item is processed like {% image_cc %}; layout lives in `.post-gallery`.
async function galleryShortcode(items = []) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return "";
  const figures = await Promise.all(
    list.map(async (item) => {
      const { src, alt = "", caption = "" } = item || {};
      if (!src) return "";
      const metadata = await cachedImage(src, {
        widths: [400, 800],
        formats: responsiveImageFormats(src),
        outputDir: `${IMAGE_CACHE_DIR}/`,
      });
      const imageMarkup = generateHTML(
        metadata,
        {
          alt,
          sizes: "(min-width: 768px) 240px, 50vw",
          loading: "lazy",
          decoding: "async",
          "data-zoomable": "",
        },
        { whitespaceMode: "inline" },
      );
      return `<figure>${imageMarkup}${caption ? `<figcaption>${caption}</figcaption>` : ""}</figure>`;
    }),
  );
  return `<div class="post-gallery not-prose">${figures.join("")}</div>`;
}

export async function generatePostThumbnailMetadata(src) {
  const sourcePath = src.startsWith("/img/") ? `./src/static${src}` : src;

  return cachedImage(sourcePath, {
    // One shared set covers 64px homepage images and 80/96px post cards,
    // including their high-density display sizes. Floor raised from 64 to
    // 96: these are fine line-art sketches recolored by the stamp-cobalt
    // accent filter, and downscaling to 64px blurred/lightened thin ink
    // strokes enough (measured: a source's darkest ~14/255 ink landed at
    // ~83/255 post-resize) that otherwise-identical filter values produced
    // visibly different hues on different sketches - the resize blur, not
    // the filter, was the inconsistency.
    widths: [96, 128, 192, 256],
    formats: ["avif", "webp", "auto"],
    outputDir: `${IMAGE_CACHE_DIR}/thumbnails/posts/`,
    urlPath: "/img/thumbnails/posts/",
  });
}

function postThumbnailMarkup(metadata, alt, css, displayWidth = 96) {
  const width = Number(displayWidth) || 96;

  return generateHTML(
    metadata,
    {
      class: css ?? "",
      alt,
      sizes: `${width}px`,
      loading: "lazy",
      decoding: "async",
    },
    {
      whitespaceMode: "inline",
    },
  );
}

async function postThumbnailShortcode(src, alt, css, displayWidth = 96) {
  const metadata = await generatePostThumbnailMetadata(src);
  return postThumbnailMarkup(metadata, alt, css, displayWidth);
}

// The hero sketch at the top of a post is the LCP candidate on every article
// page, and the source PNGs average ~400 KB. Serve AVIF/WebP at the size the
// layout actually paints (max-height 18rem) and fetch it at high priority.
async function postHeroShortcode(src, alt, css) {
  const sourcePath = src.startsWith("/img/") ? `./src/static${src}` : src;

  const metadata = await cachedImage(sourcePath, {
    widths: [288, 576],
    // No PNG fallback: at 576px it was 594 KB, almost the weight of the source
    // it replaces. Every browser that runs this site's JS-free baseline reads
    // WebP, and AVIF covers the rest of the modern set.
    formats: ["avif", "webp"],
    outputDir: `${IMAGE_CACHE_DIR}/heroes/posts/`,
    urlPath: "/img/heroes/posts/",
  });

  return generateHTML(
    metadata,
    {
      class: css ?? "",
      alt,
      sizes: "(min-width: 768px) 288px, 60vw",
      loading: "eager",
      decoding: "async",
      fetchpriority: "high",
    },
    { whitespaceMode: "inline" },
  );
}

async function postHeroPreloadShortcode(src) {
  if (!src) return "";
  const sourcePath = src.startsWith("/img/") ? `./src/static${src}` : src;

  try {
    const metadata = await cachedImage(sourcePath, {
      widths: [288, 576],
      formats: ["avif", "webp"],
      outputDir: `${IMAGE_CACHE_DIR}/heroes/posts/`,
      urlPath: "/img/heroes/posts/",
    });

    const format = metadata.avif || metadata.webp;
    if (format && format.length) {
      const srcset = format.map((entry) => entry.srcset).join(", ");
      const fallback = format[format.length - 1].url;
      const type = metadata.avif ? "image/avif" : "image/webp";
      return `<link rel="preload" as="image" href="${fallback}" imagesrcset="${srcset}" imagesizes="(min-width: 768px) 288px, 60vw" type="${type}" fetchpriority="high">`;
    }
  } catch (_e) {
    return "";
  }
  return "";
}

function remoteImageShortcode(src, alt, css) {
  return buildRemoteImageMarkup(src, alt, css);
}

function remoteImageShortcodeWithCaptions(src, alt, css, caption) {
  return wrapImageInFigure(buildRemoteImageMarkup(src, alt, css), caption);
}

function buildRemoteImageMarkup(src, alt, css) {
  return `<img src="${src}" alt="${alt ?? ""}" class="${css ?? ""}" loading="lazy" decoding="async" data-zoomable />`;
}

function wrapImageInFigure(imageMarkup, caption) {
  return `<figure>${imageMarkup}${caption ? `<figcaption class="font-thin italic">${caption}</figcaption>` : ""}</figure>`;
}

// {% diagram_card { src: "./src/static/img/diagrams/x.png", alt: "...", kicker: "...", title: "...", badge: "...", caption: "..." } %}
// Frames a hand-drawn diagram/chart image in the same card as progression_chart
// (kicker, title, badge, footer caption) so it can be annotated. kicker/title/
// badge/caption are trusted HTML, like progression_chart; alt is escaped.
async function diagramCardShortcode(opts = {}) {
  const {
    src,
    alt = "",
    kicker = "",
    title = "",
    badge = "",
    caption = "",
    css = "sketch-draw",
  } = opts;
  if (!src) return "";
  const metadata = await cachedImage(src, {
    widths: [400, 800, 1200, "auto"],
    formats: responsiveImageFormats(src),
    outputDir: `${IMAGE_CACHE_DIR}/`,
  });
  const imageMarkup = generateHTML(
    metadata,
    {
      class: css,
      alt,
      sizes: "(min-width: 768px) 720px, 100vw",
      loading: "lazy",
      decoding: "async",
      "data-zoomable": "",
    },
    { whitespaceMode: "inline" },
  );
  const lines = [
    `<figure class="data-card not-prose">`,
    `  <div class="data-card-head">`,
    `    <div>`,
    kicker ? `      <p class="data-card-kicker">${kicker}</p>` : ``,
    title ? `      <h3 class="data-card-title">${title}</h3>` : ``,
    `    </div>`,
    badge ? `    <span class="data-card-badge">${badge}</span>` : ``,
    `  </div>`,
    `  <div class="data-card-scroll data-card-diagram">${imageMarkup}</div>`,
    caption
      ? `  <figcaption class="data-card-foot">${caption}</figcaption>`
      : ``,
    `</figure>`,
  ];
  return lines.filter((line) => line.trim().length > 0).join("\n");
}

export function registerImages(eleventyConfig) {
  //Image Plugin
  eleventyConfig.addAsyncShortcode("image", imageShortcode);
  eleventyConfig.on("eleventy.before", clearSocialImageCache);
  eleventyConfig.addAsyncShortcode(
    "social_image_meta",
    async (source, alt, siteUrl) => {
      const preview = await resolveSocialImage(source, siteUrl, OUTPUT_ROOT);
      const escape = (value) => escapeHtml(String(value || ""));
      return `<meta property="og:image" content="${escape(preview.url)}" />
  ${preview.width ? `<meta property="og:image:width" content="${preview.width}" />` : ""}
  ${preview.height ? `<meta property="og:image:height" content="${preview.height}" />` : ""}
  <meta property="og:image:alt" content="${escape(alt)}" />
  <meta name="twitter:image" content="${escape(preview.url)}" />
  <meta name="twitter:image:alt" content="${escape(alt)}" />`;
    },
  );
  eleventyConfig.addAsyncShortcode("image_cc", imageShortcodeWithCaptions);
  eleventyConfig.addAsyncShortcode("gallery", galleryShortcode);
  eleventyConfig.addAsyncShortcode("post_thumbnail", postThumbnailShortcode);
  eleventyConfig.addAsyncShortcode("post_hero", postHeroShortcode);
  eleventyConfig.addAsyncShortcode(
    "post_hero_preload",
    postHeroPreloadShortcode,
  );
  eleventyConfig.addShortcode("post_thumbnail_markup", postThumbnailMarkup);
  eleventyConfig.addShortcode("remote_image", remoteImageShortcode);
  eleventyConfig.addShortcode(
    "remote_image_cc",
    remoteImageShortcodeWithCaptions,
  );

  // Generate thumbnails for gallery images
  async function galleryImageShortcode(src) {
    let metadata = await cachedImage(src, {
      widths: [400], // thumbnail width
      formats: ["webp"],
      outputDir: `${IMAGE_CACHE_DIR}/thumbnails/`,
      urlPath: "/img/thumbnails/",
      filenameFormat: function (id, src, width, format, options) {
        const extension = format;
        const name = src.split("/").pop().split(".")[0];
        return `${name}-${width}w.${extension}`;
      },
    });

    return metadata.webp[0].url;
  }

  eleventyConfig.addAsyncShortcode("thumbnail", galleryImageShortcode);
  eleventyConfig.addAsyncShortcode("diagram_card", diagramCardShortcode);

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

  eleventyConfig.on("eleventy.before", () => generatedImagePaths.clear());
  eleventyConfig.on("eleventy.after", async (event = {}) => {
    const outputDir = path.resolve(event?.directories?.output || "_site");
    await Promise.all(
      [...generatedImagePaths].map(async (source) => {
        const relativePath = path.relative(IMAGE_CACHE_DIR, source);
        const destination = path.join(outputDir, "img", relativePath);
        await fsPromises.mkdir(path.dirname(destination), { recursive: true });
        await fsPromises.copyFile(source, destination);
      }),
    );
  });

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
