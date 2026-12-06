import { readFileSync, readdirSync, promises as fsPromises } from "fs";
import path from "path";
import { load } from "js-yaml";

import { DateTime } from "luxon";
import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import { full as emoji } from "markdown-it-emoji";

import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import pluginNavigation from "@11ty/eleventy-navigation";
import eleventyPluginFeathericons from "eleventy-plugin-feathericons";
import pluginTOC from "eleventy-plugin-toc";
import { EleventyRenderPlugin } from "@11ty/eleventy";
import { EleventyHtmlBasePlugin } from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";

import Image, { generateHTML } from "@11ty/eleventy-img";
import "dotenv/config";
import upvotesData from "./src/_data/upvotes.js";
import { chart } from "./utils/charts.mjs";
import { buildAskCorpus } from "./utils/ask-corpus.mjs";
import { createBacklinks } from "./utils/backlinks.mjs";
import {
  clearSocialImageCache,
  resolveSocialImage,
} from "./src/_utils/socialImage.js";

// Keep expensive transforms outside the clean publish directory. Eleventy Image
// keys its output by source contents and encoding options; publish only the
// derivatives requested during this build so removed artwork cannot linger.
const IMAGE_CACHE_DIR = "./.cache/image-output";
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

const IS_PRODUCTION_BUILD =
  process.env.ELEVENTY_ENV === "production" ||
  process.env.CONTEXT === "production" ||
  process.env.NODE_ENV === "production";

const SHOW_HIDDEN_CONTENT =
  process.env.SHOW_HIDDEN === "true" || !IS_PRODUCTION_BUILD;

function shouldHideContent(item) {
  return item?.data?.hidden === true && !SHOW_HIDDEN_CONTENT;
}

function isVisibleContent(item, now = new Date()) {
  return !shouldHideContent(item) && (!item?.date || !(item.date > now));
}

function archiveDateTime(dateInput) {
  if (typeof dateInput === "string") {
    return DateTime.fromISO(dateInput);
  }
  if (dateInput instanceof Date) {
    return DateTime.fromJSDate(dateInput);
  }
  return DateTime.fromISO(dateInput.toString());
}

function archiveDateSegment(dateInput) {
  if (typeof dateInput === "string") {
    return dateInput;
  }
  if (dateInput instanceof Date) {
    return DateTime.fromJSDate(dateInput).toFormat("yyyy-MM-dd");
  }
  return dateInput.toString();
}

function dateTimeFromInput(dateInput, options = {}) {
  if (dateInput instanceof DateTime) {
    return dateInput;
  }
  if (dateInput instanceof Date) {
    const isUtcDateOnly =
      !options.zone &&
      dateInput.getUTCHours() === 0 &&
      dateInput.getUTCMinutes() === 0 &&
      dateInput.getUTCSeconds() === 0 &&
      dateInput.getUTCMilliseconds() === 0;
    if (isUtcDateOnly) {
      return DateTime.fromJSDate(dateInput, { zone: "utc" });
    }
    return DateTime.fromJSDate(dateInput, options);
  }
  if (typeof dateInput === "string") {
    const parsed = DateTime.fromISO(dateInput, options);
    if (parsed.isValid) {
      return parsed;
    }

    return DateTime.fromJSDate(new Date(dateInput), options);
  }
  if (typeof dateInput === "number") {
    return DateTime.fromMillis(dateInput, options);
  }

  return DateTime.invalid("invalid input");
}

function stripHtmlToText(content = "") {
  return String(content)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function markdownItFootnotes(md) {
  const normalizeLabel = (label) =>
    String(label || "")
      .trim()
      .toLowerCase();
  const safeId = (label, number) => {
    const slug = normalizeLabel(label)
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return slug || String(number);
  };

  const ensureStore = (env) => {
    env.footnotes = env.footnotes || {
      defs: {},
      order: [],
      refs: {},
    };
    return env.footnotes;
  };

  md.block.ruler.before(
    "paragraph",
    "footnote_def",
    (state, startLine, endLine, silent) => {
      const start = state.bMarks[startLine] + state.tShift[startLine];
      const max = state.eMarks[startLine];
      const line = state.src.slice(start, max);
      const match = line.match(/^\[\^([^\]]+)\]:\s*(.*)$/);

      if (!match) return false;
      if (silent) return true;

      const label = normalizeLabel(match[1]);
      const lines = [match[2]];
      let nextLine = startLine + 1;

      while (nextLine < endLine) {
        const lineStart = state.bMarks[nextLine] + state.tShift[nextLine];
        const lineEnd = state.eMarks[nextLine];
        const next = state.src.slice(lineStart, lineEnd);
        const isContinuation = state.sCount[nextLine] - state.blkIndent >= 4;

        if (!isContinuation) break;

        lines.push(next.replace(/^ {0,4}/, ""));
        nextLine += 1;
      }

      const store = ensureStore(state.env);
      store.defs[label] = lines.join("\n").trim();
      state.line = nextLine;
      return true;
    },
  );

  md.inline.ruler.after("image", "footnote_ref", (state, silent) => {
    if (
      state.src.charCodeAt(state.pos) !== 0x5b ||
      state.src.charCodeAt(state.pos + 1) !== 0x5e
    ) {
      return false;
    }

    const end = state.src.indexOf("]", state.pos + 2);
    if (end < 0) return false;

    const rawLabel = state.src.slice(state.pos + 2, end);
    const label = normalizeLabel(rawLabel);
    if (!label) return false;

    if (!silent) {
      const store = ensureStore(state.env);

      if (!store.refs[label]) {
        const number = store.order.length + 1;
        store.refs[label] = {
          label,
          number,
          id: safeId(label, number),
        };
        store.order.push(label);
      }

      const token = state.push("footnote_ref", "sup", 0);
      token.meta = store.refs[label];
    }

    state.pos = end + 1;
    return true;
  });

  md.core.ruler.after("inline", "footnote_tail", (state) => {
    if (state.env.footnotesRendering) return;

    const store = state.env.footnotes;
    if (!store?.order?.length) return;

    const items = store.order
      .map((label) => store.refs[label])
      .filter(Boolean)
      .map((ref) => {
        let body = md.utils.escapeHtml(ref.label);

        if (store.defs[ref.label]) {
          state.env.footnotesRendering = true;
          try {
            body = md.renderInline(store.defs[ref.label], state.env);
          } finally {
            state.env.footnotesRendering = false;
          }
        }

        return `<li id="fn-${ref.id}">${body} <a class="footnote-backref" href="#fnref-${ref.id}" aria-label="Back to reference">back</a></li>`;
      })
      .join("\n");

    const token = new state.Token("html_block", "", 0);
    token.content = `<section class="footnotes" role="doc-endnotes" aria-labelledby="footnote-label">\n<p id="footnote-label" class="sr-only">Footnotes</p>\n<ol>\n${items}\n</ol>\n</section>\n`;
    state.tokens.push(token);
  });

  md.renderer.rules.footnote_ref = (tokens, idx) => {
    const ref = tokens[idx].meta;
    return `<sup class="footnote-ref" id="fnref-${ref.id}"><a href="#fn-${ref.id}" role="doc-noteref">${ref.number}</a></sup>`;
  };
}

