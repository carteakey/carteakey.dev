import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import sharp from "sharp";

import {
  buildPromoTweet,
  createProgress,
  findUnresolved,
  isDefinitelyNotPosted,
  publishThread,
  toOpaqueImage,
} from "../utils/syndicate-to-x.mjs";

const rejected = (code) =>
  Object.assign(new Error(`HTTP ${code}`), { type: "response", code });
const timeout = () => Object.assign(new Error("timeout"), { type: "request" });

// Sends succeed with ids t0, t1... except where `failures` holds an error.
function fakeX(failures = {}) {
  const sent = [];
  const saved = [];
  return {
    sent,
    saved,
    save: async (p) => saved.push(p.tweets.map((t) => t.status)),
    send: async (text, i, replyTo) => {
      if (failures[i]) throw failures[i];
      sent.push({ text, replyTo });
      return `t${i}`;
    },
  };
}

describe("publishThread", () => {
  it("chains replies and saves before and after each tweet", async () => {
    const x = fakeX();
    await publishThread(createProgress(["a", "b"]), x);
    assert.deepEqual(x.sent, [
      { text: "a", replyTo: null },
      { text: "b", replyTo: "t0" },
    ]);
    assert.deepEqual(x.saved, [
      ["sending", "pending"],
      ["posted", "pending"],
      ["posted", "sending"],
      ["posted", "posted"],
    ]);
  });

  it("resumes after a rejected tweet without repeating earlier ones", async () => {
    const progress = createProgress(["a", "b", "c"]);
    await assert.rejects(publishThread(progress, fakeX({ 1: rejected(429) })));
    assert.equal(findUnresolved(progress), -1);

    const retry = fakeX();
    await publishThread(JSON.parse(JSON.stringify(progress)), retry);
    assert.deepEqual(retry.sent, [
      { text: "b", replyTo: "t0" },
      { text: "c", replyTo: "t1" },
    ]);
  });

  it("never resends a tweet with an unknown outcome", async () => {
    const progress = createProgress(["a", "b"]);
    await assert.rejects(publishThread(progress, fakeX({ 0: timeout() })));
    assert.equal(findUnresolved(progress), 0);

    const retry = fakeX();
    await assert.rejects(publishThread(progress, retry), /may already be on X/);
    assert.deepEqual(retry.sent, []);
  });

  it("treats a reply without an ID as unknown", async () => {
    const progress = createProgress(["a"]);
    const x = { ...fakeX(), send: async () => undefined };
    await assert.rejects(publishThread(progress, x));
    assert.equal(findUnresolved(progress), 0);
  });
});

describe("isDefinitelyNotPosted", () => {
  it("trusts only 4xx answers other than 408", () => {
    for (const code of [400, 403, 429])
      assert.equal(isDefinitelyNotPosted(rejected(code)), true);
    for (const err of [rejected(408), rejected(503), timeout(), new Error("x")])
      assert.equal(isDefinitelyNotPosted(err), false);
  });
});

describe("X drafts", () => {
  it("makes hashtags X keeps whole", () => {
    const [tweet] = buildPromoTweet(
      { title: "T", tags: ["Self-Host", "AI"] },
      "https://carteakey.dev/",
    );
    assert.match(tweet, /#SelfHost #AI$/);
  });

  it("replaces a transparent sketch with the opaque social card", async () => {
    const sketch = path.resolve(
      "src/static/img/blog-sketches/unique/optimizing-inkling-2-mini-on-an-rtx-4070-stamp-trim.png",
    );
    const card = await toOpaqueImage(sketch);
    assert.notEqual(card, sketch);
    const { width, height, hasAlpha } = await sharp(card).metadata();
    assert.deepEqual(
      { width, height, hasAlpha },
      { width: 1200, height: 630, hasAlpha: false },
    );
  });
});
