import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const outputDir = path.resolve(process.argv[2] || "_site");
const siteOrigin = "https://carteakey.dev";
// Posts that stacked graphics before the one-graphic rule. Take a post off this
// list when it is trimmed. Don't add new ones.
const STACKED_GRAPHICS = new Set([
  "agents/ai-subscription-api-forensics",
  "alvidaa/alvidaa",
  "battle-of-the-image-generators",
  "building-my-own-windowswap",
  "i-thought-i-hit-100k-views",
  "local-inference/local-llm-optimization",
  "local-inference/optimizing-gpt-oss-120b-local-inference",
  "local-inference/optimizing-inkling-2-mini-on-an-rtx-4070",
  "local-inference/qwen3-8-27b-vs-flash-next",
  "local-inference/running-qwen4-35b-a3b-on-an-rtx-4070",
  "local-inference/strata-on-an-rtx-4070",
  "local-inference/unsloth-dynamic-vs-gsq-quants",
  "notes-on-ai-unsorted",
  "sortling/the-unforwarder-how-i-stopped-backing-up-junk-photos",
  "template", // shows every element on purpose
]);
const failures = [];
const passes = [];

function check(condition, message) {
  (condition ? passes : failures).push(message);
}

async function readOutput(relativePath) {
  return readFile(path.join(outputDir, relativePath), "utf8");
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    files.push(...(entry.isDirectory() ? await walk(entryPath) : [entryPath]));
  }

  return files;
}

function attribute(html, selectorPattern, attributeName) {
  const tag = html.match(selectorPattern)?.[0];
  return tag?.match(new RegExp(`${attributeName}=["']([^"']+)["']`, "i"))?.[1];
}

