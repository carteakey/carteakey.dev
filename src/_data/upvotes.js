import { Redis } from "@upstash/redis";
import { resolveCanonicalSlug } from "../../config/slugs.mjs";
import { recordStatusEvent } from "../_utils/statusLog.js";

export default async function () {
  if (
    !process.env.UPSTASH_REDIS_REST_URL ||
    !process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    console.warn("Upstash Redis credentials missing, returning empty upvotes");
    await recordStatusEvent({
      level: "warn",
      source: "data:upvotes",
      message: "Upstash Redis credentials missing",
      fallback: "empty",
    });
    return { posts: {} };
  }

  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });

  try {
    const posts = {};

    // Get all keys
    const keys = await redis.keys("upvotes:*");

    // Get all values in parallel
    const values = await Promise.all(keys.map((key) => redis.get(key)));

    // Create posts object
    keys.forEach((key, index) => {
      const slug = key.replace("upvotes:", "");
      const canonicalSlug = resolveCanonicalSlug(slug);
      const existingCount = Number(posts[canonicalSlug] || 0);
      const incomingCount = Number(values[index] || 0);
      posts[canonicalSlug] = existingCount + incomingCount;
    });

    return { posts };
  } catch (error) {
    console.error("Redis error:", error);
    await recordStatusEvent({
      level: "error",
      source: "data:upvotes",
      message: error,
      fallback: "empty",
    });
    return { posts: {} };
  }
}
