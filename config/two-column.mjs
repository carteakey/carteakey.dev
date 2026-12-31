import { Parser } from "htmlparser2";

// Splits a rendered post into rows for the two-column reading layout: prose on
// the left, and every image, chart, table and code block on the right, beside the
// paragraph that introduces it. The source order never changes, so phones and
// text browsers read the post exactly as it was written. Styles: posts.css.

const VISUAL_CLASS =
  /(?:^|\s)(?:table-scroll|wide-wrap|post-gallery|battle-wide|shootout-card)(?:\s|$)/;
const VISUAL_TAGS = new Set([
  "figure",
  "img",
  "picture",
  "pre",
  "table",
  "video",
]);
const SECTION_TAGS = new Set(["h1", "h2", "h3", "hr"]);
// Some posts title their sections with a bold line instead of a heading.
const BOLD_TITLE = /^\s*<p[^>]*>\s*<strong>[^<]+<\/strong>\s*<\/p>$/;
const MAX_COLUMNS = 5; // a table with more needs both columns

// Rough rendered sizes in px. They only decide how much text sits beside a visual.
const COLUMN_WIDTH = 560;
const LINE = 31;
const WORDS_PER_LINE = 10;
const CODE_LINE = 22;
const CHART_HEIGHT = 480;
const TABLE_CHARS_PER_LINE = 75;

function splitBlocks(html) {
  const blocks = [];
  let depth = 0;
  let end = 0;
  let block = null;

  const parser = new Parser(
    {
      onopentag(tag, attrs) {
        if (depth === 0) {
          // Loose text between two elements stays with the block after it.
          block = { tag, cls: attrs.class || "", start: end };
          Object.assign(block, { text: "", rows: 0, cells: 0, ratio: 0 });
        }
        if (tag === "tr") block.rows += 1;
        if (tag === "th") block.cells += 1;
        if (tag === "img") {
          block.hasImage = true;
          block.ratio ||= Number(attrs.height) / Number(attrs.width) || 0;
        }
        depth += 1;
      },
      ontext(text) {
        if (block && depth > 0) block.text += text;
      },
      onclosetag() {
        depth -= 1;
        if (depth > 0) return;
        const stop = parser.endIndex + 1;
        block.html = html.slice(block.start, stop);
        end = stop;
        blocks.push(block);
      },
    },
    { decodeEntities: false },
  );
  parser.write(html);
  parser.end();

  return { blocks: blocks.map(classify), rest: html.slice(end) };
}

function classify(block) {
  const text = block.text.replace(/\s+/g, " ").trim();
  const isTable = block.rows > 0 && !block.cls.includes("data-card");
  const visual =
    VISUAL_TAGS.has(block.tag) ||
    VISUAL_CLASS.test(block.cls) ||
    (block.tag === "p" && block.hasImage && !text);

  if (!visual) {
    const isBoldTitle = BOLD_TITLE.test(block.html);
    const isHeading = isBoldTitle || /^h\d$/.test(block.tag);
    const lines = Math.ceil(text.split(" ").length / WORDS_PER_LINE);
    return {
      html: block.html,
      type: "text",
      isHeading,
      isChangelog: isHeading && /^changelog\b/i.test(text),
      startsSection: isBoldTitle || SECTION_TAGS.has(block.tag),
      height: text ? lines * LINE + 16 : 0,
    };
  }

  const isCode = block.tag === "pre";
  let height = CHART_HEIGHT;
  if (isCode) height = 32 + block.text.trim().split("\n").length * CODE_LINE;
  else if (isTable)
    height = 40 + block.rows * 20 + (text.length / TABLE_CHARS_PER_LINE) * LINE;
  else if (block.ratio) height = COLUMN_WIDTH * block.ratio;
  return {
    html: block.html,
    type: "visual",
    isCode,
    // {% wide %} is the author saying so; otherwise count the columns.
    needsBothColumns:
      block.cls.includes("wide-wrap") ||
      block.cls.includes("shootout-card") ||
      (isTable && block.cells > MAX_COLUMNS),
    height,
  };
}

const total = (blocks) => blocks.reduce((sum, b) => sum + b.height, 0);
const join = (blocks) => blocks.map((b) => b.html).join("");
const hasProse = (blocks) => blocks.some((b) => !b.isHeading && b.height > 0);
const band = (blocks, attr = "") =>
  `<div class="post-band"${attr}>${join(blocks)}</div>`;

function row(lead, visuals, trail, pinText, attr) {
  const tracks = visuals
    .map((v) => `<div class="post-track"><div>${v.html}</div></div>`)
    .join("");
  const cls = pinText ? "post-row post-row-pin-text" : "post-row";
  const after = trail.length ? `<div>${join(trail)}</div>` : "";
  return `<div class="${cls}"${attr}><div>${join(lead)}</div><div class="post-visual">${tracks}</div>${after}</div>`;
}