function jsonLdBlocks(html) {
  return [
    ...html.matchAll(
      /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map((match) => match[1].trim());
}

async function verifyLocalImage(urlValue, label) {
  let parsed;

  try {
    parsed = new URL(urlValue);
  } catch {
    check(false, `${label} is an absolute URL`);
    return;
  }

  check(parsed.protocol === "https:", `${label} uses HTTPS`);

  if (parsed.origin === siteOrigin) {
    const localPath = path.join(
      outputDir,
      decodeURIComponent(parsed.pathname).replace(/^\//, ""),
    );
    try {
      await access(localPath);
      check(true, `${label} exists in the built site`);
    } catch {
      check(false, `${label} exists in the built site (${parsed.pathname})`);
    }
  }
}

async function verifyMetadata(html, label) {
  const canonical = attribute(
    html,
    /<link\b[^>]*rel=["']canonical["'][^>]*>/i,
    "href",
  );
  const ogUrl = attribute(
    html,
    /<meta\b[^>]*property=["']og:url["'][^>]*>/i,
    "content",
  );
  const ogImage = attribute(
    html,
    /<meta\b[^>]*property=["']og:image["'][^>]*>/i,
    "content",
  );
  const twitterCard = attribute(
    html,
    /<meta\b[^>]*name=["']twitter:card["'][^>]*>/i,
    "content",
  );
  const twitterUrl = attribute(
    html,
    /<meta\b[^>]*name=["']twitter:url["'][^>]*>/i,
    "content",
  );
  const twitterImage = attribute(
    html,
    /<meta\b[^>]*name=["']twitter:image["'][^>]*>/i,
    "content",
  );

  for (const [name, value] of Object.entries({
    canonical,
    ogUrl,
    ogImage,
    twitterUrl,
    twitterImage,
  })) {
    check(
      Boolean(value) &&
        URL.canParse(value) &&
        new URL(value).protocol === "https:",
      `${label}: ${name} is an absolute HTTPS URL`,
    );
  }

  check(
    twitterCard === "summary_large_image",
    `${label}: Twitter card is summary_large_image`,
  );
  check(
    canonical === ogUrl && canonical === twitterUrl,
    `${label}: canonical, Open Graph, and Twitter URLs agree`,
  );
  check(
    ogImage === twitterImage,
    `${label}: Open Graph and Twitter images agree`,
  );

  if (ogImage) {
    await verifyLocalImage(ogImage, `${label}: social image`);
  }

  const blocks = jsonLdBlocks(html);
  check(blocks.length > 0, `${label}: JSON-LD is present`);
  for (const [index, block] of blocks.entries()) {
    try {
      JSON.parse(block);
      check(true, `${label}: JSON-LD block ${index + 1} parses`);
    } catch (error) {
      check(
        false,
        `${label}: JSON-LD block ${index + 1} parses (${error.message})`,
      );
    }
  }
}

async function verifySocialPreview(html, label) {
  const meta = (property) =>
    attribute(
      html,
      new RegExp(`<meta\\b[^>]*property=["']${property}["'][^>]*>`, "i"),
      "content",
    );
  const source = meta("og:image");
  const twitterSource = attribute(
    html,
    /<meta\b[^>]*name=["']twitter:image["'][^>]*>/i,
    "content",
  );
  check(source === twitterSource, `${label}: social preview URLs agree`);
  if (!source || !URL.canParse(source)) {
    check(false, `${label}: social preview has a valid URL`);
    return;
  }
  const url = new URL(source);
  if (url.origin !== siteOrigin) return;
  const imagePath = path.join(
    outputDir,
    decodeURIComponent(url.pathname).replace(/^\//, ""),
  );
  try {
    const image = sharp(imagePath);
    const metadata = await image.metadata();
    const opaque = !metadata.hasAlpha || (await image.stats()).isOpaque;
    check(opaque, `${label}: social preview is opaque`);
    check(
      Number(meta("og:image:width")) === metadata.width &&
        Number(meta("og:image:height")) === metadata.height,
      `${label}: social dimensions match the actual image`,
    );
    check(
      !url.pathname.startsWith("/img/blog-sketches/"),
      `${label}: social preview uses a derivative, not the raw sketch`,
    );
    if (/\/img\/og\/.*-[a-f0-9]{12}\.png$/.test(url.pathname)) {
      check(
        metadata.width === 1200 && metadata.height === 630,
        `${label}: generated preview is 1200 × 630`,
      );
    }
  } catch (error) {
    check(false, `${label}: social preview can be read (${error.message})`);
  }
}

function verifySamePageAnchors(html, label) {
  const ids = new Set();
  for (const match of html.matchAll(/\bid=["']([^"']+)["']/gi)) {
    ids.add(match[1]);
  }
  const body = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "");
  const broken = [];
  for (const match of body.matchAll(/<a\b[^>]*\bhref=["']#([^"']+)["']/gi)) {
    const raw = match[1];
    if (!raw || raw === "top") continue;
    let target = raw;
    try {
      target = decodeURIComponent(raw);
    } catch {
      /* keep raw */
    }
    if (!ids.has(target) && !ids.has(raw)) {
      broken.push(`#${raw}`);
    }
  }
  if (broken.length > 0) {
    check(
      false,
      `${label}: broken same-page anchor(s): ${[...new Set(broken)].join(", ")}`,
    );
  }
}

// Local link verification: every local or same-origin URL in the built HTML
// must resolve to a file under _site/ or to a rule in src/_redirects. Pure
// helpers below are exported for unit tests; the scan itself runs in main().

const LINK_TAG =
  /<(a|link|img|source|script|video|audio|embed|iframe)\b[^>]*>/gi;

export function pageUrlPath(relativePath) {
  const normalized = `/${relativePath.split(path.sep).join("/")}`;
  if (normalized.endsWith("/index.html")) {
    return normalized.slice(0, -"index.html".length);
  }
  return normalized;
}

export function extractLinkUrls(html) {
  const body = html
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, "$1")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "");
  const urls = [];

  for (const match of body.matchAll(LINK_TAG)) {
    const tag = match[0];
    const attr = (name) =>
      tag.match(
        new RegExp(`(?<![-\\w:])${name}\\s*=\\s*"([^"]*)"`, "i"),
      )?.[1] ??
      tag.match(new RegExp(`(?<![-\\w:])${name}\\s*=\\s*'([^']*)'`, "i"))?.[1];

    const href = attr("href");
    if (href) urls.push(href);
    const src = attr("src");
    if (src) urls.push(src);
    const srcset = attr("srcset");
    if (srcset) {
      for (const candidate of srcset.split(",")) {
        const url = candidate.trim().split(/\s+/)[0];
        if (url) urls.push(url);
      }
    }
  }

  return urls;
}

export function classifyLocalPath(rawValue, pagePath = "/") {
  if (typeof rawValue !== "string") return null;
  const value = rawValue.trim();
  if (!value || value.startsWith("#")) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^https?:\/\//i.test(value)) {
    return null;
  }

  let url;
  try {
    if (value.startsWith("//")) {
      url = new URL(value, siteOrigin);
    } else if (/^https?:\/\//i.test(value)) {
      url = new URL(value);
      if (url.origin !== siteOrigin) return null;
    } else {
      url = new URL(value, `${siteOrigin}${pagePath}`);
    }
  } catch {
    return null;
  }
  if (url.origin !== siteOrigin) return null;

  try {
    return decodeURIComponent(url.pathname);
  } catch {
    return url.pathname;
  }
}

export function parseRedirects(text) {
  const rules = [];

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length < 2) continue;

    let from = parts[0];
    try {
      from = decodeURIComponent(from);
    } catch {
      /* keep the raw from-path */
    }
    rules.push({ from, to: parts[1] });
  }

  return rules;
}

function splitPath(value) {
  const parts = value.split("/");
  return parts.filter(
    (segment, index) =>
      !(segment === "" && (index === 0 || index === parts.length - 1)),
  );
}

function matchPattern(pattern, pathname) {
  const patternSegments = splitPath(pattern);
  const pathSegments = splitPath(pathname);
  const params = {};
  let splat = "";

  for (let i = 0; i < patternSegments.length; i++) {
    const segment = patternSegments[i];
    const isLast = i === patternSegments.length - 1;

    if ((segment === ":splat" || segment === "*") && isLast) {
      splat = pathSegments.slice(i).join("/");
      return { params, splat };
    }
    if (i >= pathSegments.length) return null;
    if (segment.startsWith(":")) {
      params[segment.slice(1)] = pathSegments[i];
    } else if (segment === "*") {
      params.splat = pathSegments[i];
    } else if (segment !== pathSegments[i]) {
      return null;
    }
  }

  return pathSegments.length === patternSegments.length
    ? { params, splat }
    : null;
}

export function matchRedirect(rules, pathname) {
  for (const rule of rules) {
    const match = matchPattern(rule.from, pathname);
    if (match) return { rule, ...match };
  }
  return null;
}

function fileHit(sitePaths, pathname) {
  const withoutSlash =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;
  const candidates = [
    pathname,
    withoutSlash,
    `${withoutSlash}/`,
    pathname.endsWith("/") ? `${pathname}index.html` : `${pathname}/index.html`,
    `${withoutSlash}.html`,
  ];
  return candidates.some((candidate) => sitePaths.has(candidate));
}

export function resolveLocalPath(pathname, { sitePaths, redirects }) {
  const seen = new Set();
  let current = pathname;

  for (let hop = 0; hop <= 5; hop++) {
    if (fileHit(sitePaths, current)) {
      return { ok: true, via: hop === 0 ? "file" : "redirect", path: current };
    }

    const match = matchRedirect(redirects, current);
    if (!match) return { ok: false, via: null, path: current };
    if (seen.has(current)) {
      return { ok: false, via: "redirect", path: current, reason: "loop" };
    }
    seen.add(current);

    const { rule, params, splat } = match;
    const target = rule.to
      .replaceAll(":splat", splat)
      .replace(/:([A-Za-z0-9_]+)/g, (whole, name) => params[name] ?? whole);

    if (/^https?:\/\//i.test(target)) {
      let origin = null;
      try {
        origin = new URL(target).origin;
      } catch {
        /* unparseable absolute target counts as external */
      }
      if (origin !== siteOrigin) {
        return { ok: true, via: "redirect", path: current };
      }
    }
    if (target.startsWith("#")) {
      return { ok: true, via: "redirect", path: current };
    }

    try {
      const targetPath = target.split("#")[0].split("?")[0];
      current = decodeURIComponent(new URL(targetPath, siteOrigin).pathname);
    } catch {
      return { ok: true, via: "redirect", path: current };
    }
  }

  return { ok: false, via: "redirect", path: current, reason: "chain" };
}

async function buildSitePathSet() {
  const files = await walk(outputDir);
  const paths = new Set();

  for (const file of files) {
    const urlPath = `/${path.relative(outputDir, file).split(path.sep).join("/")}`;
    paths.add(urlPath);
    if (urlPath.endsWith("/index.html")) {
      paths.add(urlPath.slice(0, -"index.html".length));
      paths.add(urlPath.slice(0, -"/index.html".length) || "/");
    }
  }

  return paths;
}

async function loadRedirectRules() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve("src/_redirects"),
    path.join(scriptDir, "..", "src", "_redirects"),
    path.join(outputDir, "_redirects"),
  ];

  for (const candidate of candidates) {
    try {
      return parseRedirects(await readFile(candidate, "utf8"));
    } catch {
      /* try the next candidate */
    }
  }

  return [];
}

async function verifyLocalLinks() {
  const sitePaths = await buildSitePathSet();
  const redirects = await loadRedirectRules();
  const htmlFiles = (await walk(outputDir)).filter((file) =>
    file.endsWith(".html"),
  );
  const broken = new Map();
  let checked = 0;

  for (const file of htmlFiles) {
    const pagePath = pageUrlPath(path.relative(outputDir, file));
    const html = await readFile(file, "utf8");

    for (const raw of extractLinkUrls(html)) {
      const pathname = classifyLocalPath(raw, pagePath);
      if (pathname === null) continue;
      checked++;

      const resolved = resolveLocalPath(pathname, { sitePaths, redirects });
      if (!resolved.ok) {
        const key = `${pagePath}\n${pathname}`;
        if (!broken.has(key)) broken.set(key, { pagePath, raw, pathname });
      }
    }
  }

  for (const { pagePath, raw, pathname } of broken.values()) {
    check(
      false,
      `Broken local link on ${pagePath}: ${raw} (resolved: ${pathname})`,
    );
  }
  if (broken.size === 0) {
    check(
      true,
      `Local links resolve against built site and redirects (${checked} checked)`,
    );
  }
}

async function main() {
  const home = await readOutput("index.html");
  const archive = await readOutput("blog/index.html");
  const notes = await readOutput("notes/index.html");
  const projects = await readOutput("projects/index.html");
  const easterEggs = await readOutput("static/js/easter-eggs.js");
  const collectionViews = await readOutput("static/js/collection-views.js");
  const blogRoot = path.join(outputDir, "blog");
  const blogFiles = (await walk(blogRoot)).filter(
    (file) =>
      file.endsWith("index.html") && file !== path.join(blogRoot, "index.html"),
  );
  let representativePost;
  let representativePath;

  for (const file of blogFiles) {
    const html = await readFile(file, "utf8");
    const slug = path.relative(blogRoot, path.dirname(file));
    if (html.includes("data-graphics=") && !STACKED_GRAPHICS.has(slug)) {
      check(
        false,
        `Post (${slug}) has one graphic per piece of text: put a paragraph between them, or cut one`,
      );
    }
    if (html.includes('"@type": "BlogPosting"')) {
      representativePost ||= html;
      representativePath ||= path.relative(outputDir, file);
      await verifySocialPreview(
        html,
        `Post (${path.relative(outputDir, file)})`,
      );
      verifySamePageAnchors(html, `Post (${path.relative(outputDir, file)})`);
    }
  }

  check(
    Boolean(representativePost),
    "A generated BlogPosting page is available for metadata checks",
  );
  check(
    home.includes("/static/js/easter-eggs.js"),
    "The shared layout loads the easter-egg script",
  );
  check(
    home.includes('src="/img/headshot-halftone.svg"'),
    "The home profile image uses the halftone portrait",
  );
  const hub = await readOutput("blog/local-inference/index.html");
  check(
    ["hub-picks", "hub-latest", "hub-guide", "hub-models", "hub-older"].every(
      (id) => hub.includes(`id="${id}"`),
    ) && (hub.match(/class="home-start-link"/g) || []).length === 3,
    "The local AI hub renders its picks, latest posts, guide, model table and older guides",
  );
  try {
    await access(path.join(outputDir, "img/headshot-halftone.svg"));
    check(true, "The halftone portrait exists in the built site");
  } catch {
    check(false, "The halftone portrait exists in the built site");
  }
  check(
    easterEggs.includes("konamiCode") &&
      easterEggs.includes("unlockAchievement") &&
      easterEggs.includes("toggleVault76Mode"),
    "The easter-egg triggers (Konami, achievements, Vault 76) remain in the script",
  );
  check(
    archive.includes("feed-list-row") &&
      archive.includes("feed-list-row-thumb"),
    "The post list keeps its shared row and thumbnail classes",
  );
  check(
    archive.includes('class="collection-list"') &&
      archive.includes("collection-wall feed-masonry") &&
      archive.includes("collectionView('blog-view', 'list'"),
    "Writing renders its list and wall views through the collection engine",
  );
  const data = await readOutput("data/index.html");
  check(
    data.includes('class="book-spine-title"') &&
      data.includes("collectionView('reading-want-view', 'spines'") &&
      data.includes('class="book-cover-read"') &&
      data.includes('src="/img/books/dune.png"'),
    "The reading shelf renders spines, inked covers and progress",
  );
  check(
    projects.includes("projects-collection-grid") &&
      projects.includes("['grid', 'list']"),
    "Projects keeps both wall and list layouts",
  );
  check(
    projects.includes("collectionView('projects-view', 'grid'"),
    "Projects defaults to the project wall",
  );
  check(
    notes.includes("['stream', 'list']") &&
      notes.includes("data-collection-index"),
    "Notes renders stream and list layouts through the collection engine",
  );
  check(
    notes.includes("collectionView('notes-view', 'stream'"),
    "Notes defaults to the reading stream",
  );
  check(
    collectionViews.includes("localStorage.setItem") &&
      collectionViews.includes("feed:layout"),
    "Collection view preferences persist and relayout masonry grids",
  );
  try {
    await access(path.join(outputDir, "hi/index.html"));
    check(
      false,
      "The Hindi proof page remains unpublished while translation work is paused",
    );
  } catch {
    check(
      true,
      "The Hindi proof page remains unpublished while translation work is paused",
    );
  }

  await verifyLocalLinks();

  await verifyMetadata(home, "Home page");
  await verifySocialPreview(home, "Home page");
  if (representativePost) {
    await verifyMetadata(
      representativePost,
      `Post page (${representativePath})`,
    );
  }

  for (const message of passes) {
    console.log(`✓ ${message}`);
  }

  if (failures.length > 0) {
    for (const message of failures) {
      console.error(`✗ ${message}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(`\n${passes.length} UI smoke checks passed.`);
}

const isMainModule =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  main().catch((error) => {
    console.error(`UI verification could not run: ${error.message}`);
    process.exitCode = 1;
  });
}
