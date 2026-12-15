import { Redis } from "@upstash/redis";
import {
  getAliasCandidates,
  resolveCanonicalSlug,
} from "../../config/slugs.mjs";
import { logRuntimeError } from "./_runtime-log.js";

let defaultRedisClient;

function getDefaultRedisClient() {
  defaultRedisClient ??= new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
  return defaultRedisClient;
}

async function mergeLegacyCounters(redis, canonicalSlug, counterName) {
  const aliasSlugs = getAliasCandidates(canonicalSlug);
  if (!aliasSlugs.length) {
    return;
  }

  const canonicalKey = `${counterName}:${canonicalSlug}`;
  const aliasKeys = aliasSlugs.map(
    (aliasSlug) => `${counterName}:${aliasSlug}`,
  );
  const keys = [canonicalKey, ...aliasKeys];
  const values = await Promise.all(keys.map((key) => redis.get(key)));
  const numericValues = values.map((value) => Number(value || 0));
  const mergedCount = numericValues.reduce((sum, value) => sum + value, 0);

  if (mergedCount !== numericValues[0]) {
    await redis.set(canonicalKey, mergedCount);
  }

  const aliasDeleteTasks = aliasKeys
    .map((key, index) => ({ key, value: numericValues[index + 1] }))
    .filter((entry) => entry.value > 0)
    .map((entry) => redis.del(entry.key));

  if (aliasDeleteTasks.length) {
    await Promise.all(aliasDeleteTasks);
  }
}

async function handleUpvoteRequest(event, resolveRedis) {
  try {
    let slug;

    // Handle GET requests to fetch count and increment view
    if (event.httpMethod === "GET") {
      slug = event.queryStringParameters?.slug;
      const trackView = event.queryStringParameters?.trackView === "true";

      if (!slug) {
        return { statusCode: 400, body: "Post slug is required" };
      }

      const redis = resolveRedis();
      const canonicalSlug = resolveCanonicalSlug(slug);
      await mergeLegacyCounters(redis, canonicalSlug, "upvotes");
      await mergeLegacyCounters(redis, canonicalSlug, "views");

      // Get current upvote count
      const count = (await redis.get(`upvotes:${canonicalSlug}`)) || 0;

      // Get current view count
      let views = (await redis.get(`views:${canonicalSlug}`)) || 0;

      // Increment view count if tracking is requested (only once per page load)
      if (trackView) {
        views = await redis.incr(`views:${canonicalSlug}`);
      }

      return {
        statusCode: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
        },
        body: JSON.stringify({ count, views }),
      };
    }

    // Handle POST requests to increment upvote count
    if (event.httpMethod === "POST") {
      const body = JSON.parse(event.body);
      slug = body.slug;

      if (!slug) {
        return { statusCode: 400, body: "Post slug is required" };
      }

      const redis = resolveRedis();
      const canonicalSlug = resolveCanonicalSlug(slug);
      await mergeLegacyCounters(redis, canonicalSlug, "upvotes");
      await mergeLegacyCounters(redis, canonicalSlug, "views");

      // Increment upvote count using Redis INCR
      const count = await redis.incr(`upvotes:${canonicalSlug}`);

      // Get current view count (don't increment)
      const views = (await redis.get(`views:${canonicalSlug}`)) || 0;

      return {
        statusCode: 200,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ count, views }),
      };
    }

    return { statusCode: 405, body: "Method Not Allowed" };
  } catch (error) {
    logRuntimeError("function:upvote", error, {
      method: event.httpMethod,
      hasSlug: Boolean(
        event.queryStringParameters?.slug || event.body?.includes('"slug"'),
      ),
    });
    return { statusCode: 500, body: `Error: ${error.message}` };
  }
}

// Test seam: inject a fake Redis client with get/set/del/incr.
export function createHandler(redisClient) {
  return (event) => handleUpvoteRequest(event, () => redisClient);
}

export async function handler(event) {
  return handleUpvoteRequest(event, getDefaultRedisClient);
}
