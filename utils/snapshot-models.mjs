// Capture public values at a specific L3MS commit. Never execute dashboard JS.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { load } from "js-yaml";

const [repo, edition, ref = "origin/main", profile] = process.argv.slice(2);
if (!repo || !/^\d{4}-\d\d-\d\d$/.test(edition))
  throw Error("Usage: node utils/snapshot-models.mjs ../l3ms YYYY-MM-DD");
const git = (...args) =>
  execFileSync("git", ["-C", repo, ...args], {
    encoding: "utf8",
    maxBuffer: 8e6,
  });
const rev = git("rev-parse", "--verify", ref + "^{commit}").trim();
const read = (path) => git("show", rev + ":" + path);
const js = read("docs/generated-models.js");
const { models } = JSON.parse(
  js.slice(js.indexOf("{"), js.lastIndexOf("}") + 1),
);
const hub = load(readFileSync("src/_data/folderHubs.yaml", "utf8"))[
  "local-inference"
];
const cards = hub.models
  .filter((row) => !profile || row.l3ms === profile)
  .map(({ l3ms: id, post, model }) => {
    const m = models.find((row) => row.id === id);
    if (!m?.tps) throw Error("Missing measured profile " + id);
    const line =
      js.split("\n").findIndex((s) => s.trim() === `"id": "${id}",`) + 1;
    if (!line) throw Error("Missing settings for " + id);
    const card = {
      id,
      post,
      model,
      edition,
      tps: m.tps,
      context: m.context.toUpperCase(),
      quant: m.quant,
      kv: m.resolvedProfile.kvType,
      draft: m.cacheState.includes("DMTP-5")
        ? "DMTP-5"
        : m.resolvedProfile.drafter,
      engine: m.engine,
      vram: m.vramGb,
      ram: m.ramGb,
      prefill: m.pp8k ?? m.pp,
      pp8k: !!m.pp8k,
      benchmark: m.benchmarkUrl.replace("/main/", "/" + rev + "/"),
      settings: `https://github.com/carteakey/l3ms/blob/${rev}/docs/generated-models.js#L${line}`,
    };
    if (m.pp16k)
      card.highlight = [
        "PREFILL · 16K",
        m.pp16k.toLocaleString("en-US") + " tok/s",
      ];
    else if (/^\d+[-–]\d+%/.test(m.draftAcceptance))
      card.highlight = [
        "DRAFT ACCEPT",
        m.draftAcceptance.split(" ")[0].replace("-", "–"),
      ];
    const evidence = (dir) => {
      const path = "logs/results/" + dir + "/README.md";
      read(path);
      return "https://github.com/carteakey/l3ms/blob/" + rev + "/" + path;
    };
    if (edition === "2026-12-24" && id === "nemochonk-95b-a7b-iq3s-vision")
      card.highlight = ["IMAGE ENCODE", "2.0 s"];
    if (edition === "2026-12-29" && id === "inkling-2-mini") {
      card.highlight = ["RECALL PASS", "20.7K tokens"];
      card.evidence = evidence("inkling-adastrata-qualify-20261229");
    }
    if (edition === "2026-12-29" && id === "nemochonk-95b-a7b-iq3s-vision") {
      const report =
        "logs/results/adastrata-integration-20261229/summary.jsonl";
      const row = read(report)
        .trim()
        .split("\n")
        .map(JSON.parse)
        .find((r) => r.tag === "nemochonk-candidate" && r.link_pass);
      card.highlight = ["IMAGE ENCODE", "2.05–2.19 s"];
      card.evidence = evidence("nemo-stop-gpu-20261229");
      card.tps = row.tg_steady_mean;
      card.ttft = row.notes_ttft.toFixed(2);
      card.benchmark = `https://github.com/carteakey/l3ms/blob/${rev}/${report}`;
    }
    if (edition === "2026-12-29" && id === "gemma-4-26b-qat-mtp")
      card.screenshot = "5.2–5.3 s";
    if (edition === "2026-12-29" && id === "muse-glimmer-1.5-30b")
      card.highlight = ["CODE", "77.8 tok/s"];
    return card;
  });
if (!cards.length) throw Error("Unknown profile " + profile);
writeFileSync(
  `utils/model-editions/${edition}.json`,
  JSON.stringify(cards, null, 2) + "\n",
  { flag: "wx" },
);
