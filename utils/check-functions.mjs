#!/usr/bin/env node
// Guards the Netlify function bundles before they reach a deploy.
//
// Production runs whatever `@netlify/zip-it-and-ship-it` produces, so this
// script bundles `netlify/functions` the same way, then for every function:
//
//   1. loads the bundled handler in a child process (catches load-time crashes
//      such as ERR_REQUIRE_ESM, which Netlify answers with a bare 502), and
//   2. verifies every relative `require()` inside the bundle resolves to a file
//      the function zip actually contains, with an extension a CommonJS package
//      can load.
//
// Rule 2 exists because of a real outage: `config/slugs.mjs` lived outside the
// functions directory, so the bundler shipped it as its own module while
// emitting a CommonJS `require()` for it. The `.mjs` extension then made Node
// hand back an empty module, `resolveCanonicalSlug` was undefined, and the view
// counter returned 502 for every request while the build stayed green (#195).

import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { zipFunctions } from "@netlify/zip-it-and-ship-it";

const run = promisify(execFile);

const FUNCTIONS_DIR = "netlify/functions";
// Extensions a package.json with "type": "commonjs" (what the function zip
// gets) can require. `.mjs` is deliberately absent.
const REQUIREABLE = new Set([".js", ".cjs", ".json", ".node"]);
const RELATIVE_REQUIRE = /require\(\s*(["'])(\.[^"']*)\1\s*\)/g;

const args = process.argv.slice(2);
const keep = args.includes("--keep");
const only = args.includes("--name") ? args[args.indexOf("--name") + 1] : null;

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function walk(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await walk(target)));
    } else {
      found.push(target);
    }
  }
  return found;
}

async function firstExisting(candidates) {
  for (const candidate of candidates) {
    if (await exists(candidate)) return candidate;
  }
  return null;
}

async function loadHandler(entryPath) {
  const script = `
    const target = process.argv[1];
    const mod = require(target);
    const handler =
      typeof mod.handler === "function"
        ? mod.handler
        : mod.default && typeof mod.default.handler === "function"
          ? mod.default.handler
          : null;
    if (!handler) {
      console.error("no handler export (got: " + Object.keys(mod).join(", ") + ")");
      process.exit(2);
    }
  `;
  try {
    await run(process.execPath, ["-e", script, entryPath], {
      cwd: path.dirname(entryPath),
      timeout: 30_000,
    });
    return null;
  } catch (error) {
    const detail = String(error.stderr || error.message)
      .trim()
      .split("\n")[0];
    return detail || "handler failed to load";
  }
}

async function checkFunction(name, zipPath, outDir) {
  const extractDir = path.join(outDir, name);
  await run("unzip", ["-o", "-q", zipPath, "-d", extractDir]);

  // Netlify runs the wrapper at the zip root, which requires the real entry.
  const entry = await firstExisting([
    path.join(extractDir, `${name}.js`),
    path.join(extractDir, FUNCTIONS_DIR, `${name}.js`),
    path.join(extractDir, FUNCTIONS_DIR, `${name}.mjs`),
  ]);

  if (!entry) {
    return [`no bundle entry for ${name}`];
  }

  const problems = [];

  // Rule 1: the bundled handler must load.
  const loadError = await loadHandler(entry);
  if (loadError) {
    problems.push(`handler does not load: ${loadError}`);
  }

  // Rule 2: every relative require in every bundled module must resolve inside
  // the zip, to a file the CommonJS wrapper can actually load. Scanning all
  // modules matters: the entry is a thin wrapper, so the real requires live in
  // the files it pulls in.
  const seen = new Set();
  for (const file of await walk(extractDir)) {
    if (file.includes(`${path.sep}node_modules${path.sep}`)) continue;
    if (![".js", ".cjs", ".mjs"].includes(path.extname(file))) continue;

    const source = await readFile(file, "utf8");
    const where = path.relative(extractDir, file);
    for (const match of source.matchAll(RELATIVE_REQUIRE)) {
      const specifier = match[2];
      const resolved = path.resolve(path.dirname(file), specifier);
      const key = `${resolved}`;
      if (seen.has(key)) continue;
      seen.add(key);

      if (!(await exists(resolved))) {
        problems.push(
          `${where}: require("${specifier}") is missing from the bundle`,
        );
        continue;
      }
      const ext = path.extname(resolved);
      if (!REQUIREABLE.has(ext)) {
        problems.push(
          `${where}: require("${specifier}") resolves to ${ext || "an extensionless file"}, ` +
            `which a CommonJS package cannot require. Rename the shared module to .js, ` +
            `or move it into ${FUNCTIONS_DIR}/.`,
        );
      }
    }
  }

  return problems;
}

async function main() {
  const outDir = await mkdtemp(path.join(tmpdir(), "check-functions-"));
  const workDir = path.join(outDir, "zips");
  try {
    const bundled = await zipFunctions(FUNCTIONS_DIR, workDir, {
      basePath: process.cwd(),
      config: { "*": {} },
    });

    // Files prefixed with `_` are shared modules, not deployable functions.
    const targets = bundled
      .filter((entry) => !entry.name.startsWith("_"))
      .filter((entry) => (only ? entry.name === only : true))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (!targets.length) {
      throw new Error(
        only
          ? `no function named "${only}" in ${FUNCTIONS_DIR}`
          : `no functions found in ${FUNCTIONS_DIR}`,
      );
    }

    for (const entry of targets) {
      const problems = await checkFunction(entry.name, entry.path, workDir);
      if (problems.length) {
        console.error(`✖ ${entry.name}`);
        for (const problem of problems) {
          console.error(`    ${problem}`);
        }
        process.exitCode = 1;
      } else {
        console.log(`✔ ${entry.name}`);
      }
    }

    if (process.exitCode) {
      console.error(
        "\nFunction bundle check failed. Netlify would deploy this and return 502 at runtime.",
      );
    } else {
      console.log(`\nAll ${targets.length} function bundles load correctly.`);
    }

    if (keep) {
      console.log(`\nBundles kept in ${outDir}`);
    }
  } finally {
    if (!keep) {
      await rm(outDir, { recursive: true, force: true });
    }
  }
}

await main();
