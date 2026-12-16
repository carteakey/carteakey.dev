import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  LEGACY_SLUG_ALIASES,
  getAliasCandidates,
  resolveCanonicalSlug,
} from "../config/slugs.js";
import {
  createHandler as createUpvoteHandler,
  handler as upvoteHandler,
} from "../netlify/functions/upvote.js";
import {
  createHandler as createReactionsHandler,
  handler as reactionsHandler,
} from "../netlify/functions/reactions.js";
import upvotesData from "../src/_data/upvotes.js";

class FakeCounterRedis {
  constructor(seed = {}) {
    this.store = new Map(Object.entries(seed));
    this.deleted = [];
  }

  async get(key) {
    return this.store.has(key) ? this.store.get(key) : null;
  }

  async set(key, value) {
    this.store.set(key, value);
    return "OK";
  }

  async del(key) {
    this.deleted.push(key);
    this.store.delete(key);
    return 1;
  }

  async incr(key) {
    const value = Number(this.store.get(key) || 0) + 1;
    this.store.set(key, value);
    return value;
  }
}

class FakeHashRedis {
  constructor(seed = {}) {
    this.store = new Map(
      Object.entries(seed).map(([key, fields]) => [key, { ...fields }]),
    );
  }

  async hgetall(key) {
    // Upstash returns null for a hash key that does not exist yet; mirror that so
    // the handlers cannot regress into "Cannot read properties of null".
    return this.store.get(key) ?? null;
  }

  async hincrby(key, field, delta) {
    const fields = this.store.get(key) ?? {};
    fields[field] = Number(fields[field] || 0) + delta;
    this.store.set(key, fields);
    return fields[field];
  }
}

function throwingRedis() {
  const fail = async () => {
    throw new Error("redis must not be called");
  };
  return {
    get: fail,
    set: fail,
    del: fail,
    incr: fail,
    hgetall: fail,
    hincrby: fail,
  };
}

describe("resolveCanonicalSlug", () => {
  it("owns the six legacy alias mappings", () => {
    assert.equal(Object.keys(LEGACY_SLUG_ALIASES).length, 6);
    for (const [canonical, aliases] of Object.entries(LEGACY_SLUG_ALIASES)) {
      for (const alias of aliases) {
        assert.equal(resolveCanonicalSlug(alias), canonical);
      }
      assert.equal(resolveCanonicalSlug(canonical), canonical);
    }
  });

  it("converts spaces to hyphens when no explicit alias matches", () => {
    assert.equal(resolveCanonicalSlug("hello world post"), "hello-world-post");
    assert.equal(
      resolveCanonicalSlug("optimizing gpt-oss-120b-local inference"),
      "optimizing-gpt-oss-120b-local-inference",
    );
  });

  it("preserves the namespace prefix", () => {
    assert.equal(
      resolveCanonicalSlug("posts:why-one-should-self-host-in-2024-draft"),
      "posts:why-one-should-self-host-in-2025",
    );
    assert.equal(
      resolveCanonicalSlug("snippets:hello world"),
      "snippets:hello-world",
    );
    assert.equal(resolveCanonicalSlug("a:b:c"), "a:b:c");
  });
});

describe("getAliasCandidates", () => {
  it("returns explicit aliases plus the space variant, namespaced", () => {
    assert.deepEqual(
      getAliasCandidates("posts:why-one-should-self-host-in-2025"),
      [
        "posts:why-one-should-self-host-in-2024-draft",
        "posts:why one should self host in 2025",
      ],
    );
  });

  it("lists the explicit alias alongside the full space variant", () => {
    assert.deepEqual(
      getAliasCandidates("optimizing-gpt-oss-120b-local-inference"),
      [
        "optimizing gpt-oss-120b-local inference",
        "optimizing gpt oss 120b local inference",
      ],
    );
  });

  it("returns an empty list for slugs without hyphens or aliases", () => {
    assert.deepEqual(getAliasCandidates("plain"), []);
  });
});

