import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  classSelectors,
  findUndefinedClasses,
  templateClasses,
} from "../utils/undefined-classes.mjs";

describe("undefined class check", () => {
  it("reads literal tokens and skips ones built from expressions", () => {
    const html =
      '{# class="gone" #}<p class="a {% if x %}b{% endif %} c-{{ kind }} {{ d }}" :class="{ e: y }">';
    assert.deepEqual([...templateClasses(html)], ["a", "b"]);
  });

  it("unescapes compiled selectors", () => {
    assert.deepEqual(
      classSelectors(".sm\\:pt-0\\.5{} .\\32 xl\\:w-\\[82rem\\]{}"),
      ["sm:pt-0.5", "2xl:w-[82rem]"],
    );
  });

  it("flags a class with no CSS and accepts utilities and shared classes", async () => {
    const templates = new Map([
      ["x.njk", '<div class="mt-4 surface no-such-class group"></div>'],
    ]);
    assert.deepEqual(await findUndefinedClasses(templates, []), [
      { file: "x.njk", name: "no-such-class" },
    ]);
  });
});