function mapSrcToPublicUrl(src) {
  // If already an absolute URL or starts with site public path, return as-is
  if (/^https?:\/\//i.test(src) || src.startsWith("/")) {
    return src;
  }
  // Map common source path to passthrough public path
  if (src.startsWith("./src/static/img")) {
    return src.replace("./src/static/img", "/img");
  }
  // Default: return unchanged
  return src;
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

const OUTPUT_ROOT = path.resolve("_site");

function resolveRelativeUrl(url, options = {}) {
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

async function copyPostAssets(srcDir, destDir) {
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

function responsiveImageFormats(src) {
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

async function generatePostThumbnailMetadata(src) {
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

export const config = {
  pathPrefix: "/",
  // Control which files Eleventy will process
  // e.g.: *.md, *.njk, *.html, *.liquid
  templateFormats: ["md", "njk", "html", "liquid"],

  // Pre-process *.md files with: (default: `liquid`)
  markdownTemplateEngine: "njk",

  // Pre-process *.html files with: (default: `liquid`)
  htmlTemplateEngine: "njk",
  dir: {
    input: "src",
    includes: "_includes",
    data: "_data",
    output: "_site",
  },
};

export default function (eleventyConfig) {
  // Backlinks: "Linked from" lists, built once per build from content entries.
  const backlinks = createBacklinks({ shouldHide: shouldHideContent });
  eleventyConfig.on("eleventy.before", () => backlinks.reset());
  eleventyConfig.addFilter("backlinks", (url, all) =>
    backlinks.lookup(url, all),
  );
  eleventyConfig.addGlobalData("isDev", !IS_PRODUCTION_BUILD);
  eleventyConfig.addGlobalData("currentYear", new Date().getFullYear());
  eleventyConfig.addGlobalData("showHiddenContent", SHOW_HIDDEN_CONTENT);
  eleventyConfig.addGlobalData("memes", () => {
    try {
      return load(readFileSync("src/_data/ai-memes.yaml", "utf-8"));
    } catch (_) {
      return [];
    }
  });
  eleventyConfig.addGlobalData("eleventyComputed", {
    permalink: (data = {}) => {
      if (data.hidden === true && !SHOW_HIDDEN_CONTENT) {
        return false;
      }
      return data.permalink;
    },
  });

  eleventyConfig.setTemplateFormats("md,njk,html,liquid");
  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);
  eleventyConfig.addWatchTarget("./src/**/*/*.css");
  // Copy the `img` and `css` folders to the output
  // Copy all static images (includes subfolders like /static/img/vibes)
  eleventyConfig.addPassthroughCopy({ "./src/static/img": "/img/" });
  eleventyConfig.addPassthroughCopy({ "./src/static/assets": "/assets" });
  eleventyConfig.addPassthroughCopy({
    "./src/static/css/prism": "/static/css/prism",
  });
  eleventyConfig.addPassthroughCopy({ "./src/static/js": "/static/js" });
  eleventyConfig.addPassthroughCopy("./src/_redirects");
  eleventyConfig.addPassthroughCopy(
    "./src/static/Kartikey_Chauhan_Resume_2023.pdf",
  );
  eleventyConfig.addPassthroughCopy({ "./src/static/img/favicon": "/" });
  eleventyConfig.addPassthroughCopy({
    "./src/admin/config.yml": "./admin/config.yml",
  });
  eleventyConfig.addPassthroughCopy({ "./src/static/fonts": "/static/fonts" });

  // Add plugins
  eleventyConfig.addPlugin(syntaxHighlight);
  eleventyConfig.addPlugin(pluginNavigation);
  eleventyConfig.addPlugin(eleventyPluginFeathericons);
  eleventyConfig.addPlugin(EleventyRenderPlugin);
  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom", // Specify Atom feed
    outputPath: "/feed.xml", // Desired output path
    collection: {
      name: "posts", // Use the 'posts' collection
      limit: 0, // Include all posts (0 = no limit)
    },
    metadata: {
      language: "en", // From site metadata
      title: "carteakey.dev", // From site metadata
      subtitle: "Data Science, Python, SQL, Linux", // From site metadata
      base: "https://carteakey.dev/", // From site metadata (metadata.url)
      author: {
        name: "Kartikey Chauhan", // From site metadata
        email: "carteakey.dev@gmail.com", // Updated email
      },
    },
  });

  // https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string
  eleventyConfig.addFilter("htmlDateString", (dateObj) => {
    const dateTime = dateTimeFromInput(dateObj, { zone: "utc" });
    return dateTime.isValid ? dateTime.toFormat("yyyy-LL-dd") : "";
  });

  eleventyConfig.addFilter("postDate", (dateObj) => {
    return DateTime.fromJSDate(dateObj).toLocaleString(DateTime.DATE_MED);
  });

  eleventyConfig.addFilter("formatDate", (dateObj) => {
    return DateTime.fromISO(dateObj).toFormat("MMM-yy");
  });

  eleventyConfig.addFilter("absoluteUrl", (url, base) => {
    if (!url) return base;
    try {
      return new URL(url, base).toString();
    } catch (_) {
      return `${base}${url}`;
    }
  });

  // Curated data lists (bookmarks, projects, uses, quotes, now items, random facts):
  // an entry with `enabled: false` stays in the data file as a draft but never renders.
  // Entries without the flag, including plain strings, are enabled.
  eleventyConfig.addFilter("enabled", (items) =>
    Array.isArray(items)
      ? items.filter(
          (item) =>
            !(item && typeof item === "object" && item.enabled === false),
        )
      : items,
  );

  // /projects: the GitHub table lists the repos that are not already curated above.
  eleventyConfig.addFilter("excludeRepos", (repos, names = []) => {
    const curated = new Set(names.map((name) => name.toLowerCase()));
    return (repos || []).filter(
      (repo) => !curated.has((repo.repo_name || "").toLowerCase()),
    );
  });

  // agentcart (/ask/) retrieval corpus: public Markdown chunks + inverted index.
  eleventyConfig.addFilter("askCorpus", (items) =>
    JSON.stringify(buildAskCorpus(items)),
  );

  eleventyConfig.addFilter("readableDate", (dateObj) => {
    const dateTime = dateTimeFromInput(dateObj);
    return dateTime.isValid ? dateTime.toFormat("MMM d, yyyy") : "";
  });
  eleventyConfig.addFilter("shortDate", (dateObj, format = "MMM d") => {
    const dateTime = dateTimeFromInput(dateObj);
    return dateTime.isValid ? dateTime.toFormat(format) : "";
  });

  // Collection engine (components/collection-index.njk, configured per page in
  // src/_data/collectionViews.yaml).
  const collectionDate = (item, config) =>
    config.sort === "published" && item.original?.date
      ? item.original.date
      : item.date;

  eleventyConfig.addFilter("collectionItems", (feed, config) => {
    const types = [].concat(config.types || []);
    const items = (feed || []).filter((item) => types.includes(item.type));
    if (config.sort !== "published") return items;
    return [...items].sort(
      (a, b) =>
        (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
        collectionDate(b, config) - collectionDate(a, config),
    );
  });

  eleventyConfig.addFilter("collectionDate", collectionDate);

  // Groups for the list view: pinned first, then year or first letter.
  eleventyConfig.addFilter("collectionGroups", (items, config) => {
    if (!config.group || config.group === "none") {
      return [{ id: null, kind: null, label: null, items }];
    }
    const groups = new Map();
    for (const item of items) {
      let id, kind, label;
      if (item.pinned) {
        [id, kind, label] = ["pinned", "pinned", "Pinned"];
      } else if (config.group === "year") {
        const year = String(collectionDate(item, config).getFullYear());
        [id, kind, label] = [`year-${year}`, "year", year];
      } else {
        const letter = (item.title || "#").charAt(0).toUpperCase();
        [id, kind, label] = [
          `letter-${letter.toLowerCase()}`,
          "letter",
          letter,
        ];
      }
      if (!groups.has(id)) groups.set(id, { id, kind, label, items: [] });
      groups.get(id).items.push(item);
    }
    const ordered = [...groups.values()];
    if (config.group === "alpha") {
      ordered.sort((a, b) =>
        a.kind === "pinned"
          ? -1
          : b.kind === "pinned"
            ? 1
            : a.label.localeCompare(b.label),
      );
    }
    return ordered;
  });

  // Title, summary, tags and the start of the body (the old Snippets search
  // matched a 160-character excerpt, so commands inside a snippet are findable).
  // A page can render before an item's own content does (Eleventy then throws
  // on templateContent); those items are searchable by metadata only.
  const bodyExcerpt = (item) => {
    try {
      return stripHtmlToText(item.original?.templateContent || "").slice(
        0,
        160,
      );
    } catch {
      return "";
    }
  };
  eleventyConfig.addFilter("collectionSearchText", (item) =>
    [
      item.title,
      item.summary,
      item.language,
      ...(item.tags || []),
      bodyExcerpt(item),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .replace(/[&<>"]/g, ""),
  );

  const TYPE_LABELS = {
    post: "Posts",
    review: "Reviews",
    snippet: "Snippets",
    note: "Notes",
    til: "TIL",
    folio: "Folio",
    now: "Now",
    photo: "Photos",
    quotation: "Quotations",
    lexicon: "Lexicon",
    tool: "Tools",
  };
  eleventyConfig.addFilter(
    "collectionTypeLabel",
    (type) => TYPE_LABELS[type] || type,
  );

  const VIEW_OPTIONS = {
    stream: { value: "stream", label: "Stream view", icon: "activity" },
    list: { value: "list", label: "List view", icon: "list" },
    grid: { value: "grid", label: "Wall view", icon: "grid" },
  };
  eleventyConfig.addFilter("viewToggleOptions", (views) =>
    (views || []).map((view) => VIEW_OPTIONS[view]),
  );

  // Archive-specific date filters
  eleventyConfig.addFilter("archiveTitle", (dateInput) => {
    return `Now (${archiveDateTime(dateInput).toFormat("MMM d, yyyy")})`;
  });

  eleventyConfig.addFilter("archiveHeading", (dateInput) => {
    return archiveDateTime(dateInput).toFormat("MMM d, yyyy");
  });

  eleventyConfig.addFilter("archivePermalink", (dateInput) => {
    return `/now/archive/${archiveDateSegment(dateInput)}/`;
  });

  eleventyConfig.addFilter("archiveReadableDate", (dateInput) => {
    return archiveDateTime(dateInput).toFormat("MMM d, yyyy");
  });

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

  // Get the first `n` elements of a collection.
  eleventyConfig.addFilter("head", (array, n) => {
    if (!Array.isArray(array) || array.length === 0) {
      return [];
    }
    if (n < 0) {
      return array.slice(n);
    }

    return array.slice(0, n);
  });

  function filterTagList(tags) {
    return (tags || []).filter(
      (tag) =>
        [
          "all",
          "nav",
          "post",
          "posts",
          "snippets",
          "agent-skills",
          "prompts",
          "quotations",
          "now",
        ].indexOf(tag) === -1,
    );
  }

  eleventyConfig.addFilter("filterTagList", filterTagList);

  // Sort tags by post count (descending)
  eleventyConfig.addFilter("sortTagsByCount", function (tagList, collections) {
    return tagList
      .map((tag) => ({
        name: tag,
        count: (collections[tag] || []).filter(
          (post) => !shouldHideContent(post),
        ).length,
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
  });

  // Add split filter for breadcrumbs
  eleventyConfig.addFilter("split", function (str, separator) {
    if (typeof str !== "string") return [];
    return str.split(separator);
  });

  // Add utility filters for stats page
  eleventyConfig.addFilter("max", function (value, max) {
    return Math.max(value, max);
  });

  eleventyConfig.addFilter("min", function (value, max) {
    return Math.min(value, max);
  });

  eleventyConfig.addFilter("round", function (value, decimals = 0) {
    return decimals === 0
      ? Math.round(value)
      : Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
  });

  eleventyConfig.addFilter("localeNumber", function (value) {
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString("en-US") : value;
  });

  eleventyConfig.addFilter("uniq", function (array) {
    return [...new Set(array)];
  });

  eleventyConfig.addFilter("map", function (array, property) {
    return array.map((item) => item[property]);
  });

  eleventyConfig.addFilter("flat", function (array) {
    return array.flat();
  });

  const parseHostname = (value) => {
    if (!value) return "";
    try {
      const normalized = String(value).trim();
      if (!normalized) return "";
      const url = normalized.startsWith("http")
        ? new URL(normalized)
        : new URL(`https://${normalized}`);
      return url.hostname.replace(/^www\./, "");
    } catch (error) {
      return "";
    }
  };

  eleventyConfig.addFilter("domainFromUrl", function (value) {
    return parseHostname(value);
  });

  eleventyConfig.addFilter("domainInitial", function (value) {
    const domain = parseHostname(value);
    return domain ? domain[0].toUpperCase() : "#";
  });

  eleventyConfig.addFilter("faviconUrl", function (value) {
    const domain = parseHostname(value);
    return domain ? `https://icons.duckduckgo.com/ip3/${domain}.ico` : null;
  });

  eleventyConfig.addFilter("date", function (date, format) {
    if (!date) return "";
    // "now" is the build time ("now" | date("Y")); new Date("now") is Invalid Date.
    const dateObj =
      date === "now"
        ? new Date()
        : typeof date === "string"
          ? new Date(date)
          : date;

    // Simple date formatting - extend as needed
    if (format === 'MMMM d, yyyy "at" h:mm a') {
      return dateObj.toLocaleString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    }
    // PHP-style format chars
    if (format === "Y") return dateObj.getFullYear().toString();
    if (format === "n") return (dateObj.getMonth() + 1).toString();
    if (format === "X") return Math.floor(dateObj.getTime() / 1000).toString();
    if (format === "MMM d")
      return dateObj.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    if (format === "h:mm a")
      return dateObj.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    if (format === "YYYY") return dateObj.getFullYear().toString();
    if (format === "MMM d, yyyy")
      return dateObj.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

    return dateObj.toLocaleDateString();
  });

  eleventyConfig.addFilter("truncate", function (str, length = 100) {
    if (!str || str.length <= length) return str;
    return str.substring(0, length) + "...";
  });

  // Note: 'uniq' and 'head' filters are already defined above

  eleventyConfig.addFilter("keys", function (obj) {
    return Object.keys(obj);
  });

  // Format number with commas (e.g. 12345 → "12,345")
  eleventyConfig.addFilter("numberString", function (n) {
    return Number(n).toLocaleString("en-US");
  });

  // Merge two objects (for building maps in templates)
  eleventyConfig.addFilter("merge", function (obj, extra) {
    return Object.assign({}, obj, extra);
  });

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

  // Add reading time filter (estimates based on average reading speed of 200 words per minute)
  eleventyConfig.addFilter("readingTime", function (content) {
    if (!content) return "1 min read";

    const text = stripHtmlToText(content);
    const wordCount = text
      .split(/\s+/)
      .filter((word) => word.length > 0).length;

    // Average reading speed: 200 words per minute
    const readingTimeMinutes = Math.ceil(wordCount / 200);

    if (readingTimeMinutes === 1) {
      return "1 min read";
    } else {
      return `${readingTimeMinutes} min read`;
    }
  });

  // Word count filter (returns raw number)
  eleventyConfig.addFilter("wordCount", function (content) {
    if (!content) return 0;
    const text = stripHtmlToText(content);
    return text.split(/\s+/).filter((word) => word.length > 0).length;
  });

  eleventyConfig.addFilter("plainText", function (content) {
    return stripHtmlToText(content);
  });

  eleventyConfig.addFilter("excerptWords", function (content, limit = 300) {
    const words = stripHtmlToText(content).split(/\s+/).filter(Boolean);
    const excerpt = words.slice(0, limit).join(" ");
    return words.length > limit ? `${excerpt}...` : excerpt;
  });

  eleventyConfig.addFilter("isoReadingDuration", function (content) {
    const words = stripHtmlToText(content).split(/\s+/).filter(Boolean).length;
    return `PT${Math.max(1, Math.ceil(words / 200))}M`;
  });

  // Helper for safe content access in Eleventy 3.x to avoid PrematureUseError
  const getSafeContent = (item) => {
    if (!item) return "";
    try {
      return item.templateContent || "";
    } catch (e) {
      let content = item.rawInput || "";
      if (content.startsWith("---")) {
        const parts = content.split("---");
        if (parts.length > 2) {
          content = parts.slice(2).join("---");
        }
      }
      return content;
    }
  };

  // Safe content filter for use in templates
  eleventyConfig.addFilter("safeContent", getSafeContent);

  // Sum word counts across a collection of posts (using templateContent)
  eleventyConfig.addFilter("sumWordCounts", function (posts) {
    if (!Array.isArray(posts)) return 0;
    return posts.reduce((total, post) => {
      const content = getSafeContent(post);
      const text = stripHtmlToText(content);
      return total + text.split(/\s+/).filter((w) => w.length > 0).length;
    }, 0);
  });

  // Group collection items by year, return { year: count } map
  eleventyConfig.addFilter("countByYear", function (posts) {
    if (!Array.isArray(posts)) return {};
    const map = {};
    for (const post of posts) {
      const yr = new Date(post.date).getFullYear().toString();
      map[yr] = (map[yr] || 0) + 1;
    }
    return map;
  });

  // Count posts in a given year+month (both strings like "2026", "2")
  // Year x month counts for a publishing heatmap: newest year first, Jan-Dec columns.
  eleventyConfig.addFilter("countByYearMonth", function (...lists) {
    const counts = {};
    for (const item of lists.flat()) {
      if (!item?.date) continue;
      const d = new Date(item.date);
      const yr = d.getFullYear();
      counts[yr] ??= Array(12).fill(0);
      counts[yr][d.getMonth()] += 1;
    }
    const rows = Object.keys(counts).sort().reverse();
    const matrix = rows.map((yr) => counts[yr]);
    let peak = { year: "", month: 0, count: 0 };
    rows.forEach((yr, ri) =>
      matrix[ri].forEach((c, mi) => {
        if (c > peak.count) peak = { year: yr, month: mi, count: c };
      }),
    );
    const cols = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return {
      rows,
      cols,
      matrix,
      peak: { ...peak, label: `${cols[peak.month]} ${peak.year}` },
    };
  });

  eleventyConfig.addFilter("countInYearMonth", function (posts, year, month) {
    if (!Array.isArray(posts)) return 0;
    return posts.filter((p) => {
      const d = new Date(p.date);
      return (
        d.getFullYear().toString() === year &&
        (d.getMonth() + 1).toString() === month
      );
    }).length;
  });

  // Sort posts by date descending regardless of pinned status
  eleventyConfig.addFilter("sortByDate", function (posts) {
    if (!Array.isArray(posts)) return posts;
    return [...posts].sort((a, b) => new Date(b.date) - new Date(a.date));
  });

  // Compute authorship statistics across collections
  eleventyConfig.addFilter(
    "computeAuthorship",
    function (posts, snippets, notes) {
      const items = [...(posts || []), ...(snippets || []), ...(notes || [])];
      let human = 0,
        assisted = 0,
        generated = 0,
        unclassified = 0;
      items.forEach((item) => {
        const auth = item.data?.authored_by || item.authored_by;
        if (auth === "human") human++;
        else if (auth === "ai-assisted") assisted++;
        else if (auth === "ai-generated") generated++;
        else unclassified++;
      });
      const total = human + assisted + generated + unclassified;
      return {
        human,
        assisted,
        generated,
        unclassified,
        total,
        pctHuman: total ? Math.round((human / total) * 100) : 0,
        pctAssisted: total ? Math.round((assisted / total) * 100) : 0,
        pctGenerated: total ? Math.round((generated / total) * 100) : 0,
        pctUnclassified: total ? Math.round((unclassified / total) * 100) : 0,
      };
    },
  );

  // Generate a chronological timeline array of recent writings
  eleventyConfig.addFilter(
    "writingsTimeline",
    function (posts, snippets, notes, limit = 15) {
      const items = [];
      const addItems = (arr, typeName) => {
        (arr || []).forEach((item) => {
          items.push({
            title: item.data?.title || item.title || "Untitled",
            date: item.date,
            url: item.url,
            type: typeName,
            authored_by: item.data?.authored_by || item.authored_by || null,
          });
        });
      };
      addItems(posts, "post");
      addItems(snippets, "snippet");
      addItems(notes, "note");
      return items
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, limit);
    },
  );

  // Add snippet tags collection
  eleventyConfig.addCollection("snippetTags", function (collection) {
    let tagSet = new Set();
    collection.getFilteredByTag("snippets").forEach((item) => {
      (item.data.tags || []).forEach((tag) => {
        if (tag !== "snippets") {
          tagSet.add(tag);
        }
      });
    });
    return [...tagSet];
  });

  eleventyConfig.addCollection("snippets", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/snippets/**/*.md")
      .filter((snippet) => isVisibleContent(snippet, now))
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("agentSkills", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/skill-library/**/*.md")
      .filter((skill) => isVisibleContent(skill, now))
      .sort((a, b) => b.date - a.date);
  });

  // Create an array of all tags (excluding snippet tags)
  eleventyConfig.addCollection("tagList", function (collection) {
    let tagSet = new Set();
    collection
      .getAll()
      .filter((item) => !item.data.tags?.includes("snippets")) // Only include non-snippet content
      .filter((item) => !shouldHideContent(item))
      .forEach((item) => {
        (item.data.tags || []).forEach((tag) => tagSet.add(tag));
      });

    return filterTagList([...tagSet]);
  });

  // Custom posts collection: hide hidden posts in production, show them in dev.
  eleventyConfig.addCollection("posts", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/posts/**/*.md")
      .filter((post) => isVisibleContent(post, now))
      .sort((a, b) => {
        // Pinned posts first, then by date (newest first)
        const aPinned = a.data.pinned ? 1 : 0;
        const bPinned = b.data.pinned ? 1 : 0;
        if (aPinned !== bPinned) return bPinned - aPinned;
        return b.date - a.date;
      });
  });

  eleventyConfig.addCollection("pinnedPosts", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/posts/**/*.md")
      .filter(
        (post) => isVisibleContent(post, now) && post.data.pinned === true,
      )
      .sort((a, b) => b.date - a.date);
  });

  // Product reviews and buying essays live outside the main writing archive.
  eleventyConfig.addCollection("reviews", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/reviews/**/*.md")
      .filter((review) => isVisibleContent(review, now))
      .sort((a, b) => b.date - a.date);
  });

  eleventyConfig.addCollection("prompts", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByTag("prompts")
      .filter((prompt) => isVisibleContent(prompt, now))
      .sort((a, b) => b.date - a.date);
  });

  // Featured post: pick the best post with featured: true from the posts collection
  eleventyConfig.addCollection("featuredPost", function (collectionApi) {
    const now = new Date();
    const posts = collectionApi
      .getFilteredByGlob("./src/posts/**/*.md")
      .filter(
        (post) =>
          isVisibleContent(post, now) &&
          post.data.draft !== true &&
          post.data.featured,
      );

    // Sort by weight (lower first), then by updated/date (newest first)
    posts.sort((a, b) => {
      const wA =
        (typeof a.data.featured === "object"
          ? a.data.featured.weight
          : undefined) ?? Infinity;
      const wB =
        (typeof b.data.featured === "object"
          ? b.data.featured.weight
          : undefined) ?? Infinity;
      if (wA !== wB) return wA - wB;
      const dateA = new Date(a.data.updated || a.date).getTime() || 0;
      const dateB = new Date(b.data.updated || b.date).getTime() || 0;
      return dateB - dateA;
    });

    return posts[0] || null;
  });

  // Group posts by folder for /blog/{folder}/ listings
  eleventyConfig.addCollection("postFolders", function (collectionApi) {
    const now = new Date();
    const humanize = (value = "") => {
      return value
        .replace(/[-_]+/g, " ")
        .split(" ")
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
    };

    const normalizeRelativePath = (inputPath) => {
      return inputPath.replace(/^.*?src\/?posts\//, "");
    };

    const folderMap = new Map();

    collectionApi
      .getFilteredByGlob("./src/posts/**/*.md")
      .filter((post) => isVisibleContent(post, now))
      .forEach((post) => {
        const relativePath = normalizeRelativePath(post.inputPath);
        const parts = relativePath.split("/");
        parts.pop(); // remove filename

        if (parts.length === 0) {
          return; // root-level posts live at /blog/ directly
        }

        const key = parts.join("/");
        const url = `/blog/${key}/`;

        if (!folderMap.has(key)) {
          const segments = parts.map((segment) => ({
            raw: segment,
            label: humanize(segment),
          }));

          folderMap.set(key, {
            key,
            url,
            name: segments[segments.length - 1].label,
            segments,
            posts: [],
          });
        }

        folderMap.get(key).posts.push(post);
      });

    folderMap.forEach((folder) => {
      folder.posts.sort((a, b) => b.date - a.date);
      folder.displayPath = folder.segments
        .map((segment) => segment.label)
        .join(" / ");
    });

    return Array.from(folderMap.values()).sort((a, b) =>
      a.url.localeCompare(b.url),
    );
  });

  // Public page inventory: omit non-rendered, hidden, template, and future-dated entries.
  eleventyConfig.addCollection("allPages", function (collectionApi) {
    const now = new Date();
    return collectionApi.getAll().filter((page) => {
      const inputPath = page.inputPath || "";
      if (!page.url || page.data?.permalink === false) return false;
      if (page.data?.hidden === true) return false;
      if (page.date && page.date > now) return false;
      if (
        /(^|\/)_(?:template)(?:\.|\/)|\/1990-01-01-template\./.test(inputPath)
      )
        return false;
      return true;
    });
  });

  // Collection for raw.txt generation
  eleventyConfig.addCollection("rawPages", function (collectionApi) {
    const types = ["posts", "snippets", "prompts", "notes", "til", "lexicon"];
    const sourceDirs = [
      "/posts/",
      "/snippets/",
      "/prompts/",
      "/notes/",
      "/til/",
      "/lexicon/",
      "/reviews/",
    ];
    return collectionApi.getAll().filter((item) => {
      if (!item.url) return false; // skip items without a URL
      if (shouldHideContent(item)) return false;
      const tags = item.data.tags || [];
      const inputPath = item.inputPath || "";
      return (
        types.some((t) => tags.includes(t)) ||
        sourceDirs.some((dir) => inputPath.includes(dir))
      );
    });
  });

  // Add a collection for now page lookbacks
  eleventyConfig.addCollection("nowLookback", function (collectionApi) {
    return collectionApi.getFilteredByGlob("src/now/lookback/*.md");
  });

  // Add a collection for now page archive
  eleventyConfig.addCollection("nowArchive", function (collectionApi) {
    return collectionApi
      .getFilteredByGlob("src/now/archive/*.md")
      .filter((item) => !item.inputPath.includes("_template.md"));
  });

  // TIL collection
  eleventyConfig.addCollection("til", function (collectionApi) {
    return collectionApi
      .getFilteredByGlob("src/til/**/*.md")
      .sort((a, b) => b.date - a.date);
  });

  // Quotations collection
  eleventyConfig.addCollection("quotations", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("src/quotations/**/*.md")
      .filter((quote) => isVisibleContent(quote, now))
      .sort((a, b) => b.date - a.date);
  });

  // Quotation specific tags
  eleventyConfig.addCollection("quotationTags", function (collection) {
    const items = collection.getFilteredByGlob("src/quotations/**/*.md");
    const tags = {};
    items.forEach((item) => {
      (item.data.tags || []).forEach((tag) => {
        if (tag !== "quotations") {
          tags[tag] = (tags[tag] || 0) + 1;
        }
      });
    });

    return Object.entries(tags)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  });

  // Group quotations by year for the sidebar
  eleventyConfig.addCollection("quotationYears", function (collection) {
    const items = collection.getFilteredByGlob("src/quotations/**/*.md");
    const years = {};
    items.forEach((item) => {
      if (item.date) {
        const year = new Date(item.date).getFullYear();
        years[year] = (years[year] || 0) + 1;
      }
    });
    // Return sorted descending array of {year, count}
    return Object.entries(years)
      .map(([year, count]) => ({ year: parseInt(year), count }))
      .sort((a, b) => b.year - a.year);
  });

  // Notes collection
  eleventyConfig.addCollection("notes", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/notes/**/*.md")
      .filter((note) => isVisibleContent(note, now))
      .sort((a, b) => b.date - a.date);
  });

  // Sheets collection
  eleventyConfig.addCollection("sheets", function (collectionApi) {
    const now = new Date();
    return collectionApi
      .getFilteredByGlob("./src/sheets/**/*.md")
      .filter((entry) => isVisibleContent(entry, now))
      .sort((a, b) => b.date - a.date);
  });

  // Add a unified feed collection across key content types
  eleventyConfig.addCollection("feed", async function (collectionApi) {
    const now = new Date();

    const truncate = (text = "", limit = 220) => {
      if (text.length <= limit) return text;
      return `${text.slice(0, limit).trimEnd()}…`;
    };

    const normalizeDate = (value) => {
      if (value instanceof Date && !Number.isNaN(value.valueOf())) {
        return value;
      }
      const parsed = new Date(value);
      return Number.isNaN(parsed.valueOf()) ? null : parsed;
    };

    const posts = await Promise.all(
      collectionApi
        .getFilteredByGlob("./src/posts/**/*.md")
        .filter((post) => isVisibleContent(post, now))
        .map(async (post) => {
          post.data.feedType = "post";
          const updatedDate = normalizeDate(post.data.updated);
          const postDate = updatedDate || post.date;
          // The card shows the updated date, so say so when it isn't the publish day.
          const isUpdated =
            !!updatedDate &&
            updatedDate.toISOString().slice(0, 10) !==
              post.date.toISOString().slice(0, 10);
          const summarySource =
            post.data.description || post.data.excerpt || "";
          const summary = summarySource
            ? truncate(stripHtmlToText(summarySource))
            : null;
          const image = post.data.image ?? null;
          return {
            type: "post",
            title: post.data.title,
            date: postDate,
            isUpdated,
            url: post.url,
            summary,
            readingTime: post.data.readingTime,
            tags: (post.data.tags || []).filter(
              (tag) => tag !== "posts" && tag !== "post",
            ),
            pinned: !!post.data.pinned,
            featured: !!post.data.featured,
            hidden: !!post.data.hidden,
            authored_by: post.data.authored_by ?? null,
            image,
            imageAlt: post.data.imageAlt ?? post.data.title,
            imageMetadata: image
              ? await generatePostThumbnailMetadata(image)
              : null,
            original: post,
          };
        }),
    );

    const reviews = await Promise.all(
      collectionApi
        .getFilteredByGlob("./src/reviews/**/*.md")
        .filter((review) => isVisibleContent(review, now))
        .map(async (review) => {
          const image = review.data.image ?? null;
          return {
            type: "review",
            title: review.data.title,
            date: review.date,
            url: review.url,
            summary: review.data.description
              ? truncate(stripHtmlToText(review.data.description))
              : null,
            tags: review.data.tags || [],
            kind: review.data.kind ?? null,
            rating: review.data.rating ?? null,
            pricePaid: review.data.pricePaid ?? null,
            hidden: !!review.data.hidden,
            authored_by: review.data.authored_by ?? null,
            image,
            imageAlt: review.data.imageAlt ?? review.data.title,
            imageMetadata: image
              ? await generatePostThumbnailMetadata(image)
              : null,
            original: review,
          };
        }),
    );

    const snippets = collectionApi
      .getFilteredByTag("snippets")
      .filter((snippet) => isVisibleContent(snippet, now))
      .map((snippet) => {
        snippet.data.feedType = "snippet";
        const summarySource =
          snippet.data.description || snippet.data.excerpt || "";
        const summary = summarySource
          ? truncate(stripHtmlToText(summarySource))
          : null;
        return {
          type: "snippet",
          title: snippet.data.title,
          date: snippet.date,
          url: snippet.url,
          summary,
          readingTime: snippet.data.readingTime,
          tags: (snippet.data.tags || []).filter((tag) => tag !== "snippets"),
          language: snippet.data.language ?? null,
          original: snippet,
          hidden: !!snippet.data.hidden,
          authored_by: snippet.data.authored_by ?? null,
        };
      });

    const prompts = collectionApi
      .getFilteredByTag("prompts")
      .filter((prompt) => isVisibleContent(prompt, now))
      .map((prompt) => {
        prompt.data.feedType = "prompt";
        const summarySource =
          prompt.data.description || prompt.data.excerpt || "";
        const summary = summarySource
          ? truncate(stripHtmlToText(summarySource))
          : null;
        return {
          type: "prompt",
          title: prompt.data.title,
          date: prompt.date,
          url: prompt.url,
          summary,
          readingTime: prompt.data.readingTime,
          original: prompt,
          hidden: !!prompt.data.hidden,
          authored_by: prompt.data.authored_by ?? null,
        };
      });

    const notes = collectionApi
      .getFilteredByGlob("./src/notes/**/*.md")
      .filter((entry) => isVisibleContent(entry, now))
      .map((note) => {
        note.data.feedType = "note";
        const summarySource = note.data.description || note.data.excerpt || "";
        const summary = summarySource
          ? truncate(stripHtmlToText(summarySource), 260)
          : null;
        return {
          type: "note",
          title: note.data.title || "Note",
          date: note.date,
          url: note.url && note.url !== false ? note.url : null,
          summary,
          tags: (note.data.tags || []).filter(
            (tag) => tag !== "notes" && tag !== "note",
          ),
          pinned: !!note.data.pinned,
          original: note,
          hidden: !!note.data.hidden,
          authored_by: note.data.authored_by ?? null,
        };
      });

    const sheets = await Promise.all(
      collectionApi
        .getFilteredByGlob("./src/sheets/**/*.md")
        .filter((entry) => isVisibleContent(entry, now))
        .map(async (entry) => {
          entry.data.feedType = "sheet";
          const summarySource =
            entry.data.description || entry.data.excerpt || "";
          const summary = summarySource
            ? truncate(stripHtmlToText(summarySource), 260)
            : null;
          const image = entry.data.image ?? null;
          return {
            type: "sheet",
            title: entry.data.title || "Sheet",
            date: entry.date,
            url: entry.url && entry.url !== false ? entry.url : null,
            summary,
            tags: (entry.data.tags || []).filter(
              (tag) => tag !== "sheets" && tag !== "sheet",
            ),
            pinned: !!entry.data.pinned,
            original: entry,
            hidden: !!entry.data.hidden,
            authored_by: entry.data.authored_by ?? null,
            image,
            imageAlt: entry.data.imageAlt ?? entry.data.title,
            imageMetadata: image
              ? await generatePostThumbnailMetadata(image)
              : null,
          };
        }),
    );

    const nowUpdates = collectionApi
      .getFilteredByGlob("./src/now/archive/*.md")
      .filter((entry) => !entry.inputPath.includes("_template"))
      .map((entry) => {
        const archiveDate = normalizeDate(entry.data.archiveDate) || entry.date;
        const display = archiveDate
          ? DateTime.fromJSDate(archiveDate).toFormat("MMM d, yyyy")
          : "Now";
        const summarySource =
          entry.data.summary || entry.data.description || "";
        return {
          type: "now",
          title: `Now Update — ${display}`,
          date: archiveDate,
          url: entry.url,
          summary: summarySource
            ? truncate(stripHtmlToText(summarySource), 220)
            : null,
          original: entry,
          hidden: !!entry.data.hidden,
        };
      });

    let photosData = [];
    try {
      photosData = load(readFileSync("src/_data/photos.yaml", "utf-8"));
    } catch (_) {
      photosData = [];
    }

    const photos = (Array.isArray(photosData) ? photosData : [])
      .map((photo) => {
        const photoDate = normalizeDate(photo.date);
        if (!photoDate) return null;
        return {
          type: "photo",
          title: photo.title,
          date: photoDate,
          url: photo.path,
          summary: truncate(photo.description || "", 200),
          media: {
            src: photo.thumb || photo.path,
            alt: photo.title,
            width: photo.width,
            height: photo.height,
          },
        };
      })
      .filter(Boolean);

    let vibeFeed = [];
    try {
      const vibesModule = await import(
        new URL("./src/_data/vibes.js", import.meta.url)
      );
      const vibesData = await vibesModule.default();
      if (Array.isArray(vibesData?.feed)) {
        vibeFeed = vibesData.feed;
      }
    } catch (_) {
      vibeFeed = [];
    }

    const vibes = vibeFeed
      .map((entry) => {
        const vibeDate = normalizeDate(entry.date);
        if (!vibeDate) return null;
        return {
          type: "vibe",
          title: entry.title,
          date: vibeDate,
          url: entry.url,
          summary: "New vibe board addition",
          media: entry.media,
        };
      })
      .filter(Boolean);

    const tilEntries = collectionApi
      .getFilteredByGlob("./src/til/**/*.md")
      .filter((entry) => isVisibleContent(entry, now))
      .map((entry) => {
        const summarySource =
          entry.data.description || entry.data.excerpt || "";
        const summary = summarySource
          ? truncate(stripHtmlToText(summarySource))
          : null;
        return {
          type: "til",
          title: entry.data.title,
          date: entry.date,
          url: entry.url,
          summary,
          tags: (entry.data.tags || []).filter((tag) => tag !== "til"),
          original: entry,
          hidden: !!entry.data.hidden,
        };
      });

    const quotationsList = collectionApi
      .getFilteredByGlob("./src/quotations/**/*.md")
      .filter((entry) => isVisibleContent(entry, now))
      .map((entry) => {
        const summarySource =
          entry.data.description || entry.data.excerpt || "";
        const summary = summarySource
          ? truncate(stripHtmlToText(summarySource))
          : null;
        return {
          type: "quotation",
          title: `Quotation from ${entry.data.author}`,
          date: entry.date,
          url: `/quotes/#${entry.fileSlug}`,
          summary,
          original: entry,
          hidden: !!entry.data.hidden,
        };
      });

    const folioEntries = collectionApi
      .getFilteredByGlob("./src/folio/**/index.html")
      .filter((entry) => isVisibleContent(entry, now))
      .map((entry) => {
        const summarySource = entry.data.description || "";
        const summary = summarySource
          ? truncate(stripHtmlToText(summarySource))
          : null;
        return {
          type: "folio",
          title: entry.data.title || "Folio",
          date: entry.date,
          url: entry.url,
          summary,
          original: entry,
          hidden: !!entry.data.hidden,
        };
      });

    const lexiconList = collectionApi
      .getFilteredByGlob("./src/lexicon/**/*.md")
      .filter((entry) => isVisibleContent(entry, now))
      .map((entry) => {
        const summarySource =
          entry.data.description || entry.data.excerpt || "";
        const summary = summarySource
          ? truncate(stripHtmlToText(summarySource))
          : null;
        return {
          type: "lexicon",
          title: entry.data.title,
          date: entry.date,
          url: entry.url,
          summary,
          tags: (entry.data.tags || []).filter((tag) => tag !== "lexicon"),
          original: entry,
          hidden: !!entry.data.hidden,
          ...(entry.data.authored_by
            ? { authored_by: entry.data.authored_by }
            : {}),
        };
      });

    let toolsData = [];
    try {
      toolsData = load(readFileSync("src/_data/tools.yaml", "utf-8"));
    } catch (_) {
      toolsData = [];
    }

    const toolsList = (toolsData.tools || [])
      .map((tool) => {
        const toolDate = normalizeDate(tool.date);
        if (!toolDate) return null;
        return {
          type: "tool",
          title: tool.title,
          date: toolDate,
          url: tool.url || tool.github,
          summary: truncate(tool.description || "", 200),
          tags: tool.tags,
        };
      })
      .filter(Boolean);

    const combined = [
      ...posts,
      ...reviews,
      ...snippets,
      ...notes,
      ...sheets,
      ...tilEntries,
      ...folioEntries,
      ...nowUpdates,
      ...photos,
      ...quotationsList,
      ...lexiconList,
      ...toolsList,
      // ...vibes,
    ].filter(
      (item) => item.date instanceof Date && !Number.isNaN(item.date.valueOf()),
    );

    return combined.sort((a, b) => {
      // Pinned items first (any type), then by date (newest first)
      const aPinned = a.pinned ? 1 : 0;
      const bPinned = b.pinned ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      return b.date - a.date;
    });
  });

  eleventyConfig.addCollection("popularPosts", async function (collectionApi) {
    const now = new Date();
    const upvoteMap = (await upvotesData())?.posts || {};

    return collectionApi
      .getFilteredByGlob("./src/posts/**/*.md")
      .filter((post) => isVisibleContent(post, now))
      .map((post) => ({
        title: post.data.title,
        url: post.url,
        count: Number(upvoteMap[post.fileSlug] || 0),
        date: post.date,
      }))
      .filter((entry) => entry.count > 0)
      .sort((a, b) => b.count - a.count || b.date - a.date);
  });

  // Customize Markdown library and settings:
  let markdownLibrary = markdownIt({
    html: true,
    linkify: true,
  })
    .use(markdownItFootnotes)
    .use(markdownItAnchor, {
      permalink: markdownItAnchor.permalink.ariaHidden({
        placement: "after",
        class: "direct-link",
        symbol: "#",
      }),
      level: [1, 2, 3, 4],
      slugify: eleventyConfig.getFilter("slugify"),
    })
    .use(emoji);

  markdownLibrary.renderer.rules.table_open = (
    tokens,
    idx,
    options,
    env,
    self,
  ) => {
    const table = self.renderToken(tokens, idx, options);
    if (env?.wideTable) return table;
    return `<div class="table-scroll" role="region" aria-label="Scrollable table" tabindex="0">${table}`;
  };
  markdownLibrary.renderer.rules.table_close = (
    tokens,
    idx,
    options,
    env,
    self,
  ) => {
    const table = self.renderToken(tokens, idx, options);
    return env?.wideTable ? table : `${table}</div>`;
  };

  eleventyConfig.setLibrary("md", markdownLibrary);
  //Table of Contents
  eleventyConfig.addPlugin(pluginTOC, {
    ul: true,
  });

  markdownLibrary.renderer.rules.code_inline = (
    tokens,
    idx,
    { langPrefix = "" },
  ) => {
    const token = tokens[idx];
    return `<code class="${langPrefix}">${markdownLibrary.utils.escapeHtml(token.content)}</code>`;
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 📰 Editorial shortcodes — minimal set
  //   {% wide %}      full-bleed scrollable wrapper for wide tables
  //   {% callout %}   compact semantic note/warning/example/todo blocks
  //   {% update %}    dated inline update blocks
  //   {% define %}    inline term definition popovers
  //   {% sidenote %}  editorial sidenotes, distinct from handwritten annotates
  //   {% annotate %}  handwritten comment + squiggly arrow on highlighted text
  // ═══════════════════════════════════════════════════════════════════════════

  const escapeHtml = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const normalizeCalloutKind = (kind) => {
    const normalized = String(kind || "note")
      .trim()
      .toLowerCase();
    return ["note", "warning", "example", "todo", "aside"].includes(normalized)
      ? normalized
      : "note";
  };

  const renderInnerMarkdown = (content, env = {}) => {
    if (!content || typeof content !== "string") return "";
    const trimmed = content.replace(/^\s*\n/, "").replace(/\n\s*$/, "");
    return markdownLibrary.render(trimmed, env);
  };

  // {% wide %} markdown table (or anything wide) {% endwide %}
  // Breaks out of article container; horizontally scrollable on mobile.
  eleventyConfig.addPairedShortcode("wide", function (content) {
    const body = renderInnerMarkdown(content, { wideTable: true });
    return `\n\n<div class="wide-wrap not-prose">\n${body}\n</div>\n\n`;
  });

  // {% callout "note", "Optional title" %} markdown {% endcallout %}
  eleventyConfig.addPairedShortcode(
    "callout",
    function (content, kind = "note", title = "") {
      const normalizedKind = normalizeCalloutKind(kind);
      const safeTitle = title ? escapeHtml(title) : normalizedKind;
      const body = renderInnerMarkdown(content);
      return `\n\n<aside class="editorial-callout" data-kind="${normalizedKind}">\n<p class="editorial-callout-label">${safeTitle}</p>\n<div class="editorial-callout-body">${body}</div>\n</aside>\n\n`;
    },
  );

  // {% update "2026-04-30", "Optional title" %} markdown {% endupdate %}
  eleventyConfig.addPairedShortcode(
    "update",
    function (content, date = "", title = "Update") {
      const safeDate = escapeHtml(date);
      const safeTitle = escapeHtml(title || "Update");
      const dateHtml = safeDate
        ? `<time datetime="${safeDate}">${safeDate}</time>`
        : "";
      const body = renderInnerMarkdown(content);
      return `\n\n<aside class="editorial-update">\n<p class="editorial-update-label"><span>${safeTitle}</span>${dateHtml}</p>\n<div class="editorial-update-body">${body}</div>\n</aside>\n\n`;
    },
  );

  // {% define "term", "Short definition" %}
  eleventyConfig.addShortcode("define", function (term = "", definition = "") {
    const safeTerm = escapeHtml(term);
    const safeDefinition = escapeHtml(definition);
    return `<span class="definition-popover" tabindex="0"><span class="definition-term">${safeTerm}</span><span class="definition-body" role="tooltip">${safeDefinition}</span></span>`;
  });

  // {% sidenote "Short note" %}anchor text{% endsidenote %}
  eleventyConfig.addPairedShortcode(
    "sidenote",
    function (content, note = "", side = "right") {
      const normalizedSide =
        String(side || "right")
          .trim()
          .toLowerCase() === "left"
          ? "left"
          : "right";
      const safeNote = escapeHtml(note || "");
      return `<span class="sidenote sidenote-${normalizedSide}"><span class="sidenote-anchor">${content}</span><span class="sidenote-body">${safeNote}</span></span>`;
    },
  );

  // {% annotate "handwritten comment here" %}phrase to highlight{% endannotate %}
  // Renders highlighted text with a Caveat-font note and squiggly arrow.
  eleventyConfig.addPairedShortcode(
    "annotate",
    function (content, comment, side = "right") {
      const safeComment = escapeHtml(comment || "");
      const normalizedSide = String(side || "right")
        .trim()
        .toLowerCase();
      const sideClass = normalizedSide === "left" ? "note-left" : "note-right";
      return `<span class="note ${sideClass}"><span class="note-target">${content}</span><span class="note-comment" aria-label="Note">${safeComment}</span></span>`;
    },
  );

  // {% chart { type: "line", data: rows, x: "month", y: "plays", ... } %}
  // Build-time SVG charts (utils/charts.mjs, docs/BLOG_POST_FEATURES.md).
  eleventyConfig.addShortcode("chart", (opts = {}) => chart(opts));
  // Same renderer as a function, for markup passed into macros (stat tile sparklines).
  eleventyConfig.addNunjucksGlobal("chartSvg", (opts = {}) => chart(opts));

  // {% progression_chart { kicker: "...", title: "...", points: [...] } %}
  // Kept for existing posts: the "steps" chart type with the same options.
  eleventyConfig.addShortcode("progression_chart", (opts = {}) =>
    chart({ ...opts, type: "steps" }),
  );

  // {% diagram_card { src: "./src/static/img/diagrams/x.png", alt: "...", kicker: "...", title: "...", badge: "...", caption: "..." } %}
  // Frames a hand-drawn diagram/chart image in the same card as progression_chart
  // (kicker, title, badge, footer caption) so it can be annotated. kicker/title/
  // badge/caption are trusted HTML, like progression_chart; alt is escaped.
  eleventyConfig.addAsyncShortcode("diagram_card", async function (opts = {}) {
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
  });

  // ── Devices: linkable entities (src/devices/<slug>.md) ─────────────────────
  // {% device "yeti-cachy" %} links to /devices/yeti-cachy/ with its emoji + name;
  // {% device "yeti-cachy", "label" %} overrides the text. An unknown slug fails the
  // build so a typo can't ship a dead link. The device page lists every post/note
  // that uses the shortcode via the `mentionsOf` filter.
  const DEVICES_DIR = path.resolve("src/devices");
  const DEVICE_TAG_RE = /\{%-?\s*device\s+["']([^"']+)["']/g;
  let deviceIndexCache = null;
  const deviceMentionCache = new Map();
  const loadDeviceIndex = () => {
    if (deviceIndexCache) return deviceIndexCache;
    const index = new Map();
    let files = [];
    try {
      files = readdirSync(DEVICES_DIR).filter((f) => f.endsWith(".md"));
    } catch {
      /* no devices dir yet */
    }
    for (const file of files) {
      const fm = readFileSync(path.join(DEVICES_DIR, file), "utf8").match(
        /^---\r?\n([\s\S]*?)\r?\n---/,
      );
      const data = (fm && load(fm[1])) || {};
      index.set(file.replace(/\.md$/, ""), {
        name: data.title || file,
        emoji: data.emoji || "",
      });
    }
    return (deviceIndexCache = index);
  };
  eleventyConfig.on("eleventy.before", () => {
    deviceIndexCache = null;
    deviceMentionCache.clear();
  });
  eleventyConfig.addShortcode("device", function (slug, label) {
    const device = loadDeviceIndex().get(slug);
    if (!device)
      throw new Error(`{% device "${slug}" %}: no src/devices/${slug}.md`);
    const text = label
      ? escapeHtml(label)
      : `${device.emoji ? `${device.emoji} ` : ""}${escapeHtml(device.name)}`;
    return `<a class="device-link" href="/devices/${slug}/">${text}</a>`;
  });
  const deviceSlugsIn = (inputPath) => {
    if (!deviceMentionCache.has(inputPath)) {
      let slugs = new Set();
      if (/\.(md|njk|html)$/.test(inputPath)) {
        try {
          slugs = new Set(
            [...readFileSync(inputPath, "utf8").matchAll(DEVICE_TAG_RE)].map(
              (m) => m[1],
            ),
          );
        } catch {
          /* unreadable (virtual) template */
        }
      }
      deviceMentionCache.set(inputPath, slugs);
    }
    return deviceMentionCache.get(inputPath);
  };
  eleventyConfig.addFilter("mentionsOf", function (items, slug) {
    return (items || [])
      .filter(
        (item) =>
          item.inputPath &&
          !item.inputPath.includes("/devices/") &&
          isVisibleContent(item) &&
          deviceSlugsIn(item.inputPath).has(slug),
      )
      .sort((a, b) => b.date - a.date);
  });

  // Render a string as markdown. Used by the sidebar partial so `sidebar.content:`
  // frontmatter can contain real markdown instead of raw HTML.
  eleventyConfig.addFilter("markdownify", function (str) {
    if (!str || typeof str !== "string") return "";
    return markdownLibrary.render(str);
  });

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

  // Override Browsersync defaults (used only with --serve)
  eleventyConfig.setBrowserSyncConfig({
    callbacks: {
      ready: function (err, browserSync) {
        const content_404 = readFileSync("_site/404.html");

        browserSync.addMiddleware("*", (req, res) => {
          // Provides the 404 content without redirect.
          res.writeHead(404, { "Content-Type": "text/html; charset=UTF-8" });
          res.write(content_404);
          res.end();
        });
      },
    },
    ui: false,
    ghostMode: false,
  });

  //yaml support
  eleventyConfig.addDataExtension("yaml", (contents) => load(contents));
}
