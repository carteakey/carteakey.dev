#!/usr/bin/env node
// Reproducible accessibility audit for built `_site/` HTML (issue #141).
// Zero external dependencies: tokenizes built HTML directly.
//
// Usage:
//   node utils/check-a11y.mjs          audit primary routes + summarize remaining routes
//   node utils/check-a11y.mjs --all    print detailed findings for all built HTML routes
import { access, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const outputDir = path.resolve(
  process.argv.find(
    (arg) =>
      !arg.startsWith("-") &&
      arg !== process.argv[0] &&
      arg !== process.argv[1],
  ) || "_site",
);
const showAll = process.argv.includes("--all");

const PRIMARY_ROUTES = [
  "/",
  "/blog/",
  "/feed/",
  "/now/",
  "/about/",
  "/projects/",
  "/newsletter/",
  "/guestbook/",
  "/search/",
  "/ask/",
  "/notes/",
  "/bookmarks/",
  "/uses/",
  "/gallery/",
  "/vibes/",
];

const VOID_ELEMENTS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const RAW_FILENAME_ALT_RE =
  /^(?:https?:\/\/|\/)?[\w./-]*\.(?:png|jpe?g|webp|gif|svg|avif)$|^(?:IMG|DSC|PXL|Screenshot|CleanShot)[-_ ]?\d+/i;

function decodeEntities(str = "") {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ");
}

function parseAttrs(attrText = "") {
  const attrs = {};
  const re =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = re.exec(attrText)) !== null) {
    const name = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? "";
    attrs[name] = decodeEntities(val);
    attrs[`__has_${name}`] = true;
  }
  return attrs;
}

function stripNonDomBlocks(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(
      /<textarea\b([^>]*)>[\s\S]*?<\/textarea>/gi,
      "<textarea$1></textarea>",
    );
}

