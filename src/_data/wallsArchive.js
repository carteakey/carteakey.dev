import { AssetCache } from "@11ty/eleventy-fetch";

// Public plates from walls.carteakey.dev, pulled at build time for /walls/.
// Falls back to an empty archive so a walls outage never breaks the build.
const WALLS_ORIGIN = "https://walls.carteakey.dev";
const SHELF_SIZE = 12;

export default async function () {
  const cache = new AssetCache("walls_archive");
  if (cache.isCacheValid("6h")) {
    return cache.getCachedValue();
  }

  const fallback = {
    origin: WALLS_ORIGIN,
    total: 0,
    collections: [],
    shelf: [],
  };
  try {
    const res = await fetch(`${WALLS_ORIGIN}/api/wallpapers?limit=500`, {
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`walls responded ${res.status}`);
    const data = await res.json();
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

    const result = {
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
    await cache.save(result, "json");
    return result;
  } catch (error) {
    console.warn(
      `[wallsArchive] ${error.message}; rendering /walls/ without plates`,
    );
    return fallback;
  }
}
