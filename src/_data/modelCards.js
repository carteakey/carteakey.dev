import { readdirSync, readFileSync } from "node:fs";

const styles = {
  "nemochonk-95b-a7b-iq3s-vision": [
    "NemoChonk",
    "mistral",
    "95B total  /  7B active",
    "paper",
  ],
  "qwen4-35b-a3b": ["Qwen4", "alibaba", "35B total  /  3B active", "cobalt"],
  "inkling-2-mini": [
    "Inkling 2 Mini",
    "thinkingmachines",
    "26.4B total  /  3.4B active",
    "night",
  ],
  "qwen38-flash-next-plat": [
    "Qwen3.8",
    "alibaba",
    "Flash Next  /  125B · 6B active",
    "paper",
  ],
  "gemma-4-26b-qat-mtp": [
    "Gemma 4",
    "google",
    "26B total  /  4B active",
    "cobalt",
  ],
  "muse-glimmer-1.5-30b": [
    "Muse Glimmer",
    "meta",
    "1.5  /  30B dense",
    "night",
  ],
};
export default function modelCards() {
  const root = "utils/model-editions";
  const editions = readdirSync(root)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .reverse();
  const seen = new Set();
  return editions.flatMap((file) => {
    const cards = JSON.parse(readFileSync(root + "/" + file, "utf8"));
    return cards
      .sort(
        (a, b) =>
          Object.keys(styles).indexOf(a.id) - Object.keys(styles).indexOf(b.id),
      )
      .map((c) => {
        const [title, provider, params, tone] = styles[c.id];
        const path = "/models/" + c.id + "/" + c.edition + "/";
        const archive = seen.has(c.id);
        seen.add(c.id);
        return {
          archive,
          ...c,
          title,
          provider,
          params,
          tone,
          path,
          art: path + "card.svg",
          guide: "/blog/local-inference/" + c.post + "/",
        };
      });
  });
}