function parseDocument(html) {
  const cleaned = stripNonDomBlocks(html);
  const tagRe =
    /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+(?:[^>"']|"[^"]*"|'[^']*')*)?)\s*(\/?)>/g;

  const nodes = [];
  const stack = [];
  let cursor = 0;
  let match;

  const appendText = (text) => {
    if (!text) return;
    for (let i = stack.length - 1; i >= 0; i--) {
      stack[i].textParts.push(text);
    }
  };

  while ((match = tagRe.exec(cleaned)) !== null) {
    if (match.index > cursor) {
      appendText(cleaned.slice(cursor, match.index));
    }
    cursor = match.index + match[0].length;

    const isClose = match[1] === "/";
    const tag = match[2].toLowerCase();
    const attrText = match[3] || "";
    const selfClosing = match[4] === "/" || VOID_ELEMENTS.has(tag);

    if (isClose) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const attrs = parseAttrs(attrText);
    const parent = stack.length ? stack[stack.length - 1] : null;
    const node = {
      tag,
      attrs,
      parent,
      ancestors: [...stack],
      children: [],
      textParts: [],
      inSvg: tag === "svg" || Boolean(parent?.inSvg),
    };
    if (parent) parent.children.push(node);
    nodes.push(node);

    if (!selfClosing) {
      stack.push(node);
    }
  }

  if (cursor < cleaned.length) {
    appendText(cleaned.slice(cursor));
  }

  return nodes;
}

function getText(node) {
  return decodeEntities(node.textParts.join(" ")).replace(/\s+/g, " ").trim();
}

function hasClass(node, className) {
  const cls = node.attrs.class || "";
  return cls.split(/\s+/).includes(className);
}

function isAriaHidden(node) {
  if (node.attrs["aria-hidden"] === "true") return true;
  return node.ancestors.some((a) => a.attrs["aria-hidden"] === "true");
}

function isHiddenNode(node) {
  if (
    node.attrs.__has_hidden ||
    node.attrs["aria-hidden"] === "true" ||
    hasClass(node, "hidden")
  ) {
    return true;
  }
  return node.ancestors.some(
    (a) =>
      a.attrs.__has_hidden ||
      a.attrs["aria-hidden"] === "true" ||
      hasClass(a, "hidden"),
  );
}

function hasDirectOrDescendantAlt(node) {
  for (const child of node.children) {
    if (child.tag === "img" && (child.attrs.alt || "").trim()) return true;
    if (hasDirectOrDescendantAlt(child)) return true;
  }
  return false;
}

function getAccessibleText(node) {
  if (node.attrs["aria-label"]?.trim()) return node.attrs["aria-label"].trim();
  if (node.attrs["aria-labelledby"]?.trim()) {
    return `[labelledby:${node.attrs["aria-labelledby"].trim()}]`;
  }
  // Ignore text inside aria-hidden children and inline SVG markup
  const parts = [];
  for (const child of node.children) {
    if (child.attrs["aria-hidden"] === "true") continue;
    if (child.tag === "svg") {
      if (child.attrs.role === "img" && child.attrs["aria-label"]?.trim()) {
        parts.push(child.attrs["aria-label"].trim());
      }
      continue;
    }
    if (child.tag === "img") {
      if (child.attrs.alt?.trim()) parts.push(child.attrs.alt.trim());
      continue;
    }
    const sub = getAccessibleText(child);
    if (sub) parts.push(sub);
  }
  const ownText = getText(node);
  if (ownText) return ownText;
  if (parts.length) return parts.join(" ").trim();
  if (hasDirectOrDescendantAlt(node)) return "[img-alt]";
  return "";
}

function auditHtml(html, route, { isPrimary = false } = {}) {
  const nodes = parseDocument(html);
  const findings = [];
  const add = (severity, rule, message) => {
    findings.push({ route, severity, rule, message });
  };

  const ids = new Set();
  const labelForMap = new Map();
  for (const n of nodes) {
    if (n.attrs.id) ids.add(n.attrs.id);
    if (n.tag === "label" && n.attrs.for) {
      labelForMap.set(n.attrs.for, n);
    }
  }

  // 1. Images: alt presence, raw filenames, empty alt outside decorative contexts
  for (const n of nodes) {
    if (n.tag !== "img") continue;
    const src = n.attrs.src || "(no src)";
    if (!n.attrs.__has_alt) {
      add("error", "img-alt-missing", `<img> missing alt attribute (${src})`);
      continue;
    }
    const alt = (n.attrs.alt || "").trim();
    if (alt && RAW_FILENAME_ALT_RE.test(alt)) {
      add(
        "error",
        "img-alt-filename",
        `<img> alt looks like a raw filename "${alt}" (${src})`,
      );
      continue;
    }
    if (alt === "") {
      const decorative =
        n.attrs["aria-hidden"] === "true" ||
        isAriaHidden(n) ||
        n.ancestors.some(
          (a) =>
            (a.tag === "a" || a.tag === "button") &&
            Boolean(a.attrs["aria-label"]?.trim() || getText(a)),
        );
      if (!decorative) {
        add(
          isPrimary ? "warning" : "warning",
          "img-alt-empty",
          `<img> has empty alt="" outside an explicit decorative/labelled wrapper (${src})`,
        );
      }
    }
  }

  // 2. Forms & controls: accessible names + error wiring
  for (const n of nodes) {
    if (!["input", "textarea", "select"].includes(n.tag)) continue;
    const type = (n.attrs.type || "").toLowerCase();
    if (n.tag === "input" && type === "hidden") continue;
    if (n.attrs.name === "bot-field" || isHiddenNode(n)) continue;

    const id = n.attrs.id;
    const explicitLabel = id ? labelForMap.get(id) : null;
    const wrappingLabel = n.ancestors.find((a) => a.tag === "label");
    const labelText = explicitLabel
      ? getAccessibleText(explicitLabel)
      : wrappingLabel
        ? getAccessibleText(wrappingLabel)
        : "";
    const ariaLabel = (n.attrs["aria-label"] || "").trim();
    const ariaLabelledBy = (n.attrs["aria-labelledby"] || "").trim();
    const hasName = Boolean(labelText || ariaLabel || ariaLabelledBy);

    if (!hasName) {
      add(
        "error",
        "form-control-label",
        `<${n.tag}${id ? ` id="${id}"` : ""}> has no accessible label`,
      );
    }

    if (n.attrs["data-error"]) {
      const errorId = n.attrs["data-error"];
      if (!ids.has(errorId)) {
        add(
          "error",
          "form-error-target",
          `data-error="${errorId}" does not match any element id`,
        );
      }
    }
  }

  for (const n of nodes) {
    if (n.tag !== "form") continue;
    const isInteractiveForm =
      n.attrs.__has_data_validated_form ||
      n.attrs.__has_data_newsletter_form ||
      n.attrs["data-validated-form"] !== undefined ||
      n.attrs["data-newsletter-form"] !== undefined ||
      n.attrs.role === "search";
    const errTarget = n.attrs["data-error-target"];
    if (
      errTarget &&
      errTarget.startsWith("#") &&
      !ids.has(errTarget.slice(1))
    ) {
      add(
        "error",
        "form-error-target",
        `data-error-target="${errTarget}" does not match any element id`,
      );
    }
    if (isInteractiveForm && n.attrs.role !== "search") {
      const hasLive = nodes.some(
        (m) =>
          m.attrs.role === "alert" ||
          m.attrs["aria-live"] === "polite" ||
          m.attrs["aria-live"] === "assertive",
      );
      if (!hasLive) {
        add(
          "error",
          "form-live-region",
          `<form> has no live region (role="alert" or aria-live) on the page`,
        );
      }
    }
  }

  // 3. Landmarks & skip link
  const mains = nodes.filter((n) => n.tag === "main" && !isAriaHidden(n));
  if (mains.length !== 1) {
    add(
      "error",
      "landmark-main",
      `Expected exactly 1 <main> landmark, found ${mains.length}`,
    );
  }

  const navs = nodes.filter((n) => n.tag === "nav" && !isAriaHidden(n));
  if (navs.length > 1) {
    const unlabeledNavs = navs.filter(
      (n) => !n.attrs["aria-label"] && !n.attrs["aria-labelledby"],
    );
    if (unlabeledNavs.length > 0) {
      add(
        "warning",
        "landmark-nav-label",
        `${unlabeledNavs.length} of ${navs.length} <nav> landmarks lack aria-label/aria-labelledby`,
      );
    }
  }

  const pageFooters = nodes.filter(
    (n) =>
      n.tag === "footer" &&
      !isAriaHidden(n) &&
      !n.ancestors.some((a) => a.tag === "article" || a.tag === "section"),
  );
  if (pageFooters.length === 0) {
    add("warning", "landmark-footer", "No page-level <footer> landmark found");
  }

  const skipLink = nodes.find(
    (n) =>
      n.tag === "a" &&
      typeof n.attrs.href === "string" &&
      n.attrs.href.startsWith("#") &&
      /skip/i.test(getText(n)),
  );
  if (nodes.some((n) => n.tag === "nav")) {
    if (!skipLink) {
      add("error", "skip-link-missing", "No skip link found");
    } else {
      const targetId = skipLink.attrs.href.slice(1);
      if (!ids.has(targetId)) {
        add(
          "error",
          "skip-link-target",
          `Skip link target "#${targetId}" does not exist`,
        );
      }
    }
  }

  // 4. Headings: single h1 and hierarchy skips
  const headings = nodes
    .filter((n) => /^h[1-6]$/.test(n.tag) && !isAriaHidden(n))
    .map((n) => ({ level: Number(n.tag[1]), text: getText(n) }));

  const h1Count = headings.filter((h) => h.level === 1).length;
  if (h1Count !== 1) {
    add("error", "heading-h1", `Expected exactly 1 <h1>, found ${h1Count}`);
  }
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1) {
      add(
        "warning",
        "heading-skip",
        `Heading level skipped: h${headings[i - 1].level} ("${headings[i - 1].text.slice(0, 40)}") -> h${headings[i].level} ("${headings[i].text.slice(0, 40)}")`,
      );
    }
  }

  // 5. Interactive semantics & keyboard traps
  for (const n of nodes) {
    if (n.tag === "a" && n.attrs.__has_href) {
      if (isAriaHidden(n)) {
        const ti = n.attrs.tabindex;
        if (
          ti !== "-1" &&
          !isHiddenNode({
            ...n,
            attrs: { ...n.attrs, "aria-hidden": undefined },
            ancestors: n.ancestors.map((a) => ({
              ...a,
              attrs: { ...a.attrs, "aria-hidden": undefined },
            })),
          })
        ) {
          add(
            "error",
            "aria-hidden-focusable",
            `Focusable <a href="${n.attrs.href}"> inside aria-hidden="true" without tabindex="-1"`,
          );
        }
        continue;
      }
      const name = getAccessibleText(n);
      if (!name) {
        add(
          "error",
          "empty-link",
          `<a href="${n.attrs.href}"> has no accessible name`,
        );
      }
    } else if (n.tag === "button") {
      if (isAriaHidden(n)) {
        const hiddenByAttrOrClass =
          n.attrs.__has_hidden ||
          hasClass(n, "hidden") ||
          n.ancestors.some(
            (a) => a.attrs.__has_hidden || hasClass(a, "hidden"),
          );
        if (
          n.attrs.tabindex !== "-1" &&
          !n.attrs.__has_disabled &&
          !hiddenByAttrOrClass
        ) {
          add(
            "error",
            "aria-hidden-focusable",
            `<button> inside aria-hidden="true" without tabindex="-1" or disabled`,
          );
        }
        continue;
      }
      const name = getAccessibleText(n);
      if (!name) {
        add(
          "error",
          "empty-button",
          `<button class="${n.attrs.class || ""}"> has no accessible name`,
        );
      }
    }

    if (n.attrs.__has_tabindex) {
      const ti = Number(n.attrs.tabindex);
      if (Number.isFinite(ti) && ti > 0) {
        add(
          "error",
          "positive-tabindex",
          `<${n.tag}> uses positive tabindex="${n.attrs.tabindex}"`,
        );
      }
    }

    if (n.attrs.role === "dialog" && !isHiddenNode(n)) {
      if (!n.attrs["aria-label"] && !n.attrs["aria-labelledby"]) {
        add(
          "error",
          "dialog-label",
          `Visible role="dialog" missing accessible name`,
        );
      }
    }
  }

  return findings;
}

