import { fetchWithFallback } from "../_utils/fetchWithFallback.js";

// Current writing speeds from l3ms.carteakey.dev, keyed by profile id, for the
// local AI hub. If the site can't be read, the hub uses the speeds in
// folderHubs.yaml.
const SOURCE = "https://l3ms.carteakey.dev/generated-models.js";

export function parseSpeeds(js) {
  const { models } = JSON.parse(
    js.slice(js.indexOf("{"), js.lastIndexOf("}") + 1),
  );
  return Object.fromEntries(models.map(({ id, tps }) => [id, Math.round(tps)]));
}

export default function () {
  return fetchWithFallback({
    cacheKey: "l3ms_speeds",
    cacheDuration: "1h",
    fallbackData: {},
    missingCacheLevel: "warn",
    fetchFn: async () => {
      const res = await fetch(SOURCE);
      if (!res.ok) throw new Error(`L3MS responded ${res.status}`);
      return parseSpeeds(await res.text());
    },
  });
}
