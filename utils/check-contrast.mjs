#!/usr/bin/env node
// Audit WCAG 2.x AA color contrast on built _site routes using axe-core and
// Playwright in both light and dark color schemes at 1280px and 390px widths.
//
// Usage:
//   node utils/check-contrast.mjs
//   node utils/check-contrast.mjs --report-only
//   node utils/check-contrast.mjs --routes /,/about/
//   node utils/check-contrast.mjs --screenshots <dir>
//   node utils/check-contrast.mjs --json

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, stat } from "node:fs/promises";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";

const DEFAULT_ROUTES = [
  "/",
  "/blog/herding-multi-agent-teams/",
  "/blog/template/",
  "/notes/",
  "/snippets/",
  "/more/",
  "/now/",
  "/about/",
];

const VIEWPORTS = [
  { name: "1280", width: 1280, height: 900 },
  { name: "390", width: 390, height: 844 },
];

const SCHEMES = ["light", "dark"];

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

function parseArgs(argv) {
  const opts = {
    siteDir: path.resolve("_site"),
    routes: [...DEFAULT_ROUTES],
    reportOnly: false,
    json: false,
    screenshotsDir: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--report-only") {
      opts.reportOnly = true;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--site" && argv[i + 1]) {
      opts.siteDir = path.resolve(argv[++i]);
    } else if (arg === "--routes" && argv[i + 1]) {
      opts.routes = argv[++i]
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);
    } else if (arg === "--screenshots" && argv[i + 1]) {
      opts.screenshotsDir = path.resolve(argv[++i]);
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node utils/check-contrast.mjs [--report-only] [--json] [--site _site] [--routes /,/about/] [--screenshots dir]",
      );
      process.exit(0);
    }
  }
  return opts;
}

function resolveDlxPackages() {
  const pathEntries = (process.env.PATH || "").split(path.delimiter);
  for (const entry of pathEntries) {
    if (!entry.endsWith(`${path.sep}.bin`) && !entry.endsWith("/.bin"))
      continue;
    const nodeModulesDir = path.resolve(entry, "..");
    if (!existsSync(path.join(nodeModulesDir, "playwright-core"))) continue;
    if (!existsSync(path.join(nodeModulesDir, "axe-core"))) continue;
    const req = createRequire(path.join(nodeModulesDir, "_anchor.js"));
    try {
      const playwright = req("playwright-core");
      const axe = req("axe-core");
      return { playwright, axe };
    } catch {
      /* keep searching PATH */
    }
  }
  return null;
}

function ensureDlxEnvironment() {
  const loaded = resolveDlxPackages();
  if (loaded) return loaded;

  if (process.env.CHECK_CONTRAST_DLX === "1") {
    throw new Error(
      "Could not load playwright-core and axe-core even inside pnpm dlx.",
    );
  }

  const res = spawnSync(
    "pnpm",
    [
      "--package=playwright-core",
      "--package=axe-core",
      "dlx",
      process.execPath,
      ...process.argv.slice(1),
    ],
    {
      stdio: "inherit",
      env: { ...process.env, CHECK_CONTRAST_DLX: "1" },
    },
  );
  process.exit(res.status ?? 1);
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

async function resolveFile(siteDir, urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  const rel = cleanPath.replace(/^\/+/, "");
  const candidates = [
    path.join(siteDir, rel),
    path.join(siteDir, rel, "index.html"),
    path.join(siteDir, `${rel}.html`),
  ];
  for (const file of candidates) {
    const resolved = path.resolve(file);
    if (!resolved.startsWith(siteDir)) continue;
    try {
      const info = await stat(resolved);
      if (info.isFile()) return resolved;
    } catch {
      /* try next */
    }
  }
  return null;
}

function startStaticServer(siteDir) {
  const server = http.createServer(async (req, res) => {
    try {
      const filePath = await resolveFile(siteDir, req.url || "/");
      if (!filePath) {
        const notFound = path.join(siteDir, "404.html");
        if (existsSync(notFound)) {
          res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
          res.end(await readFile(notFound));
          return;
        }
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      });
      res.end(await readFile(filePath));
    } catch (err) {
      res.writeHead(500);
      res.end(err.message);
    }
  });

  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

function summarizeNode(node) {
  const check = node.any?.[0] || node.all?.[0] || node.none?.[0];
  const data = check?.data || {};
  return {
    target: node.target?.join(" ") || "",
    html: (node.html || "").replace(/\s+/g, " ").slice(0, 140),
    fgColor: data.fgColor || null,
    bgColor: data.bgColor || null,
    contrastRatio: data.contrastRatio
      ? Number(data.contrastRatio.toFixed(2))
      : null,
    expectedContrastRatio: data.expectedContrastRatio || null,
    fontSize: data.fontSize || null,
    fontWeight: data.fontWeight || null,
    summary: node.failureSummary?.replace(/\s+/g, " ").trim() || "",
  };
}

function slugForRoute(route) {
  const clean = route.replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9]+/g, "-");
  return clean || "home";
}