async function walkHtml(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkHtml(full)));
    } else if (entry.name.endsWith(".html")) {
      files.push(full);
    }
  }
  return files;
}

function routeToFile(route) {
  if (route === "/") return path.join(outputDir, "index.html");
  const clean = route.replace(/^\/|\/$/g, "");
  return path.join(outputDir, clean, "index.html");
}

function fileToRoute(filePath) {
  const rel = path.relative(outputDir, filePath).replace(/\\/g, "/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html"))
    return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

async function findLongestPostRoute() {
  const blogDir = path.join(outputDir, "blog");
  let files = [];
  try {
    files = (await walkHtml(blogDir)).filter(
      (f) => f !== path.join(blogDir, "index.html"),
    );
  } catch {
    return null;
  }
  let best = null;
  let bestSize = -1;
  for (const f of files) {
    const html = await readFile(f, "utf8");
    if (!html.includes('"@type": "BlogPosting"')) continue;
    const s = await stat(f);
    if (s.size > bestSize) {
      bestSize = s.size;
      best = f;
    }
  }
  return best ? fileToRoute(best) : null;
}

async function auditFeedArchive() {
  const findings = [];
  const archivePath = path.join(outputDir, "feed-archive.json");
  try {
    await access(archivePath);
  } catch {
    return findings;
  }
  const entries = JSON.parse(await readFile(archivePath, "utf8"));
  for (const [idx, entry] of entries.entries()) {
    for (const view of ["stream", "list", "grid"]) {
      const html = entry?.[view];
      if (!html) continue;
      const nodes = parseDocument(html);
      for (const n of nodes) {
        if (n.tag !== "img") continue;
        const src = n.attrs.src || "(no src)";
        if (!n.attrs.__has_alt) {
          findings.push({
            route: `/feed-archive.json[${idx}].${view}`,
            severity: "error",
            rule: "img-alt-missing",
            message: `<img> missing alt attribute (${src})`,
          });
          continue;
        }
        const alt = (n.attrs.alt || "").trim();
        if (alt && RAW_FILENAME_ALT_RE.test(alt)) {
          findings.push({
            route: `/feed-archive.json[${idx}].${view}`,
            severity: "error",
            rule: "img-alt-filename",
            message: `<img> alt looks like a raw filename "${alt}" (${src})`,
          });
        } else if (alt === "") {
          const decorative =
            n.attrs["aria-hidden"] === "true" ||
            isAriaHidden(n) ||
            n.ancestors.some(
              (a) =>
                (a.tag === "a" || a.tag === "button") &&
                Boolean(a.attrs["aria-label"]?.trim() || getText(a)),
            );
          if (!decorative) {
            findings.push({
              route: `/feed-archive.json[${idx}].${view}`,
              severity: "error",
              rule: "img-alt-empty",
              message: `<img> has empty alt="" outside decorative wrapper (${src})`,
            });
          }
        }
      }
    }
  }
  return findings;
}

