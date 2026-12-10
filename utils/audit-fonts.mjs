#!/usr/bin/env node
// Measure font network transfers and computed font weight usage via headless Chrome CDP.
// Usage: node utils/audit-fonts.mjs [path ...]   (defaults to "/")
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const SITE_DIR = path.resolve("_site");
const CHROME_PATH =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url, "http://127.0.0.1");
        let relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, "");
        let target = path.join(rootDir, relPath);
        if (!target.startsWith(rootDir)) {
          res.writeHead(403).end("Forbidden");
          return;
        }
        try {
          const st = await stat(target);
          if (st.isDirectory()) target = path.join(target, "index.html");
        } catch {
          if (!path.extname(target)) {
            target = path.join(target, "index.html");
          }
        }
        const data = await readFile(target);
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
        });
        res.end(data);
      } catch {
        res.writeHead(404).end("Not found");
      }
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function launchChrome(userDataDir) {
  return new Promise((resolve, reject) => {
    const args = [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--disable-extensions",
      "--disable-background-networking",
      "--window-size=1280,900",
      "about:blank",
    ];
    const proc = spawn(CHROME_PATH, args, {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      reject(new Error(`Timed out waiting for Chrome DevTools:\n${stderr}`));
    }, 15000);

    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve({ proc, wsUrl: match[1] });
      }
    });
    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}):\n${stderr}`));
    });
  });
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const listeners = new Set();

    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}, sessionId = undefined) {
          const id = nextId++;
          const payload = sessionId
            ? { id, method, params, sessionId }
            : { id, method, params };
          return new Promise((res, rej) => {
            pending.set(id, { res, rej, method });
            ws.send(JSON.stringify(payload));
          });
        },
        onEvent(fn) {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
        close() {
          ws.close();
        },
      });
    });

    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej, method } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) {
          rej(new Error(`${method}: ${msg.error.message}`));
        } else {
          res(msg.result);
        }
      } else if (msg.method) {
        for (const fn of listeners) fn(msg);
      }
    });

    ws.addEventListener("error", (err) => reject(err));
  });
}

async function auditRoute(cdp, sessionId, baseUrl, routePath) {
  const requests = new Map();
  let loadResolve;
  const loadDone = new Promise((r) => {
    loadResolve = r;
  });

  const off = cdp.onEvent((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === "Network.requestWillBeSent") {
      const { requestId, request, type } = msg.params;
      requests.set(requestId, {
        url: request.url,
        type,
        status: null,
        mimeType: null,
        encodedDataLength: 0,
        failed: null,
      });
    } else if (msg.method === "Network.responseReceived") {
      const { requestId, response, type } = msg.params;
      const entry = requests.get(requestId) || {
        url: response.url,
        type,
        encodedDataLength: 0,
      };
      entry.status = response.status;
      entry.mimeType = response.mimeType;
      entry.type = type || entry.type;
      requests.set(requestId, entry);
    } else if (msg.method === "Network.loadingFinished") {
      const { requestId, encodedDataLength } = msg.params;
      const entry = requests.get(requestId);
      if (entry) entry.encodedDataLength = encodedDataLength;
    } else if (msg.method === "Network.loadingFailed") {
      const { requestId, errorText } = msg.params;
      const entry = requests.get(requestId);
      if (entry) entry.failed = errorText;
    } else if (msg.method === "Page.loadEventFired") {
      loadResolve();
    }
  });

  await cdp.send("Page.navigate", { url: `${baseUrl}${routePath}` }, sessionId);
  await Promise.race([
    loadDone,
    new Promise((_, rej) =>
      setTimeout(() => rej(new Error(`Timeout loading ${routePath}`)), 15000),
    ),
  ]);

  // Wait for document.fonts.ready and any late lazy font triggers
  const domAudit = await cdp.send(
    "Runtime.evaluate",
    {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        await document.fonts.ready;
        await new Promise((r) => setTimeout(r, 300));
        const loadedFonts = [];
        for (const f of document.fonts) {
          if (f.status === "loaded") {
            loadedFonts.push({
              family: f.family,
              weight: f.weight,
              style: f.style,
              unicodeRange: f.unicodeRange,
            });
          }
        }
        const weightUsage = {};
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          if (!node.nodeValue || !node.nodeValue.trim()) continue;
          const el = node.parentElement;
          if (!el) continue;
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden") continue;
          const key = cs.fontFamily + " | " + cs.fontWeight + " | " + cs.fontStyle;
          if (!weightUsage[key]) {
            weightUsage[key] = {
              fontFamily: cs.fontFamily,
              fontWeight: cs.fontWeight,
              fontStyle: cs.fontStyle,
              count: 0,
              samples: [],
            };
          }
          weightUsage[key].count++;
          if (weightUsage[key].samples.length < 5) {
            const cls = el.className && typeof el.className === "string"
              ? "." + el.className.trim().split(/\\s+/).slice(0, 3).join(".")
              : el.tagName.toLowerCase();
            const text = node.nodeValue.trim().slice(0, 40);
            weightUsage[key].samples.push(cls + ": " + JSON.stringify(text));
          }
        }
        return {
          loadedFonts,
          weightUsage: Object.values(weightUsage),
        };
      })()`,
    },
    sessionId,
  );

  off();

  const allRequests = [...requests.values()];
  const fontRequests = allRequests.filter(
    (r) =>
      r.type === "Font" ||
      /\.(woff2?|ttf|otf)(\?|$)/i.test(r.url) ||
      /fonts\.(googleapis|gstatic)\.com/i.test(r.url),
  );
  const totalBytes = allRequests.reduce(
    (sum, r) => sum + (r.encodedDataLength || 0),
    0,
  );
  const fontBytes = fontRequests.reduce(
    (sum, r) => sum + (r.encodedDataLength || 0),
    0,
  );

  return {
    route: routePath,
    totalRequests: allRequests.length,
    totalBytes,
    fontRequests,
    fontBytes,
    loadedFonts: domAudit.result.value.loadedFonts,
    weightUsage: domAudit.result.value.weightUsage,
  };
}

const routes = process.argv.slice(2);
if (routes.length === 0) routes.push("/");

const userDataDir = await mkdtemp(path.join(os.tmpdir(), "chrome-font-audit-"));
const { server, baseUrl } = await startStaticServer(SITE_DIR);

let chrome;
let cdp;
try {
  chrome = await launchChrome(userDataDir);
  cdp = await createCdpClient(chrome.wsUrl);
  const { targetInfos } = await cdp.send("Target.getTargets");
  const pageTarget = targetInfos.find((t) => t.type === "page");
  const { sessionId } = await cdp.send("Target.attachToTarget", {
    targetId: pageTarget.targetId,
    flatten: true,
  });

  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Network.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);
  await cdp.send(
    "Network.setCacheDisabled",
    { cacheDisabled: true },
    sessionId,
  );

  const results = [];
  for (const route of routes) {
    results.push(await auditRoute(cdp, sessionId, baseUrl, route));
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  if (cdp) cdp.close();
  if (chrome?.proc) chrome.proc.kill("SIGKILL");
  server.closeAllConnections?.();
  server.close();
  await rm(userDataDir, { recursive: true, force: true });
}
