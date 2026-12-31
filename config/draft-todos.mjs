// Inline author draft TODOs written as standard HTML comments:
//   <!-- TODO: add second weak point -->
//
// In local/dev builds they render inline as visible workbench markers (and can
// be listed in the post header). Production builds strip them from the Markdown
// before it renders, so unfinished notes never reach a page, feed or search index.
import { escapeHtml } from "./text.mjs";

const HTML_CODE_RE =
  /(<pre\b[^>]*>[\s\S]*?<\/pre>|<code\b[^>]*>[\s\S]*?<\/code>)/gi;
const TODO_COMMENT_RE = /<!--\s*TODO\s*:\s*([\s\S]*?)\s*-->/gi;
// Consume whichever opens first. Splitting on code first breaks a TODO
// containing backticks into two fragments, so neither matches the comment.
const MARKDOWN_CODE_RE = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)/g;

const CODE_OR_TODO_RE = new RegExp(
  `${MARKDOWN_CODE_RE.source}|${TODO_COMMENT_RE.source}`,
  "gi",
);

function transformOutside(text, skipRe, fn) {
  const parts = String(text || "").split(skipRe);
  return parts.map((part, idx) => (idx % 2 === 1 ? part : fn(part))).join("");
}

function normalizeTodoText(raw) {
  return String(raw || "")
    .replace(/\r?\n\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractDraftTodos(html = "") {
  const found = [];
  transformOutside(html, HTML_CODE_RE, (chunk) => {
    for (const match of chunk.matchAll(TODO_COMMENT_RE)) {
      const text = normalizeTodoText(match[1]);
      if (text) found.push(text);
    }
    return chunk;
  });
  return found;
}

export function renderDraftTodos(html = "", { isDev = false } = {}) {
  return transformOutside(html, HTML_CODE_RE, (chunk) =>
    chunk.replace(TODO_COMMENT_RE, (_full, body) => {
      if (!isDev) return "";
      const text = normalizeTodoText(body);
      if (!text) return "";
      return `<span class="draft-todo not-prose" role="note"><span class="draft-todo-tag">TODO</span><span class="draft-todo-text">${escapeHtml(text)}</span></span>`;
    }),
  );
}

export function stripDraftTodos(markdown = "") {
  return String(markdown || "").replace(
    CODE_OR_TODO_RE,
    (_match, code) => code ?? "",
  );
}
