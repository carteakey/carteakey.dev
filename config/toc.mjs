// `toc` filter: builds the nested outline shown beside posts from the headings
// that have an id. Replaces eleventy-plugin-toc, whose cheerio dependency has no
// release that works with the patched parse5 and domutils.
import { Parser } from "htmlparser2";

const escapeText = (text) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Returns headings in document order. `parent` is the id of the closest earlier
// sibling heading one level up, so a heading inside a callout never nests under
// a heading outside it.
function collectHeadings(html, tags) {
  const headings = [];
  const stack = [{ last: {} }];
  const open = [];
  const parser = new Parser({
    onopentag(name, attribs) {
      const siblings = stack[stack.length - 1].last;
      const level = tags.indexOf(name);
      if (level !== -1) {
        const heading = {
          level,
          id: attribs.id,
          text: "",
          parent: level > 0 ? siblings[tags[level - 1]] : undefined,
          children: [],
        };
        siblings[name] = attribs.id;
        if (attribs.id !== undefined) headings.push(heading);
        open.push(heading);
      }
      stack.push({ last: {}, level });
    },
    ontext(text) {
      for (const heading of open) heading.text += text;
    },
    onclosetag() {
      if (stack.length > 1 && stack.pop().level !== -1) open.pop();
    },
  });
  parser.end(String(html ?? ""));
  return headings;
}

function renderList(items, listTag) {
  if (items.length === 0) return "";
  const rows = items.map(({ id, text, children }) => {
    const nested = renderList(children, listTag);
    if (!id || !text) return nested;
    return `<li><a href="#${id}">${escapeText(text)}</a>${nested}</li>`;
  });
  return `<${listTag}>${rows.join("")}</${listTag}>`;
}

export function buildToc(
  html,
  { tags = ["h2", "h3", "h4"], ul = false, label } = {},
) {
  const headings = collectHeadings(html, tags);
  const roots = [];
  for (const heading of headings) {
    heading.text = heading.text.replace(" #", "");
    const parent =
      heading.parent &&
      headings.find(
        (h) => h.level === heading.level - 1 && h.id === heading.parent,
      );
    (parent ? parent.children : roots).push(heading);
  }
  if (roots.length === 0) return undefined;
  const aria = label ? ` aria-label="${label}"` : "";
  return `<nav class="toc"${aria}>${renderList(roots, ul ? "ul" : "ol")}</nav>`;
}

export function registerToc(eleventyConfig, options) {
  eleventyConfig.addFilter("toc", (content) => buildToc(content, options));
}
