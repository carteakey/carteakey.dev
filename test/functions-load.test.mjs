import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Cheap guard on the Netlify function sources: every handler module must import
// cleanly and expose a callable handler. This catches syntax errors, broken
// relative imports, and mixed ESM/CommonJS before a deploy. The bundler-level
// check lives in utils/check-functions.mjs (`npm run check:functions`).
const functionsDir = fileURLToPath(
  new URL("../netlify/functions/", import.meta.url),
);

const modules = (await readdir(functionsDir))
  .filter((file) => /\.(js|mjs)$/.test(file))
  .filter((file) => !file.startsWith("_"))
  .sort();

describe("netlify function modules", () => {
  it("finds handler modules to check", () => {
    assert.ok(modules.length > 0, "no function modules found");
  });

  for (const file of modules) {
    it(`${file} imports cleanly and exports a handler`, async () => {
      const module = await import(
        pathToFileURL(path.join(functionsDir, file)).href
      );
      const handler =
        typeof module.handler === "function"
          ? module.handler
          : typeof module.default?.handler === "function"
            ? module.default.handler
            : null;

      assert.equal(
        typeof handler,
        "function",
        `${file} must export a handler function`,
      );
    });
  }
});
