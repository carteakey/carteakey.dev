import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  classifyLocalPath,
  extractLinkUrls,
  pageUrlPath,
  parseRedirects,
  resolveLocalPath,
} from "../utils/verify-ui.mjs";

const redirects = parseRedirects(`
# comment line

/shortcuts/ /#shortcuts 302
/blog/optimizing%20gpt-oss-120b-local%20inference/ /blog/optimizing-gpt-oss-120b-local-inference/ 301!
/blog/optimizing-gpt-oss-120b-local-inference/ /blog/local-inference/optimizing-gpt-oss-120b-local-inference/ 301!
/skills/:splat /ai/skills/:splat 301!
/blogroll/* /bookmarks/#blogroll 301!
`);

const sitePaths = new Set([
  "/index.html",
  "/notes/prose-de-stuffing-round-two/index.html",
  "/blog/local-inference/optimizing-gpt-oss-120b-local-inference/index.html",
  "/ai/skills/radar/index.html",
  "/bookmarks/index.html",
  "/css/tailwind.css",
  "/snippets/headless-mode-cachyos.html",
]);

describe("classifyLocalPath", () => {
  it("resolves root-relative, same-origin, and protocol-relative URLs", () => {
    assert.equal(classifyLocalPath("/notes/foo/", "/"), "/notes/foo/");
    assert.equal(
      classifyLocalPath("https://carteakey.dev/notes/foo/?x=1#y", "/"),
      "/notes/foo/",
    );
    assert.equal(
      classifyLocalPath("//carteakey.dev/notes/foo/", "/"),
      "/notes/foo/",
    );
  });

  it("resolves relative URLs against the referring page", () => {
    assert.equal(
      classifyLocalPath("sibling/", "/blog/post/"),
      "/blog/post/sibling/",
    );
    assert.equal(
      classifyLocalPath("../notes/foo/", "/blog/post/"),
      "/blog/notes/foo/",
    );
  });

  it("decodes percent-encoded paths", () => {
    assert.equal(
      classifyLocalPath(
        "https://carteakey.dev/optimizing%20gpt-oss-120b-local%20inference/",
        "/",
      ),
      "/optimizing gpt-oss-120b-local inference/",
    );
  });

  it("skips external, fragment-only, and non-HTTP URLs", () => {
    assert.equal(classifyLocalPath("https://example.com/foo/", "/"), null);
    assert.equal(classifyLocalPath("#section", "/blog/post/"), null);
    assert.equal(classifyLocalPath("mailto:a@b.dev", "/"), null);
    assert.equal(classifyLocalPath("data:image/png;base64,xx", "/"), null);
    assert.equal(classifyLocalPath("", "/"), null);
  });
});

describe("pageUrlPath", () => {
  it("maps built files to page URL paths", () => {
    assert.equal(pageUrlPath("index.html"), "/");
    assert.equal(pageUrlPath("blog/foo/index.html"), "/blog/foo/");
    assert.equal(pageUrlPath("blog/foo.html"), "/blog/foo.html");
  });
});

describe("extractLinkUrls", () => {
  it("collects href, src, and srcset URLs while ignoring script strings", () => {
    const html = `
      <a href="/notes/foo/">x</a>
      <img src="/img/a.png" srcset="/img/a-256.png 256w, /img/a-512.png 512w">
      <script>const fake = "<a href='/nope/'>"</script>
      <a :href="'/bound/'">y</a>
    `;
    assert.deepEqual(extractLinkUrls(html), [
      "/notes/foo/",
      "/img/a.png",
      "/img/a-256.png",
      "/img/a-512.png",
    ]);
  });

  it("extracts script src while ignoring inline script bodies", () => {
    const html = `
      <script src="/static/js/app.js"></script>
      <script>const fake = "<a href='/nope/'>"</script>
    `;
    assert.deepEqual(extractLinkUrls(html), ["/static/js/app.js"]);
  });
});

describe("parseRedirects", () => {
  it("skips comments and decodes from-paths", () => {
    assert.equal(redirects.length, 5);
    assert.equal(
      redirects[1].from,
      "/blog/optimizing gpt-oss-120b-local inference/",
    );
    assert.equal(
      redirects[2].to,
      "/blog/local-inference/optimizing-gpt-oss-120b-local-inference/",
    );
  });
});

describe("resolveLocalPath", () => {
  it("accepts a valid built file", () => {
    const result = resolveLocalPath("/notes/prose-de-stuffing-round-two/", {
      sitePaths,
      redirects,
    });
    assert.equal(result.ok, true);
    assert.equal(result.via, "file");
  });

  it("accepts a redirect hit and follows the chain to a file", () => {
    const result = resolveLocalPath(
      "/blog/optimizing gpt-oss-120b-local inference/",
      { sitePaths, redirects },
    );
    assert.equal(result.ok, true);
    assert.equal(result.via, "redirect");
  });

  it("accepts splat redirects with substitution", () => {
    const result = resolveLocalPath("/skills/radar/", {
      sitePaths,
      redirects,
    });
    assert.equal(result.ok, true);
    assert.equal(result.via, "redirect");
  });

  it("accepts an extensionless path via pretty-URL .html resolution", () => {
    const result = resolveLocalPath("/snippets/headless-mode-cachyos", {
      sitePaths,
      redirects,
    });
    assert.equal(result.ok, true);
    assert.equal(result.via, "file");
  });

  it("accepts redirects to a fragment target", () => {
    const result = resolveLocalPath("/shortcuts/", { sitePaths, redirects });
    assert.equal(result.ok, true);
  });

  it("rejects a missing target with no file and no redirect", () => {
    const result = resolveLocalPath(
      "/notes/2026-11-09-prose-de-stuffing-round-two/",
      { sitePaths, redirects },
    );
    assert.equal(result.ok, false);
  });
});
