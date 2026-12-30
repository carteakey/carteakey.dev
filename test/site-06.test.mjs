import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { DateTime } from "luxon";

import { findDuplicateImageIssues } from "../utils/check-content.mjs";

describe("findDuplicateImageIssues", () => {
  it("rejects even the former shared thumbnails and names both posts", () => {
    const image = "/img/blog-sketches/unique/alvidaa-stamp-trim.png";
    const problems = findDuplicateImageIssues([
      { rel: "src/posts/alvidaa/2026-11-02-vidaa-telemetry.md", image },
      {
        rel: "src/posts/alvidaa/2026-11-05-alvidaa-firmware-telemetry.md",
        image,
      },
    ]);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /2026-11-02-vidaa-telemetry/);
    assert.match(problems[0], /2026-11-05-alvidaa-firmware-telemetry/);
  });

  it("ignores unique and missing images", () => {
    assert.deepEqual(
      findDuplicateImageIssues([
        { rel: "src/posts/a.md", image: "/img/a.png" },
        { rel: "src/posts/b.md", image: "/img/b.png" },
        { rel: "src/posts/c.md", image: "" },
      ]),
      [],
    );
  });
});

describe("archived /now/ snapshots", () => {
  const archiveLayout = readFileSync(
    "src/_includes/layouts/now-archive.njk",
    "utf8",
  );
  const pageHeader = readFileSync(
    "src/_includes/components/page-header.njk",
    "utf8",
  );
  const archiveFiles = readdirSync("src/now/archive")
    .filter((name) => name.endsWith(".md"))
    .sort();

  it("renders its heading through the shared page-header component", () => {
    assert.match(archiveLayout, /components\/page-header\.njk/);
    assert.match(pageHeader, /<h1\b/);
  });

  it("points every snapshot (and the template) at the archive layout", () => {
    assert.ok(archiveFiles.length >= 8);
    for (const name of archiveFiles) {
      const content = readFileSync(path.join("src/now/archive", name), "utf8");
      assert.match(
        content,
        /^---[\s\S]*?layout: layouts\/now-archive\.njk/m,
        name,
      );
    }
  });

  it("built snapshots contain an <h1> when a build is present", () => {
    const builtDir = "_site/now/archive";
    if (!existsSync(builtDir)) return; // `pnpm test` runs before the build in CI.
    for (const name of archiveFiles) {
      if (name.startsWith("_")) continue;
      const stem = name.replace(/\.md$/, "");
      const htmlPath = path.join(builtDir, stem, "index.html");
      assert.ok(existsSync(htmlPath), `missing built snapshot ${htmlPath}`);
      const html = readFileSync(htmlPath, "utf8");
      const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
      assert.ok(h1, htmlPath);
      const headingText = h1[1].replace(/<[^>]+>/g, "").trim();
      // The heading date must match the snapshot filename (UTC calendar day),
      // not the previous local day.
      const expected = DateTime.fromISO(stem, { zone: "utc" }).toFormat(
        "MMM d, yyyy",
      );
      assert.ok(
        headingText.includes(expected),
        `${htmlPath}: h1 "${headingText}" should include "${expected}"`,
      );
    }
  });
});
