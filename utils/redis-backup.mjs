#!/usr/bin/env node
// Back up and restore the Upstash Redis keys behind the site's engagement data
// (upvotes, views, reactions, visitors, newsletter counters, web vitals).
//
// Upstash exposes commands over its REST API, so SCAN + typed reads are enough
// to export everything without a TCP endpoint or redis-cli.
//
//   node utils/redis-backup.mjs backup
//   node utils/redis-backup.mjs backup --match "views:*" --out backups
//   node utils/redis-backup.mjs restore backups/redis-2026-12-16T05-00-00-000Z.json
//   node utils/redis-backup.mjs restore <file> --dry-run
//
// Restore overwrites string keys and merges hash, set, list, and sorted-set
// members, so replaying a backup is additive for collections. Pass --replace to
// delete a key before rewriting it.
//
// Backups contain real counts but no personal data; they are written to
// `backups/`, which is gitignored.

import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const REST_URL = process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

const SCAN_COUNT = 500;

function requireCredentials() {
  if (!REST_URL || !REST_TOKEN) {
    console.error(
      "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set (put them in .env).",
    );
    process.exit(1);
  }
}

async function command(args) {
  const response = await fetch(REST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });

  if (!response.ok) {
    throw new Error(`${args[0]} failed with HTTP ${response.status}`);
  }

  const payload = await response.json();
  if (payload.error) {
    throw new Error(`${args[0]} failed: ${payload.error}`);
  }
  return payload.result;
}

async function scanKeys(match) {
  const keys = [];
  let cursor = "0";
  do {
    const [next, batch] = await command([
      "SCAN",
      cursor,
      "MATCH",
      match,
      "COUNT",
      String(SCAN_COUNT),
    ]);
    keys.push(...batch);
    cursor = next;
  } while (cursor !== "0");
  return keys.sort();
}

async function readKey(key) {
  const type = await command(["TYPE", key]);
  switch (type) {
    case "string":
      return { type, value: await command(["GET", key]) };
    case "hash":
      return { type, value: await command(["HGETALL", key]) };
    case "set":
      return { type, value: await command(["SMEMBERS", key]) };
    case "list":
      return { type, value: await command(["LRANGE", key, "0", "-1"]) };
    case "zset":
      return {
        type,
        value: await command(["ZRANGE", key, "0", "-1", "WITHSCORES"]),
      };
    default:
      // Streams and other exotic types are not used by this site; note them so
      // the export is honest about what it skipped.
      return { type, skipped: true };
  }
}

function summarise(keys) {
  const counts = new Map();
  for (const key of keys) {
    const prefix = key.includes(":")
      ? key.slice(0, key.indexOf(":") + 1)
      : "(no prefix)";
    counts.set(prefix, (counts.get(prefix) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

async function backup(flags) {
  requireCredentials();
  const match = flags.match || "*";
  const outDir = flags.out || "backups";

  const keys = await scanKeys(match);
  if (!keys.length) {
    console.log(`No keys matched "${match}".`);
    return;
  }

  const data = {};
  for (const key of keys) {
    data[key] = await readKey(key);
    if (data[key].skipped) {
      console.warn(`Skipped ${key} (type ${data[key].type} is not exported)`);
    }
  }

  const createdAt = new Date().toISOString();
  const file = path.join(
    outDir,
    `redis-${createdAt.replace(/[:.]/g, "-")}.json`,
  );
  await mkdir(outDir, { recursive: true });
  await writeFile(
    file,
    `${JSON.stringify({ createdAt, match, keyCount: keys.length, keys: data }, null, 2)}\n`,
  );

  console.log(`Backed up ${keys.length} keys to ${file}`);
  for (const [prefix, count] of summarise(keys)) {
    console.log(`  ${prefix} ${count}`);
  }
}

async function restore(file, flags) {
  requireCredentials();
  const parsed = JSON.parse(await readFile(file, "utf8"));
  const entries = Object.entries(parsed.keys || {});
  if (!entries.length) {
    console.log("Backup contains no keys.");
    return;
  }

  let written = 0;
  for (const [key, record] of entries) {
    if (record.skipped) continue;
    const commands = [];
    if (flags.replace) commands.push(["DEL", key]);

    switch (record.type) {
      case "string":
        commands.push(["SET", key, String(record.value)]);
        break;
      case "hash": {
        // Raw REST HGETALL returns a flat [field, value, ...] array; a hand-edited
        // backup may hold an object instead.
        const flat = Array.isArray(record.value)
          ? record.value
          : Object.entries(record.value).flat();
        if (flat.length) commands.push(["HSET", key, ...flat]);
        break;
      }
      case "set":
        if (record.value.length) commands.push(["SADD", key, ...record.value]);
        break;
      case "list":
        if (record.value.length) commands.push(["RPUSH", key, ...record.value]);
        break;
      case "zset": {
        const flat = [];
        for (let index = 0; index < record.value.length; index += 2) {
          flat.push(record.value[index + 1], record.value[index]);
        }
        if (flat.length) commands.push(["ZADD", key, ...flat]);
        break;
      }
      default:
        continue;
    }

    for (const args of commands) {
      if (flags["dry-run"]) {
        console.log(`would run: ${JSON.stringify(args)}`);
      } else {
        await command(args);
      }
    }
    written += 1;
  }

  console.log(
    `${flags["dry-run"] ? "Would restore" : "Restored"} ${written} keys from ${file}`,
  );
}

function parseFlags(argv) {
  const flags = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith("--")) continue;
    const name = arg.slice(2);
    const next = argv[index + 1];
    if (next && !next.startsWith("--")) {
      flags[name] = next;
      index += 1;
    } else {
      flags[name] = true;
    }
  }
  return flags;
}

async function main() {
  const [mode, ...rest] = process.argv.slice(2);
  const flags = parseFlags(rest);

  if (mode === "backup") {
    await backup(flags);
    return;
  }
  if (mode === "restore") {
    const file = rest.find((arg) => !arg.startsWith("--"));
    if (!file) {
      console.error(
        "restore needs a backup file: node utils/redis-backup.mjs restore <file>",
      );
      process.exit(1);
    }
    await restore(file, flags);
    return;
  }

  console.error(
    [
      "Usage:",
      "  node utils/redis-backup.mjs backup [--match <pattern>] [--out <dir>]",
      "  node utils/redis-backup.mjs restore <file> [--dry-run] [--replace]",
    ].join("\n"),
  );
  process.exit(1);
}

await main();