// A section is a heading and what follows it: text[0], visuals[0], text[1], ...
function renderSection(blocks) {
  // A changelog is notes about the post, not something to look at.
  if (blocks[0]?.isChangelog)
    return `${blocks[0].html}<div class="post-log">${join(blocks.slice(1))}</div>`;

  const text = [[]];
  const visuals = [];
  for (const block of blocks) {
    if (block.type === "text") text.at(-1).push(block);
    else if (visuals.length === text.length) visuals.at(-1).push(block);
    else if (text.at(-1).length || !visuals.length) {
      visuals.push([block]);
      text.push([]);
    } else visuals.at(-1).push(block);
  }
  if (!visuals.length) return join(text[0]);

  let out = "";
  let before = text[0];
  visuals.forEach((group, i) => {
    const following = text[i + 1];
    const isLast = i === visuals.length - 1;

    // From the first one that needs both columns, the rest of the group goes below.
    const cut = group.findIndex((v) => v.needsBothColumns);
    const noText = !before.length && (cut !== -1 || !hasProse(following));
    const beside = noText ? [] : cut === -1 ? group : group.slice(0, cut);
    const below = group.slice(beside.length);

    // One graphic per piece of text: utils/verify-ui.mjs reads this count.
    const graphics = group.filter((v) => !v.isCode).length;
    const attr = graphics > 1 ? ` data-graphics="${graphics}"` : "";

    if (!beside.length) {
      out += join(before) + band(below, attr);
      before = following;
      return;
    }

    // Text after a full-width visual can't sit beside the ones above it, and the
    // next visual needs its own introduction, so leave it the last block.
    let trail = isLast ? following : following.slice(0, -1);
    if (below.length) trail = [];
    const need = total(beside);

    // Start at the paragraph before the visual, and further back if the visual is tall.
    let from = Math.max(0, before.length - 1);
    while (
      from > 0 &&
      (before[from - 1].isHeading ||
        total(before.slice(from)) + total(trail) < need)
    )
      from -= 1;
    const lead = before.slice(from);

    // Far more to look at than to read: hold the text still while the visuals pass.
    const pinText =
      lead.length > 0 && need > 1.5 * (total(lead) + total(trail));
    if (pinText) trail = [];

    out +=
      join(before.slice(0, from)) + row(lead, beside, trail, pinText, attr);
    if (below.length) out += band(below);
    before = following.slice(trail.length);
  });
  return out + join(before);
}

export function twoColumn(html) {
  html = scribblesLast(html);
  if (!html) return html;
  const { blocks, rest } = splitBlocks(html);
  const sections = [[]];
  for (const block of blocks) {
    if (block.startsSection && sections.at(-1).length) sections.push([]);
    sections.at(-1).push(block);
  }
  return sections.map(renderSection).join("") + rest;
}

// The text before the first visual opens the post beside its thumbnail and outline.
export function splitOpening(html) {
  const at = html.search(/<div class="post-(?:row|band|log)/);
  return at === -1 ? [html, ""] : [html.slice(0, at), html.slice(at)];
}

const OPENING_UPDATE =
  /^\s*<aside class="editorial-update">\s*<p class="editorial-update-label"><span>(.*?)<\/span>(.*?)<\/p>(.*?)<\/aside>/s;

// An update before the first paragraph folds to its headline, so the post starts
// sooner. A correction stays open: readers should see what was wrong. So does an
// update without a headline of its own.
export function foldOpeningUpdate(html) {
  return html.replace(OPENING_UPDATE, (whole, title, date, body) =>
    title === "Update" || /\bcorrect/i.test(title)
      ? whole
      : `<details class="editorial-update"><summary class="editorial-update-label"><span>${title}</span>${date}</summary>${body}</details>`,
  );
}

const PARAGRAPH = /<p\b[^>]*>(?:(?!<\/p>)[\s\S])*<\/p>/g;
const SCRIBBLE = /<span class="note-comment"[^>]*>[^<]*<\/span>/g;

// A handwritten note goes after its paragraph's words instead of splitting the
// sentence. CSS puts it in the free margin, level with the phrase, or underneath.
function scribblesLast(html) {
  return html.replace(PARAGRAPH, (paragraph) => {
    const notes = paragraph.match(SCRIBBLE);
    if (!notes) return paragraph;
    return paragraph
      .replace(SCRIBBLE, "")
      .replace(/<\/p>$/, `${notes.join("")}</p>`);
  });
}