describe("upvote handler (ESM import)", () => {
  it("exports handler and createHandler functions", () => {
    assert.equal(typeof upvoteHandler, "function");
    assert.equal(typeof createUpvoteHandler, "function");
    assert.equal(typeof upvotesData, "function");
  });

  it("returns 400 on missing slug without touching Redis", async () => {
    const handler = createUpvoteHandler(throwingRedis());
    assert.deepEqual(
      await handler({ httpMethod: "GET", queryStringParameters: {} }),
      { statusCode: 400, body: "Post slug is required" },
    );
    assert.deepEqual(await handler({ httpMethod: "POST", body: "{}" }), {
      statusCode: 400,
      body: "Post slug is required",
    });
    // The default handler also validates before constructing a Redis client.
    assert.equal(
      (await upvoteHandler({ httpMethod: "GET", queryStringParameters: {} }))
        .statusCode,
      400,
    );
  });

  it("merges space-alias counters on POST and increments the canonical slug", async () => {
    const redis = new FakeCounterRedis({
      "upvotes:my-post": 2,
      "upvotes:my post": 3,
      "views:my-post": 5,
      "views:my post": 1,
    });
    const handler = createUpvoteHandler(redis);
    const response = await handler({
      httpMethod: "POST",
      body: JSON.stringify({ slug: "my-post" }),
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), { count: 6, views: 6 });
    assert.equal(redis.store.get("upvotes:my-post"), 6);
    assert.equal(redis.store.get("views:my-post"), 6);
    assert.ok(redis.deleted.includes("upvotes:my post"));
    assert.ok(redis.deleted.includes("views:my post"));
  });

  it("resolves legacy draft aliases to the canonical slug on POST", async () => {
    const redis = new FakeCounterRedis({
      "upvotes:why-one-should-self-host-in-2025": 4,
      "upvotes:why-one-should-self-host-in-2024-draft": 1,
    });
    const handler = createUpvoteHandler(redis);
    const response = await handler({
      httpMethod: "POST",
      body: JSON.stringify({
        slug: "why-one-should-self-host-in-2024-draft",
      }),
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), { count: 6, views: 0 });
    assert.ok(
      redis.deleted.includes("upvotes:why-one-should-self-host-in-2024-draft"),
    );
  });

  it("preserves namespaces on POST", async () => {
    const redis = new FakeCounterRedis({
      "upvotes:posts:hello world": 2,
    });
    const handler = createUpvoteHandler(redis);
    const response = await handler({
      httpMethod: "POST",
      body: JSON.stringify({ slug: "posts:hello world" }),
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), { count: 3, views: 0 });
    assert.equal(redis.store.get("upvotes:posts:hello-world"), 3);
    assert.ok(redis.deleted.includes("upvotes:posts:hello world"));
  });

  it("increments views on GET only when trackView is true", async () => {
    const redis = new FakeCounterRedis({
      "upvotes:hello-post": 7,
      "views:hello-post": 2,
    });
    const handler = createUpvoteHandler(redis);
    const response = await handler({
      httpMethod: "GET",
      queryStringParameters: { slug: "hello-post", trackView: "true" },
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["Cache-Control"], "no-cache");
    assert.deepEqual(JSON.parse(response.body), { count: 7, views: 3 });
  });

  it("returns 405 for other methods", async () => {
    const handler = createUpvoteHandler(throwingRedis());
    assert.equal((await handler({ httpMethod: "DELETE" })).statusCode, 405);
  });
});

describe("reactions handler (ESM import)", () => {
  it("exports handler and createHandler functions", () => {
    assert.equal(typeof reactionsHandler, "function");
    assert.equal(typeof createReactionsHandler, "function");
  });

  it("returns 400 on missing slug or reaction without touching Redis", async () => {
    const handler = createReactionsHandler(throwingRedis());
    assert.deepEqual(
      await handler({ httpMethod: "GET", queryStringParameters: {} }),
      { statusCode: 400, body: "Post slug is required" },
    );
    assert.deepEqual(
      await handler({
        httpMethod: "POST",
        body: JSON.stringify({ slug: "my-post" }),
      }),
      { statusCode: 400, body: "Both slug and reaction are required" },
    );
    assert.deepEqual(
      await handler({
        httpMethod: "POST",
        body: JSON.stringify({ reaction: "rocket" }),
      }),
      { statusCode: 400, body: "Both slug and reaction are required" },
    );
    // The default handler also validates before constructing a Redis client.
    assert.equal(
      (await reactionsHandler({ httpMethod: "GET", queryStringParameters: {} }))
        .statusCode,
      400,
    );
  });

  it("returns counts with zeros for unset reactions on GET", async () => {
    const redis = new FakeHashRedis({
      "reactions:my-post": { rocket: 2, thumbs_up: 1 },
    });
    const handler = createReactionsHandler(redis);
    const response = await handler({
      httpMethod: "GET",
      queryStringParameters: { slug: "my-post" },
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), {
      counts: { thumbs_up: 1, sparkles: 0, rocket: 2, lightbulb: 0, eyes: 0 },
      total: 3,
    });
  });

  it("returns zeroed counts for a slug with no reactions yet", async () => {
    const handler = createReactionsHandler(new FakeHashRedis());
    const response = await handler({
      httpMethod: "GET",
      queryStringParameters: { slug: "brand-new-post" },
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), {
      counts: { thumbs_up: 0, sparkles: 0, rocket: 0, lightbulb: 0, eyes: 0 },
      total: 0,
    });
  });

  it("increments an allowed reaction on POST", async () => {
    const redis = new FakeHashRedis({
      "reactions:my-post": { rocket: 2, thumbs_up: 1 },
    });
    const handler = createReactionsHandler(redis);
    const response = await handler({
      httpMethod: "POST",
      body: JSON.stringify({ slug: "my-post", reaction: "rocket" }),
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), {
      counts: { thumbs_up: 1, sparkles: 0, rocket: 3, lightbulb: 0, eyes: 0 },
      total: 4,
    });
  });

  it("rejects unknown reactions without mutating Redis", async () => {
    const redis = new FakeHashRedis({ "reactions:my-post": { rocket: 2 } });
    const handler = createReactionsHandler(redis);
    const response = await handler({
      httpMethod: "POST",
      body: JSON.stringify({ slug: "my-post", reaction: "fire" }),
    });

    assert.deepEqual(response, { statusCode: 400, body: "Unknown reaction" });
    assert.deepEqual(redis.store.get("reactions:my-post"), { rocket: 2 });
  });

  it("returns 405 for other methods", async () => {
    const handler = createReactionsHandler(throwingRedis());
    assert.equal((await handler({ httpMethod: "PUT" })).statusCode, 405);
  });
});
