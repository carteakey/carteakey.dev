// Site configuration entry point: wires the config modules, the passthroughs
// and the top-level options. Behaviour lives in config/*.mjs.
import {
  extractDraftTodos,
  renderDraftTodos,
  stripDraftTodos,
} from "./config/draft-todos.mjs";
import {
  foldOpeningUpdate,
  splitOpening,
  twoColumn,
} from "./config/two-column.mjs";
import "dotenv/config";

import { readFileSync } from "fs";
import { load } from "js-yaml";

import { EleventyHtmlBasePlugin, EleventyRenderPlugin } from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";
import pluginNavigation from "@11ty/eleventy-navigation";
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import eleventyPluginFeathericons from "eleventy-plugin-feathericons";

import { createBacklinks } from "./utils/backlinks.mjs";
import {
  getBuildDurationMs,
  getCurrentBuildEvents,
  startBuildTracking,
  updateLatestBuildSnapshot,
} from "./src/_utils/statusLog.js";
import { registerToc } from "./config/toc.mjs";
import { registerCollectionEngineFilters } from "./config/collection-engine.mjs";
import { registerCollections } from "./config/collections.mjs";
import { registerDateFilters } from "./config/dates.mjs";
import { registerDevices } from "./config/devices.mjs";
import {
  IS_PRODUCTION_BUILD,
  SHOW_HIDDEN_CONTENT,
  isRenderableContent,
  shouldHideContent,
  sitemapLastmod,
} from "./config/env.mjs";
import {
  registerFeedCollection,
  registerFeedFilters,
} from "./config/feed-collection.mjs";
import { registerFolderHub } from "./config/folder-hub.mjs";
import { registerFilters } from "./config/filters.mjs";
import { registerImages } from "./config/images.mjs";
import { registerMarkdown } from "./config/markdown.mjs";
import { registerPostAssets } from "./config/post-assets.mjs";
import { registerShortcodes } from "./config/shortcodes.mjs";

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
  eleventyConfig.addFilter("twoColumn", twoColumn);
  eleventyConfig.addFilter("splitOpening", splitOpening);
  eleventyConfig.addFilter("foldOpeningUpdate", foldOpeningUpdate);
  // Feeds and layouts read rendered content directly, so drop TODOs at the source.
  if (IS_PRODUCTION_BUILD)
    eleventyConfig.addPreprocessor("draft-todos", "md", (_data, content) =>
      stripDraftTodos(content),
    );
  eleventyConfig.addFilter("draftTodos", extractDraftTodos);
  eleventyConfig.addFilter("renderDraftTodos", (html) =>
    renderDraftTodos(html, { isDev: !IS_PRODUCTION_BUILD }),
  );
  eleventyConfig.addFilter("stripDraftTodos", stripDraftTodos);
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
    // Production suppresses hidden and future-dated output entirely; locally
    // both still render for preview but stay out of listings (env.mjs).
    permalink: (data = {}) => {
      const item = { date: data.page?.date ?? data.date, data };
      if (!isRenderableContent(item)) {
        return false;
      }
      return data.permalink;
    },
  });
  eleventyConfig.addFilter("sitemapLastmod", (item) => sitemapLastmod(item));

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
    stylesheet: "/feed.xsl",
    collection: {
      name: "syndicatedPosts", // Use the 'syndicatedPosts' collection
      limit: 30, // Latest 30 posts
      sort: "descending", // Newest first, matching /feed.json
    },
    metadata: {
      language: "en", // From site metadata
      title: "carteakey.dev", // From site metadata
      subtitle:
        "Local-first AI tools, benchmarks, homelabs, and notes by Kartikey Chauhan", // From site metadata
      base: "https://carteakey.dev/", // From site metadata (metadata.url)
      author: {
        name: "Kartikey Chauhan", // From site metadata
        email: "carteakey.dev@gmail.com", // Updated email
      },
    },
  });

  // Filters: config/dates.mjs, config/collection-engine.mjs, config/filters.mjs
  registerDateFilters(eleventyConfig);
  registerCollectionEngineFilters(eleventyConfig);
  registerFilters(eleventyConfig);

  // Images and post attachments: config/images.mjs, config/post-assets.mjs
  registerImages(eleventyConfig);
  registerPostAssets(eleventyConfig);

  // Collections: config/collections.mjs, config/feed-collection.mjs
  registerCollections(eleventyConfig);
  registerFeedCollection(eleventyConfig);
  registerFeedFilters(eleventyConfig);
  registerFolderHub(eleventyConfig);

  // Markdown library, then the shortcodes that render inner Markdown with it.
  const markdownLibrary = registerMarkdown(eleventyConfig, {
    slugify: eleventyConfig.getFilter("slugify"),
  });

  //Table of Contents
  registerToc(eleventyConfig, { ul: true, label: "Table of contents" });

  registerShortcodes(eleventyConfig, { markdownLibrary });
  registerDevices(eleventyConfig);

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

  // Scope build status counts and duration to each individual Eleventy run.
  eleventyConfig.on("eleventy.before", () => {
    startBuildTracking();
  });

  eleventyConfig.on("eleventy.after", async () => {
    const events = getCurrentBuildEvents();
    const memory = process.memoryUsage();
    await updateLatestBuildSnapshot({
      durationMs: getBuildDurationMs(),
      rssMb: Math.round(memory.rss / 1024 / 1024),
      heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
      warnings: events.filter((event) => event.level === "warn").length,
      errors: events.filter((event) => event.level === "error").length,
    });
  });
}
