import fs from "fs/promises";
import path from "path";
import { load } from "js-yaml";
import sharp from "sharp";

const MANUAL_DATA_PATH = new URL("./vibes-manual.yaml", import.meta.url);

const allowedExtensions = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".avif",
  ".tiff",
  ".bmp",
  ".heic",
  ".heif",
]);

function toDisplayName(filename) {
  return filename
    .replace(path.extname(filename), "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function loadManualData() {
  try {
    const raw = await fs.readFile(MANUAL_DATA_PATH, "utf8");
    const parsed = load(raw);
    const entries = Array.isArray(parsed?.entries) ? parsed.entries : [];
    const disabledFiles = new Set(
      entries
        .filter((entry) => entry && entry.file && entry.enabled === false)
        .map((entry) => String(entry.file)),
    );
    const remote = Array.isArray(parsed?.remote)
      ? parsed.remote.filter(
          (entry) =>
            entry &&
            entry.enabled !== false &&
            typeof entry.url === "string" &&
            entry.url.startsWith("http") &&
            Number(entry.width) > 0 &&
            Number(entry.height) > 0,
        )
      : [];
    return { disabledFiles, remote };
  } catch (_) {
    return { disabledFiles: new Set(), remote: [] };
  }
}

// Returns an array of [url, [width, height]] for local /img/vibes/ and remote img.carteakey.dev vibes
export default async function () {
  const srcDir = path.resolve("src/static/img/vibes");
  const urlBase = "/img/vibes";
  const { disabledFiles, remote } = await loadManualData();

  let rawEntries = [];
  try {
    const files = await fs.readdir(srcDir);

    for (const file of files) {
      if (disabledFiles.has(file)) continue;
      const ext = path.extname(file).toLowerCase();
      if (!allowedExtensions.has(ext)) continue;

      const abs = path.join(srcDir, file);

      try {
        const [meta, stats] = await Promise.all([
          sharp(abs).metadata(),
          fs.stat(abs),
        ]);

        if (!meta?.width || !meta?.height) continue;

        const birth = stats.birthtime instanceof Date ? stats.birthtime : null;
        const timestamp =
          birth && !Number.isNaN(birth.valueOf()) ? birth : stats.mtime;

        rawEntries.push({
          url: `${urlBase}/${file}`,
          width: meta.width,
          height: meta.height,
          filename: file,
          title: toDisplayName(file) || "Vibe",
          date: timestamp,
        });
      } catch (_) {
        // Ignore files sharp can't read or stat failures
        continue;
      }
    }
  } catch (_) {
    rawEntries = [];
  }

  for (const item of remote) {
    const parsedDate = item.date ? new Date(item.date) : new Date();
    const safeDate = Number.isNaN(parsedDate.valueOf())
      ? new Date()
      : parsedDate;
    const fallbackName = path.basename(item.url.split("?")[0]);
    rawEntries.push({
      url: item.url,
      width: Number(item.width),
      height: Number(item.height),
      filename: fallbackName,
      title: item.title
        ? String(item.title).trim()
        : toDisplayName(fallbackName) || "Vibe",
      date: safeDate,
    });
  }

  const list = rawEntries.map((entry) => [
    entry.url,
    [entry.width, entry.height],
    entry.title || toDisplayName(entry.filename) || "Vibe",
  ]);
  const feed = rawEntries.map((entry) => {
    const displayName = entry.title || toDisplayName(entry.filename) || "Vibe";
    return {
      title: displayName,
      date: entry.date,
      url: entry.url,
      media: {
        src: entry.url,
        alt: displayName,
        width: entry.width,
        height: entry.height,
      },
    };
  });

  return { list, feed };
}
