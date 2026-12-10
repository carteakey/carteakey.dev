import "dotenv/config";
import { readFileSync } from "node:fs";
import { load } from "js-yaml";

import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import pluginNavigation from "@11ty/eleventy-navigation";
import eleventyPluginFeathericons from "eleventy-plugin-feathericons";
import { EleventyHtmlBasePlugin, EleventyRenderPlugin } from "@11ty/eleventy";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";

import { IS_PRODUCTION_BUILD, SHOW_HIDDEN_CONTENT } from "./config/helpers.mjs";
import { registerMarkdown } from "./config/markdown.mjs";
import { registerImages } from "./config/images.mjs";
import { registerFilters } from "./config/filters.mjs";
import { registerShortcodes } from "./config/shortcodes.mjs";
import { registerCollections } from "./config/collections.mjs";
import { registerFeedCollection } from "./config/feed.mjs";
import { registerAssets } from "./config/assets.mjs";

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

  // Copy static assets to output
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

  const markdownLibrary = registerMarkdown(eleventyConfig);
  registerImages(eleventyConfig);
  registerFilters(eleventyConfig, { markdownLibrary });
  registerShortcodes(eleventyConfig, { markdownLibrary, loadYaml: load });
  registerCollections(eleventyConfig);
  registerFeedCollection(eleventyConfig);
  registerAssets(eleventyConfig);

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

  // YAML support
  eleventyConfig.addDataExtension("yaml", (contents) => load(contents));
}
