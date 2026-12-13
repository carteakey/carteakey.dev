// Markdown-it setup: the local footnotes extension, the library the site
// renders Markdown with, and the filter that renders a plain string as Markdown.
import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import { full as emoji } from "markdown-it-emoji";

export function markdownItFootnotes(md) {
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

// Customize Markdown library and settings:
export function createMarkdownLibrary({ slugify }) {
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
        renderAttrs: () => ({ tabindex: "-1" }),
      }),
      level: [1, 2, 3, 4],
      slugify,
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

  markdownLibrary.renderer.rules.code_inline = (
    tokens,
    idx,
    { langPrefix = "" },
  ) => {
    const token = tokens[idx];
    return `<code class="${langPrefix}">${markdownLibrary.utils.escapeHtml(token.content)}</code>`;
  };

  return markdownLibrary;
}

// Sets the library on the config and exposes it to templates as `markdownify`.
export function registerMarkdown(eleventyConfig, { slugify }) {
  const markdownLibrary = createMarkdownLibrary({ slugify });
  eleventyConfig.setLibrary("md", markdownLibrary);

  // Render a string as markdown. Used by the sidebar partial so `sidebar.content:`
  // frontmatter can contain real markdown instead of raw HTML.
  eleventyConfig.addFilter("markdownify", function (str) {
    if (!str || typeof str !== "string") return "";
    return markdownLibrary.render(str);
  });

  return markdownLibrary;
}
