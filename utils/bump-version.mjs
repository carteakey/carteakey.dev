#!/usr/bin/env node
// Bump the site version across package.json + versions.json (they must stay in
// sync; `npm run check:version` fails on drift) and optionally scaffold the
// changelog entry in docs/CHANGELOG.md.
//
// Usage:
//   node utils/bump-version.mjs [patch|minor|major] [--entry "changelog bullet"] [--date YYYY-MM-DD]
//
// Without --entry the changelog is untouched and the heading to paste is printed.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const PKG_PATH = path.join(REPO_ROOT, "package.json");
const VERSIONS_PATH = path.join(REPO_ROOT, "versions.json");
const CHANGELOG_PATH = path.join(REPO_ROOT, "docs", "CHANGELOG.md");

const args = process.argv.slice(2);
const bumpType = ["patch", "minor", "major"].includes(args[0])
  ? args[0]
  : "patch";
const entryIndex = args.indexOf("--entry");
const entry = entryIndex !== -1 ? args[entryIndex + 1] : null;
const dateIndex = args.indexOf("--date");
const today = new Date();
const date =
  dateIndex !== -1
    ? args[dateIndex + 1]
    : `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

function bump(version, type) {
  const [major, minor, patch] = version.split(".").map(Number);
  if ([major, minor, patch].some((n) => Number.isNaN(n))) {
    throw new Error(`Unparseable version: ${version}`);
  }
  if (type === "major") return `${major + 1}.0.0`;
  if (type === "minor") return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

const pkg = JSON.parse(fs.readFileSync(PKG_PATH, "utf-8"));
const versions = JSON.parse(fs.readFileSync(VERSIONS_PATH, "utf-8"));

if (pkg.version !== versions.version) {
  console.error(
    `Version drift: package.json is ${pkg.version} but versions.json is ${versions.version}. Fix by hand first.`,
  );
  process.exit(1);
}

const prev = pkg.version;
const next = bump(prev, bumpType);
pkg.version = next;
versions.version = next;
versions.releasedAt = date;

fs.writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2) + "\n");
fs.writeFileSync(VERSIONS_PATH, JSON.stringify(versions, null, 2) + "\n");
console.log(
  `Bumped ${prev} -> ${next} (${bumpType}) in package.json + versions.json, releasedAt ${date}`,
);

if (entry) {
  const changelog = fs.readFileSync(CHANGELOG_PATH, "utf-8");
  const heading = `## [${next}] - ${date}\n### Added\n- ${entry}\n\n`;
  const firstRelease = changelog.indexOf("\n## [");
  if (firstRelease === -1) {
    console.error(
      "Could not find the first release heading in docs/CHANGELOG.md; add the entry by hand:",
    );
    console.error(heading);
    process.exit(1);
  }
  const updated =
    changelog.slice(0, firstRelease + 1) +
    heading +
    changelog.slice(firstRelease + 1);
  fs.writeFileSync(CHANGELOG_PATH, updated);
  console.log(`Inserted changelog entry under ## [${next}] - ${date}`);
} else {
  console.log(
    `Paste this into docs/CHANGELOG.md above the previous release:\n\n## [${next}] - ${date}\n### Added\n- <entry>\n`,
  );
}