async function run() {
  const opts = parseArgs(process.argv.slice(2));
  if (!existsSync(opts.siteDir)) {
    console.error(
      `Built site directory not found: ${opts.siteDir}. Run "npm run build" first.`,
    );
    process.exit(1);
  }

  const { playwright, axe } = ensureDlxEnvironment();
  const executablePath = findBrowserExecutable();
  const { server, baseUrl } = await startStaticServer(opts.siteDir);

  if (opts.screenshotsDir) {
    await mkdir(opts.screenshotsDir, { recursive: true });
  }

  let browser;
  try {
    browser = await playwright.chromium.launch({
      ...(executablePath ? { executablePath } : {}),
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });

    const results = [];
    let totalViolations = 0;

    for (const route of opts.routes) {
      for (const scheme of SCHEMES) {
        for (const viewport of VIEWPORTS) {
          const context = await browser.newContext({
            viewport: { width: viewport.width, height: viewport.height },
            colorScheme: scheme,
          });
          const page = await context.newPage();

          // Abort external requests so offline/local audits never hang on third-party scripts/fonts.
          await page.route("**/*", (reqRoute) => {
            const url = reqRoute.request().url();
            if (
              url.startsWith(baseUrl) ||
              url.startsWith("data:") ||
              url.startsWith("blob:")
            ) {
              reqRoute.continue();
            } else {
              reqRoute.abort();
            }
          });

          await page.goto(`${baseUrl}${route}`, {
            waitUntil: "domcontentloaded",
          });
          await page.evaluate(async () => {
            if (document.fonts?.ready) {
              await document.fonts.ready;
            }
            const finite = document
              .getAnimations()
              .filter((a) => a.effect?.getTiming?.().iterations !== Infinity);
            await Promise.race([
              Promise.allSettled(finite.map((a) => a.finished)),
              new Promise((r) => setTimeout(r, 1500)),
            ]);
          });
          await page.waitForTimeout(100);

          const hasDarkClass = await page.evaluate(() =>
            document.documentElement.classList.contains("dark"),
          );
          if ((scheme === "dark") !== hasDarkClass) {
            throw new Error(
              `Theme mismatch on ${route} (${scheme}): html.dark=${hasDarkClass}`,
            );
          }

          if (opts.screenshotsDir) {
            const filename = `${slugForRoute(route)}-${scheme}-${viewport.name}.png`;
            await page.screenshot({
              path: path.join(opts.screenshotsDir, filename),
              fullPage: false,
            });
          }

          await page.addScriptTag({ content: axe.source });
          const axeResult = await page.evaluate(async () => {
            return window.axe.run(document, {
              runOnly: {
                type: "rule",
                values: ["color-contrast"],
              },
            });
          });

          const violation = axeResult.violations[0];
          const nodes = violation ? violation.nodes.map(summarizeNode) : [];
          const incompleteNodes = (axeResult.incomplete[0]?.nodes || []).map(
            summarizeNode,
          );
          totalViolations += nodes.length;

          results.push({
            route,
            scheme,
            viewport: viewport.name,
            count: nodes.length,
            incompleteCount: incompleteNodes.length,
            nodes,
            incompleteNodes,
          });

          await context.close();
        }
      }
    }

    if (opts.json) {
      console.log(JSON.stringify({ totalViolations, results }, null, 2));
    } else {
      console.log("\nWCAG 2.x AA color-contrast audit (axe-core):\n");
      const byRoute = new Map();
      for (const r of results) {
        if (!byRoute.has(r.route)) byRoute.set(r.route, {});
        byRoute.get(r.route)[`${r.scheme}-${r.viewport}`] = r.count;
      }

      console.log(`${"Route".padEnd(38)} | L-1280 | L-390 | D-1280 | D-390`);
      console.log(
        `${"-".repeat(38)}-+-${"-".repeat(6)}-+-${"-".repeat(5)}-+-${"-".repeat(6)}-+-${"-".repeat(5)}`,
      );
      for (const [route, counts] of byRoute.entries()) {
        console.log(
          `${route.padEnd(38)} | ${String(counts["light-1280"]).padStart(6)} | ${String(counts["light-390"]).padStart(5)} | ${String(counts["dark-1280"]).padStart(6)} | ${String(counts["dark-390"]).padStart(5)}`,
        );
      }

      for (const r of results) {
        if (r.count === 0) continue;
        console.log(
          `\n[${r.scheme} ${r.viewport}px] ${r.route} (${r.count} violation(s)):`,
        );
        for (const node of r.nodes) {
          console.log(
            `  - ${node.target} | fg=${node.fgColor} bg=${node.bgColor} ratio=${node.contrastRatio} (need ${node.expectedContrastRatio}) | ${node.html}`,
          );
        }
      }

      console.log(`\nTotal color-contrast node violations: ${totalViolations}`);
    }

    if (totalViolations > 0 && !opts.reportOnly) {
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
