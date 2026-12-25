// The unified /feed/ collection (every content type in one sorted list).
import { readFileSync } from "fs";
import { load } from "js-yaml";

import { DateTime } from "luxon";

import { isVisibleContent } from "./env.mjs";
import { generatePostThumbnailMetadata, visibleThumbnail } from "./images.mjs";
import { stripHtmlToText } from "./text.mjs";

export function truncateFeedText(text = "", limit = 220) {
  if (text.length <= limit) return text;
  return `${text.slice(0, limit).trimEnd()}…`;
}

export function normalizeFeedDate(value) {
  if (value instanceof Date && !Number.isNaN(value.valueOf())) {
    return value;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? null : parsed;
}

export function sortFeedItems(items) {
  return [...(items || [])].sort((a, b) => {
    // Pinned items first (any type), then by date (newest first)
    const aPinned = a?.pinned ? 1 : 0;
    const bPinned = b?.pinned ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return b.date - a.date;
  });
}

// Posts carry their updated date in the feed; the homepage wants the day they
// were published, so an edit doesn't push an old post back to the top.
export function publishedDate(item) {
  return item?.type === "post" ? (item.original?.date ?? item.date) : item.date;
}

// Newest first by publish date, ignoring pins. `types` keeps, `exclude` drops
// types, and `skip` drops URLs already shown elsewhere on the page.
export function latestPublished(
  items,
  { types = null, exclude = [], skip = [] } = {},
) {
  return [...(items || [])]
    .filter(
      (item) =>
        (!types || types.includes(item.type)) &&
        !exclude.includes(item.type) &&
        !skip.includes(item.url),
    )
    .sort((a, b) => publishedDate(b) - publishedDate(a));
}

// The first image in rendered HTML, as decoration: the alt text is dropped
// because the card's title and summary already name the note.
export function firstImage(html = "") {
  const match = String(html || "").match(
    /<picture\b[\s\S]*?<\/picture>|<img\b[^>]*>/,
  );
  return match
    ? match[0]
        .replace(/\salt="[^"]*"/, ' alt=""')
        .replace(/\sdata-zoomable(="[^"]*")?/, "")
    : "";
}

export function registerFeedFilters(eleventyConfig) {
  eleventyConfig.addFilter("firstImage", firstImage);
  eleventyConfig.addFilter("latestPublished", latestPublished);
  eleventyConfig.addFilter("publishedDate", publishedDate);
}

export function registerFeedCollection(eleventyConfig) {
  // Add a unified feed collection across key content types
  eleventyConfig.addCollection("feed", async function (collectionApi) {
    const now = new Date();
    const truncate = truncateFeedText;
    const normalizeDate = normalizeFeedDate;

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
          const image = await visibleThumbnail(post.data.image);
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
          const image = await visibleThumbnail(review.data.image);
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
          const image = await visibleThumbnail(entry.data.image);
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
            alt: photo.title || photo.description || "Photograph",
            width: photo.width,
            height: photo.height,
          },
        };
      })
      .filter(Boolean);

    let vibeFeed = [];
    try {
      const vibesModule = await import(
        new URL("../src/_data/vibes.js", import.meta.url)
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

    return sortFeedItems(combined);
  });
}
