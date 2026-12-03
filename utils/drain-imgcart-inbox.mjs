#!/usr/bin/env node
/**
 * Drain, inspect, promote, and ack files staged in imgcart's private `_inbox/`.
 *
 * Env vars (loaded from .env if present):
 *   IMGCART_URL   - Base URL (default: https://img.carteakey.dev)
 *   IMGCART_TOKEN - Bearer token matching imgcart AUTH_SECRET
 *
 * Usage:
 *   node utils/drain-imgcart-inbox.mjs list
 *   node utils/drain-imgcart-inbox.mjs pull [--dir inbox] [--convert-heic]
 *   node utils/drain-imgcart-inbox.mjs ack [--all | <id...>]
 *   node utils/drain-imgcart-inbox.mjs promote <id> [--slug <slug>] [--visibility public|private]
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const DEFAULT_BASE_URL = "https://img.carteakey.dev";
const DRAIN_STATE_FILE = ".imgcart-drained.json";

async function loadDotEnv(filePath = path.resolve(process.cwd(), ".env")) {
  let content;
  try {
    content = await fs.readFile(filePath, "utf8");
  } catch {
    return;
  }
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const eq = line.indexOf("=");
    if (eq <= 0) {
      continue;
    }
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function getConfig() {
  const baseUrl = (process.env.IMGCART_URL || DEFAULT_BASE_URL).replace(
    /\/+$/,
    "",
  );
  const token =
    process.env.IMGCART_TOKEN || process.env.IMGCART_AUTH_SECRET || "";
  const cfAccessClientId = process.env.CF_ACCESS_CLIENT_ID || "";
  const cfAccessClientSecret = process.env.CF_ACCESS_CLIENT_SECRET || "";
  if (!token) {
    console.error(
      "Missing IMGCART_TOKEN (set IMGCART_TOKEN in .env or environment).",
    );
    process.exit(1);
  }
  return { baseUrl, token, cfAccessClientId, cfAccessClientSecret };
}

function authHeaders(config, extra = {}) {
  const headers = {
    authorization: `Bearer ${config.token}`,
    accept: "application/json",
    ...extra,
  };
  if (config.cfAccessClientId && config.cfAccessClientSecret) {
    headers["CF-Access-Client-Id"] = config.cfAccessClientId;
    headers["CF-Access-Client-Secret"] = config.cfAccessClientSecret;
  }
  return headers;
}

async function fetchJson(url, options) {
  const response = await fetch(url, { redirect: "manual", ...options });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location") || "";
    if (location.includes("cloudflareaccess.com")) {
      throw new Error(
        `Cloudflare Access intercepted ${url} (redirect to ${location.split("?")[0]}). Disable/bypass Access on img.carteakey.dev/api/* or set CF_ACCESS_CLIENT_ID + CF_ACCESS_CLIENT_SECRET.`,
      );
    }
    throw new Error(
      `Unexpected redirect HTTP ${response.status} from ${url} -> ${location}`,
    );
  }
  const contentType = response.headers.get("content-type") || "";
  const text = await response.text();
  if (!contentType.includes("application/json")) {
    const hint = text.includes("Cloudflare Access")
      ? " (blocked by Cloudflare Access login page; bypass Access on /api/* or pass CF_ACCESS_CLIENT_ID/SECRET)"
      : "";
    throw new Error(
      `Expected JSON from ${url} (HTTP ${response.status}, got ${contentType || "unknown"})${hint}`,
    );
  }
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid JSON from ${url} (HTTP ${response.status})`);
  }
  if (!response.ok) {
    const detail = data.message || data.error || response.statusText;
    throw new Error(`HTTP ${response.status} from ${url}: ${detail}`);
  }
  return data;
}

function sanitizeLocalFilename(id, originalName) {
  const ext =
    path.extname(id).toLowerCase() ||
    path.extname(originalName || "").toLowerCase();
  const base = path
    .basename(originalName || id, path.extname(originalName || id))
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  const shortId = path.basename(id, path.extname(id)).slice(-8);
  return `${base || "inbox"}-${shortId}${ext}`;
}

async function readDrainState(targetDir) {
  const statePath = path.join(targetDir, DRAIN_STATE_FILE);
  try {
    const raw = await fs.readFile(statePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.items) ? parsed : { items: [] };
  } catch {
    return { items: [] };
  }
}

async function writeDrainState(targetDir, state) {
  const statePath = path.join(targetDir, DRAIN_STATE_FILE);
  await fs.writeFile(statePath, JSON.stringify(state, null, 2) + "\n", "utf8");
}

function tryConvertHeicToJpeg(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext !== ".heic" && ext !== ".heif") {
    return filePath;
  }
  const jpegPath = filePath.replace(/\.(heic|heif)$/i, ".jpg");
  try {
    if (process.platform === "darwin") {
      execFileSync(
        "sips",
        [
          "-s",
          "format",
          "jpeg",
          "-s",
          "formatOptions",
          "92",
          filePath,
          "--out",
          jpegPath,
        ],
        {
          stdio: "ignore",
        },
      );
      return jpegPath;
    }
    execFileSync("magick", [filePath, "-quality", "92", jpegPath], {
      stdio: "ignore",
    });
    return jpegPath;
  } catch {
    return filePath;
  }
}

async function cmdList(config) {
  const data = await fetchJson(`${config.baseUrl}/api/inbox`, {
    headers: authHeaders(config),
  });
  if (!data.items || data.items.length === 0) {
    console.log("Inbox is empty.");
    return;
  }
  console.log(`Pending imgcart inbox items: ${data.count}`);
  for (const item of data.items) {
    const parts = [
      item.id,
      `hint=${item.hint || "auto"}`,
      item.originalName ? `name="${item.originalName}"` : "",
      item.note ? `note="${item.note}"` : "",
      item.device ? `device=${item.device}` : "",
      item.alt ? `alt="${item.alt}"` : "",
    ].filter(Boolean);
    console.log(`- ${parts.join(" | ")}`);
  }
}

async function cmdPull(config, args) {
  const dirIndex = args.indexOf("--dir");
  const targetDir = path.resolve(
    process.cwd(),
    dirIndex >= 0 && args[dirIndex + 1] ? args[dirIndex + 1] : "inbox",
  );
  const convertHeic = args.includes("--convert-heic");

  await fs.mkdir(targetDir, { recursive: true });
  const data = await fetchJson(`${config.baseUrl}/api/inbox`, {
    headers: authHeaders(config),
  });
  if (!data.items || data.items.length === 0) {
    console.log("Inbox is empty; nothing to pull.");
    return;
  }

  const state = await readDrainState(targetDir);
  const existingById = new Map(state.items.map((entry) => [entry.id, entry]));
  let pulled = 0;

  for (const item of data.items) {
    const fileUrl = `${config.baseUrl}/api/inbox/file?id=${encodeURIComponent(item.id)}`;
    const response = await fetch(fileUrl, {
      redirect: "manual",
      headers: authHeaders(config, { accept: "*/*" }),
    });
    if (!response.ok) {
      console.error(`Failed to download ${item.id}: HTTP ${response.status}`);
      continue;
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    const localName = sanitizeLocalFilename(item.id, item.originalName);
    let destPath = path.join(targetDir, localName);
    await fs.writeFile(destPath, buffer);

    if (convertHeic) {
      const converted = tryConvertHeicToJpeg(destPath);
      if (converted !== destPath) {
        await fs.unlink(destPath).catch(() => void 0);
        destPath = converted;
      }
    }

    existingById.set(item.id, {
      id: item.id,
      file: path.basename(destPath),
      originalName: item.originalName || "",
      hint: item.hint || "auto",
      note: item.note || "",
      device: item.device || "",
      alt: item.alt || "",
      tags: Array.isArray(item.tags) ? item.tags : [],
      suggestedSlug: item.suggestedSlug || "",
      saved: item.saved || "",
      pulledAt: new Date().toISOString(),
    });
    pulled += 1;
    console.log(
      `Pulled ${item.id} -> ${path.relative(process.cwd(), destPath)} (hint=${item.hint || "auto"})`,
    );
  }

  await writeDrainState(targetDir, {
    items: Array.from(existingById.values()),
  });
  console.log(
    `Pulled ${pulled} file(s). Remote inbox items remain until you run: node utils/drain-imgcart-inbox.mjs ack --all`,
  );
}

