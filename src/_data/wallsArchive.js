import { AssetCache } from "@11ty/eleventy-fetch";

// Public plates from walls.carteakey.dev, pulled at build time for /walls/.
// Two rules, both about not shipping a lie:
//   1. A failed fetch reuses the last good archive, so one flaky build cannot
//      replace a page of plates with an empty shelf.
//   2. `unavailable: true` means the count was never verified. Templates must
//      not print a number in that case.
const WALLS_ORIGIN = "https://walls.carteakey.dev";
const SHELF_SIZE = 12;
const FETCH_TIMEOUT = 20000;
const ATTEMPTS = 2;

function buildArchive(data) {
  const items = (data.items || []).filter(
    (item) =>
      item.visibility === "public" &&
      item.thumbUrl &&
      item.width > 0 &&
      item.height > 0,
  );

  const counts = new Map();
  for (const item of items) {
    const top = (item.collection || "Curated").split("/")[0].trim();
    counts.set(top, (counts.get(top) || 0) + 1);
  }
  const collections = [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  // Featured plates first, then the newest, one per collection before repeats.
  const ordered = [
    ...items.filter((i) => i.featured),
    ...items.filter((i) => !i.featured),
  ];
  const shelf = [];
  const seen = new Set();
  for (const pass of [0, 1]) {
    for (const item of ordered) {
      if (shelf.length >= SHELF_SIZE) break;
      const top = (item.collection || "Curated").split("/")[0].trim();
      if (shelf.includes(item) || (pass === 0 && seen.has(top))) continue;
      seen.add(top);
      shelf.push(item);
    }
  }

  return {
    origin: WALLS_ORIGIN,
    total: items.length,
    collections,
    shelf: shelf.map((item) => ({
      title: item.title || item.slug,
      collection: item.collection || "Curated",
      thumb: item.thumbUrl,
      page: `${WALLS_ORIGIN}/p/${encodeURIComponent(item.slug)}`,
      width: item.width,
      height: item.height,
    })),
  };
}

async function fetchArchive() {
  let lastError;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const res = await fetch(`${WALLS_ORIGIN}/api/wallpapers?limit=500`, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT),
      });
      if (!res.ok) throw new Error(`walls responded ${res.status}`);
      return buildArchive(await res.json());
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export default async function () {
  const cache = new AssetCache("walls_archive");
  let cached = null;
  try {
    cached = await cache.getCachedValue();
  } catch {
    /* nothing cached yet */
  }
  if (cached && cache.isCacheValid("6h")) return cached;

  try {
    const result = await fetchArchive();
    await cache.save(result, "json");
    return result;
  } catch (error) {
    if (cached?.total) {
      console.warn(
        `[wallsArchive] ${error.message}; keeping the last good archive (${cached.total} plates)`,
      );
      return cached;
    }
    console.warn(
      `[wallsArchive] ${error.message}; rendering /walls/ without a plate count`,
    );
    return {
      origin: WALLS_ORIGIN,
      total: 0,
      collections: [],
      shelf: [],
      unavailable: true,
    };
  }
}