async function main() {
  const longPostRoute = await findLongestPostRoute();
  const targetRoutes = [...PRIMARY_ROUTES];
  if (longPostRoute) targetRoutes.push(longPostRoute);

  const primarySet = new Set(targetRoutes);
  const primaryFindings = [];

  for (const route of targetRoutes) {
    const file = routeToFile(route);
    let html;
    try {
      html = await readFile(file, "utf8");
    } catch {
      primaryFindings.push({
        route,
        severity: "error",
        rule: "route-missing",
        message: `Built route file missing: ${path.relative(outputDir, file)}`,
      });
      continue;
    }
    primaryFindings.push(...auditHtml(html, route, { isPrimary: true }));
  }

  const archiveFindings = await auditFeedArchive();
  primaryFindings.push(...archiveFindings);

  const primaryErrors = primaryFindings.filter((f) => f.severity === "error");
  const primaryWarnings = primaryFindings.filter(
    (f) => f.severity === "warning",
  );

  console.log(
    `Primary routes audited (${targetRoutes.length} routes + feed-archive.json): ${primaryErrors.length} error(s), ${primaryWarnings.length} warning(s)`,
  );
  for (const f of primaryFindings) {
    const icon = f.severity === "error" ? "✗" : "!";
    console.log(
      `  ${icon} [${f.severity}] ${f.route} (${f.rule}): ${f.message}`,
    );
  }

  // Scan remaining built HTML routes to track site-wide findings cleanly
  const allHtmlFiles = await walkHtml(outputDir);
  const secondaryFindings = [];
  for (const file of allHtmlFiles) {
    const route = fileToRoute(file);
    if (primarySet.has(route)) continue;
    if (route.startsWith("/admin/")) continue;
    // Skip standalone non-layout LLM demo artifacts inside posts/static
    if (
      file.endsWith(".html") &&
      !file.endsWith("index.html") &&
      !route.endsWith("/404.html")
    ) {
      continue;
    }
    const html = await readFile(file, "utf8");
    if (!/<body\b/i.test(html)) continue;
    secondaryFindings.push(...auditHtml(html, route, { isPrimary: false }));
  }

  const byRule = new Map();
  for (const f of secondaryFindings) {
    const key = `${f.severity}:${f.rule}`;
    if (!byRule.has(key))
      byRule.set(key, { ...f, routes: new Set(), count: 0 });
    const entry = byRule.get(key);
    entry.routes.add(f.route);
    entry.count += 1;
  }

  console.log(
    `\nSecondary routes scanned (${allHtmlFiles.length - targetRoutes.length} files): ${secondaryFindings.length} finding(s) across ${byRule.size} rule(s)`,
  );
  for (const entry of byRule.values()) {
    const sample = [...entry.routes].slice(0, 3).join(", ");
    console.log(
      `  - [${entry.severity}] ${entry.rule}: ${entry.count} occurrence(s) across ${entry.routes.size} route(s) (e.g. ${sample})`,
    );
  }

  if (showAll && secondaryFindings.length) {
    console.log("\nDetailed secondary findings:");
    for (const f of secondaryFindings) {
      console.log(`  [${f.severity}] ${f.route} (${f.rule}): ${f.message}`);
    }
  }

  if (primaryErrors.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`Accessibility audit failed to run: ${error.message}`);
  process.exitCode = 1;
});