async function cmdAck(config, args) {
  const dirIndex = args.indexOf("--dir");
  const targetDir = path.resolve(
    process.cwd(),
    dirIndex >= 0 && args[dirIndex + 1] ? args[dirIndex + 1] : "inbox",
  );
  const ackAll = args.includes("--all");
  const state = await readDrainState(targetDir);

  const explicitIds = args.filter(
    (arg, index) =>
      !arg.startsWith("--") && (dirIndex < 0 || index !== dirIndex + 1),
  );
  const ids = ackAll ? state.items.map((item) => item.id) : explicitIds;
  if (ids.length === 0) {
    console.log("No inbox IDs to ack.");
    return;
  }

  const result = await fetchJson(`${config.baseUrl}/api/inbox/delete`, {
    method: "POST",
    headers: authHeaders(config, { "content-type": "application/json" }),
    body: JSON.stringify({ ids }),
  });
  const ackedSet = new Set(ids);
  await writeDrainState(targetDir, {
    items: state.items.filter((item) => !ackedSet.has(item.id)),
  });
  console.log(
    `Acked and deleted ${result.count} item(s) from remote imgcart inbox.`,
  );
}

async function cmdPromote(config, args) {
  const id = args.find((arg) => !arg.startsWith("--"));
  if (!id) {
    console.error(
      "Usage: node utils/drain-imgcart-inbox.mjs promote <id> [--slug <slug>] [--visibility public|private]",
    );
    process.exit(1);
  }
  const slugIdx = args.indexOf("--slug");
  const visIdx = args.indexOf("--visibility");
  const slug =
    slugIdx >= 0 && args[slugIdx + 1] ? args[slugIdx + 1] : undefined;
  const visibility =
    visIdx >= 0 && args[visIdx + 1] ? args[visIdx + 1] : "public";

  const payload = await fetchJson(`${config.baseUrl}/api/inbox/promote`, {
    method: "POST",
    headers: authHeaders(config, { "content-type": "application/json" }),
    body: JSON.stringify({ id, slug, visibility }),
  });
  console.log(`Promoted ${id} -> ${payload.url} (${payload.visibility})`);
}

async function main() {
  await loadDotEnv();
  const [command = "list", ...args] = process.argv.slice(2);
  const config = getConfig();

  if (command === "list") {
    await cmdList(config);
  } else if (command === "pull") {
    await cmdPull(config, args);
  } else if (command === "ack") {
    await cmdAck(config, args);
  } else if (command === "promote") {
    await cmdPromote(config, args);
  } else {
    console.error(`Unknown command: ${command}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
