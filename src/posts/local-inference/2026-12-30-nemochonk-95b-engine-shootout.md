---
title: "Every NemoChonk 95B Engine on an RTX 4070, Tested Side by Side"
description: "Five NemoChonk 95B engines on 12 GB VRAM: short and 120K speed, vision, load time, and full-vocab KLD."
image: /img/blog-sketches/unique/nemochonk-95b-engine-shootout-stamp-trim.png
imageAlt: "A plump tabby cat in racing goggles squeezed into a tiny open-wheel race car beside a pocket stopwatch."
date: 2026-12-30
hidden: true
giscusTerm: "/blog/local-inference/nemochonk-95b-engine-shootout/"
authored_by: ai-assisted
tags:
  - AI
  - Self-Host
sources:
  - title: "Running NemoChonk 95B on a 12 GB GPU Without Quantizing It Further"
    author: "Kartikey Chauhan"
    url: "/blog/local-inference/nemochonk-95b-on-an-rtx-4070/"
    contribution: "Earlier single-engine write-up covering llama.cpp, Strata, MegaChonk, and NimbleChonk."
  - title: "NimbleChonk"
    author: "hamb1y"
    url: "https://github.com/hamb1y/nimblechonk"
    contribution: "Native MXFP4 Linux C++20/CUDA/io_uring engine tested at v1.2.5 and with local PRs #11 to #13."
  - title: "Basalt-Ada"
    author: "KurrynDev13"
    url: "https://github.com/KurrynDev13/Basalt-Ada"
    contribution: "Ada sm_89 fork tested at v0.12.0-ada.2 with native MXFP4, sparse column-major W_down, and dynamic vision."
  - title: "adastrata"
    author: "Kartikey Chauhan"
    url: "https://github.com/carteakey/adastrata"
    contribution: "RTX 4070 sm_89 Strata fork running GSQ-RCO-IQ3_S with DMTP-5 and GPU-borrowed vision."
  - title: "megachonk"
    author: "Kartikey Chauhan"
    url: "https://github.com/carteakey/megachonk"
    contribution: "chonk.cpp v2.1.0 Ada fork with partial RAM pinning and CPU/PCIe miss split."
---

{# DRAFT NOTE: hidden: true until you add your opening, reactions, and closing verdict. #}
{# OPENING IS YOURS: Why did you end up testing five engines on the same 95B model, and which moment surprised you most? #}

Every engine below was measured on {% device "yeti" %}: an RTX 4070 (12 GB, `sm_89`, PCIe 4.0 x16 around 25 GB/s H2D), an Intel i5-12600K (AVX2 and AVX-VNNI, no AVX-512), and 64 GB of DDR5-5200 RAM. This is the follow-up to [my original NemoChonk bring-up post](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/), putting all five engines head to head under the same hardware and quality gates.

## Scorecard

{% shootoutCard %}

[Open standalone wide card (easy to screenshot or copy)](/models/nemochonk-95b-shootout/)

## Notes on comparability

The Scorecard footnotes above cover the per-engine caveats, but three details matter before reading the charts below:

- **Strata KLD scope:** MXFP4 engines were scored full-vocab (262,144 tokens, 4,088 positions) against `llama.cpp` f16 KV; Strata's `0.0421` is 3-bit `IQ3_S` quant loss scored on top-64 logprobs over 4,094 positions.
- **64 GB RAM headroom:** Headline numbers come from an idle box (~55 GiB free). Under normal desktop load, NimbleChonk (~40 GiB) and Strata (~39 GiB) stay spill-free while Basalt-Ada (~52 GiB) drops sharply.
- **Outdated `llama.cpp` baseline:** The `llama.cpp` reference row (`19.4 tok/s` with GPU expert cache, `5.9 to 9.9` CPU-only) is from our December 18 2K bring-up (`e5d71b5`) before we reclaimed the 50 GiB GGUF shards, so newer mainline builds may be faster.

## Short-prompt decode

Every fast engine here relies on the same basic trick: keep the dense weights and a hot slice of MoE experts on the RTX 4070, hold the rest of the experts in 64 GB DDR5 RAM, and overlap CPU compute or PCIe streaming with speculative drafting.

To remove prompt and sampling bias, we ran the exact same four cold prompts (`max_tokens=512`) across Basalt-Ada, NimbleChonk, and Strata at both greedy (`T=0`) and daily sampling (`T=1.0`). On matched daily sampling, **NimbleChonk jumps to 104.2 tok/s**, sitting within 4.3% of text-only **Basalt-Ada (`108.8 tok/s` on default `fp8` KV, `110.7` greedy)** while keeping vision enabled and 17 GiB of RAM free.

The moment experts spill to SSD, Basalt-Ada's lead disappears: even **0.9 GiB** (290 experts, 2% of the model) spilling onto NVMe dropped it 21% to **86.0 tok/s** (`87.7` greedy). Turning dynamic vision on spills 3.1 to 3.5 GiB and drops it to **75.0 to 77.5 tok/s**; the default auto floor spills 12.5 GiB and drops it to **49.7 tok/s**.

{% chart {
  type: "rank",
  data: [
    { setup: "Basalt-Ada (fp8 host KV, text only)", sub: "MXFP4 · 100% RAM · 0 SSD · greedy 110.7", tps: 108.8 },
    { setup: "NimbleChonk (100% RAM, MXFP8 GDP)", sub: "MXFP4 · vision on · 0 SSD · 17 GiB free · greedy 101.6", tps: 104.2 },
    { setup: "Basalt-Ada (0.9 GiB SSD spill)", sub: "MXFP4 · 290 experts on NVMe (-21% vs 0 SSD)", tps: 86.0 },
    { setup: "Basalt-Ada (rb47 + dynamic vision)", sub: "MXFP4 · 3.5 GiB on SSD · 1.49 s vision", tps: 77.5 },
    { setup: "Strata ncx (IQ3_S, v0.2.47 ports)", sub: "3-bit IQ3_S · DMTP-5 + vision · greedy 79.4", tps: 74.3 },
    { setup: "Basalt-Ada (default auto RAM floor)", sub: "MXFP4 · 12.5 GiB on SSD · vision on", tps: 49.7 },
    { setup: "MegaChonk v2.1.0", sub: "MXFP4 · 128K q8_0 · CPU/PCIe miss split", tps: 49.0 },
    { setup: "llama.cpp (Dec 18, GPU cache)", sub: "MXFP4 · 2K baseline (5.9-9.9 CPU-only) · outdated", tps: 19.4 }
  ],
  x: "setup",
  y: "tps",
  sub: "sub",
  highlight: [0, 1],
  unit: "tok/s",
  digits: 1,
  kicker: "Matched 4-prompt daily-sampled decode (T=1.0, max_tokens=512) · RTX 4070 12 GB",
  title: "On identical daily-sampled prompts, NimbleChonk hits 104 tok/s vs 109 tok/s for text-only Basalt-Ada",
  source: "l3ms matched parity and eval logs on Yeti (Dec 2026); 0.9 GiB SSD spill drops Basalt-Ada to 86.0 tok/s",
  n: 8,
  range: "19.4 to 108.8 tok/s"
} %}

## Long-context decode, prefill, and 16K chat switching

Short chats hide two things coding agents hit constantly: deep context and bouncing between two open sessions.

At 116K to 122K tokens, all four fast engines passed the same 8-city vault-code retrieval test (8/8 exact codes). Prompt ingestion also stays fast at scale: Basalt-Ada reads prompts at **2,458 to 2,654 tok/s** even at 120K, NimbleChonk climbs from **1,735 tok/s** at 20K to **2,109 tok/s** at 122K, Strata hits **2,032 tok/s** at 18K (`1,880` at 116K), and MegaChonk sits at **701 to 1,150 tok/s**.

Basalt-Ada with host-RAM KV held **96.8 tok/s** on default `fp8` KV and **107.6 tok/s** on `int8` KV (`104.5` on GPU KV) because NemoChonk only has 8 sparse-attention layers out of 40, so trading KV VRAM for extra hot expert slots paid back more in hit rate (50.5% vs 46.3%) than the PCIe KV read cost.

Alternating two 16K chats (`Chat A -> Chat B -> back to Chat A`) shows how each engine handles session switching. **Basalt-Ada (`0.23 s`, 28.5x faster)** and **Strata `ncx` (`0.29 s`, 26.4x faster)** park inactive chats in host RAM by default. **NimbleChonk** missed at first (`8.51 s`) when we ran `--no-disk-spillover`, but pointing `--disk-cache-dir` at `/dev/shm` (`tmpfs` in RAM) gives it a **0.43 s** switchback (22.0x faster, 47 ms restore, 110 MiB per 16K chat) with zero SSD writes, as long as the previous turn finished cleanly (truncated `max_tokens` turns still re-ingest).

{% chart {
  type: "rank",
  data: [
    { setup: "Basalt-Ada (int8 host KV, 120K)", sub: "2,569 pp · 8/8 codes · 16K switchback 0.26 s", tps: 107.6 },
    { setup: "Basalt-Ada (int8 GPU KV, 120K)", sub: "2,654 pp · 8/8 codes · text only", tps: 104.5 },
    { setup: "Basalt-Ada (fp8 host KV, 120K)", sub: "2,578 pp · 8/8 codes · 16K switchback 0.23 s", tps: 96.8 },
    { setup: "NimbleChonk (100% RAM, 122K)", sub: "2,109 pp · 8/8 codes · 16K switchback 0.43 s (/dev/shm)", tps: 87.1 },
    { setup: "Strata ncx (IQ3_S, 116K)", sub: "1,880 pp · 8/8 codes · 16K switchback 0.29 s", tps: 72.2 },
    { setup: "MegaChonk v2.1.0 (122K)", sub: "701 pp · 8/8 codes · CPU/PCIe split", tps: 43.1 }
  ],
  x: "setup",
  y: "tps",
  sub: "sub",
  highlight: [0, 3],
  unit: "tok/s",
  digits: 1,
  kicker: "8-city vault-code retrieval at 116K to 122K context · all passed 8/8",
  title: "Basalt-Ada holds 97 to 108 tok/s at 120K; all three fast engines switch 16K chats in under 0.5 s",
  source: "l3ms long-context & matched parity logs on Yeti (Dec 2026); NimbleChonk switchback uses /dev/shm tmpfs",
  n: 6,
  range: "43.1 to 107.6 tok/s"
} %}

## Cold start and load time

When you swap models through `llama-swap`, startup time decides short sessions. Basalt-Ada reads its `.basalt` pack at ~2.5 GB/s and gets to the first token in 17 to 25 seconds, while NimbleChonk reads its compact expert file at ~505 to 606 MB/s and takes 86 to 112 seconds.

On a single 1,000-token reply right after cold boot (excluding prefill), Basalt-Ada finishes in **34 seconds** while NimbleChonk is still wrapping up at **96 seconds**.

{% chart {
  type: "rank",
  data: [
    { setup: "Basalt-Ada (default auto floor)", sub: "37.1 s for load + 1K reply · lazy load on first call", sec: 17.0 },
    { setup: "Basalt-Ada (rb47 + vision)", sub: "33.5 s for load + 1K reply · 3.5 GiB on SSD", sec: 20.6 },
    { setup: "Basalt-Ada (100% RAM, fp8 host KV)", sub: "33.5 s for load + 1K reply · 52 GiB loaded", sec: 24.3 },
    { setup: "MegaChonk v2.1.0", sub: "50.4 s for load + 1K reply · GGUF pinned in RAM", sec: 30.0 },
    { setup: "Strata ncx (IQ3_S, v0.2.47 ports)", sub: "68.0 s for load + 1K reply · VRAM hot-pool seed", sec: 54.5 },
    { setup: "NimbleChonk (100% RAM, MXFP8 GDP)", sub: "95.7 s for load + 1K reply · 41.8 GB at 505-606 MB/s", sec: 86.1 },
    { setup: "NimbleChonk v1.2.5 (partial SSD)", sub: "124.0 s for load + 1K reply · default layout", sec: 112.0 }
  ],
  x: "setup",
  y: "sec",
  sub: "sub",
  highlight: [0, 2],
  unit: "s",
  digits: 1,
  kicker: "Seconds until first response · lower is better",
  title: "Basalt-Ada loads in 17 to 25 s, three to four times faster than NimbleChonk",
  source: "l3ms logs on Yeti (Dec 2026); Basalt reports HTTP ready in ~1 s and loads lazily on first request",
  n: 7,
  range: "17.0 to 112.0 s"
} %}

## Quality: KLD vs `llama.cpp` f16 KV

All native MXFP4 engines were scored teacher-forced over the same 4,088 positions across the full 262,144-token vocabulary against `llama.cpp` f16 KV (base perplexity 4.7030). Our serving yardstick is `0.013`, roughly the cost of `q8_0` KV quantization.

NimbleChonk clears that bar cleanly once `gdp_nvfp4` is turned off (`0.0077` KLD, 96.5% top-1, -0.21% perplexity). Basalt-Ada lands at `0.0240` (93.8% top-1) on both `int8` and `fp8` KV, and stays identical with drafting turned off. The divergence is uneven across text types: chunk 0 (Rust code) scores `0.0033`, while chunk 5 (markdown and shell docs) spikes to `0.0476`.

{% chart {
  type: "rank",
  data: [
    { setup: "MegaChonk v2.1.0 (MXFP4, q8_0 KV)", sub: "Top-1: 98.1% · reference engine family", kld: 0.0033 },
    { setup: "NimbleChonk (FP8 dense, MXFP8 GDP)", sub: "Top-1: 96.5% · PPL -0.21% · live profile", kld: 0.0077 },
    { setup: "NimbleChonk (default NVFP4 GDP)", sub: "Top-1: 95.4% · PPL +0.12%", kld: 0.0123 },
    { setup: "Basalt-Ada v0.12.0-ada.2 (fp8 or int8 KV)", sub: "Top-1: 93.8% · med 0.0060 · PPL +0.32% to +0.62%", kld: 0.0240 },
    { setup: "Strata ncx (GSQ-RCO-IQ3_S, top-64*)", sub: "Top-1: 92.8% · 4,094 pos · quant loss, not engine loss", kld: 0.0421 }
  ],
  x: "setup",
  y: "kld",
  sub: "sub",
  highlight: [1, 3],
  digits: 4,
  kicker: "4,088 positions x 262,144 vocab (*Strata: 4,094 pos, top-64) · lower is closer to llama.cpp f16",
  title: "NimbleChonk stays 3.1x closer to llama.cpp than Basalt-Ada on the same 4,088 tokens",
  source: "l3ms teacher-forced KLD logs on Yeti (Dec 2026); MXFP4 rows scored against llama.cpp f16 KV",
  n: 5,
  range: "0.0033 to 0.0421"
} %}

## Speed vs quality at a glance

Plotting short-prompt decode against KLD separates the field into three clear corners: MegaChonk stays closest to the `llama.cpp` reference, text-only Basalt-Ada pushes the raw speed ceiling past 100 tok/s, and NimbleChonk sits in the top-left sweet spot with native MXFP4, vision enabled, and 15 GiB of host RAM to spare.

{% chart {
  type: "scatter",
  series: [
    { label: "MegaChonk v2.1.0", points: [[0.0033, 49.0, "MegaChonk"]] },
    { label: "NimbleChonk (100% RAM, matched T=1.0)", highlight: true, points: [[0.0077, 104.2, "Nimble 100% RAM"]] },
    { label: "NimbleChonk (default, partial SSD)", points: [[0.0123, 83.3, "Nimble default"]] },
    { label: "Basalt-Ada (fp8 host KV, matched T=1.0)", points: [[0.0240, 108.8, "Basalt text"]] },
    { label: "Basalt-Ada (rb47 + vision, SSD spill)", points: [[0.0240, 77.5]] },
    { label: "Strata ncx (IQ3_S, matched T=1.0)", points: [[0.0421, 74.3, "Strata IQ3_S"]] }
  ],
  notes: [
    { at: [0.0240, 77.5], text: "Basalt + vision\n(3.5 GiB SSD)", dx: -44, dy: 40 }
  ],
  xUnit: "KLD",
  unit: "t/s",
  xMin: 0,
  xMax: 0.05,
  yMin: 30,
  yMax: 120,
  kicker: "Matched daily-sampled decode (T=1.0) vs KLD · top-left is best",
  title: "NimbleChonk holds the top-left spot at 104 tok/s and 0.0077 KLD",
  source: "l3ms logs on Yeti (Dec 2026); MXFP4 rows full-vocab 4,088 pos, Strata top-64 4,094 pos",
  n: 6
} %}

## Vision and API checks

On the same `1288x728` CI dashboard screenshot, all three GPU-borrowed vision paths read the exact job name, duration, and error line:

- **Basalt-Ada (`--vision dynamic`)** is the fastest image encoder at **1.04 to 1.49 s** (3.49 to 4.17 s TTFT), passes all four agentic API probes out of the box (streaming tool calls, Pi compaction consecutive assistant messages, `tool_choice: "none"`, and strict `json_schema`), and idles at **0.002 cores**. The catch is the 64 GB RAM wall above.
- **Strata `ncx`** encodes the screenshot in **2.17 s** (3.25 s TTFT) with zero SSD spill, while staying on 3-bit `IQ3_S`.
- **NimbleChonk (`PR #13`)** encodes the screenshot in **5.21 s** on first sight (10.31 s TTFT, `0 s` cached on repeat turns) and idles at **0.00 cores**, while keeping native MXFP4, zero SSD spill, and 15 GiB of host RAM free.

## Engines not tested yet

These came up in the [December 30 research sweep](https://github.com/carteakey/l3ms/blob/main/docs/nemochonk-engine-research-20261230.md) and are worth keeping an eye on for RTX 4070 12 GB (`sm_89`, AVX-VNNI, 64 GB RAM):

| Engine | Format | Published claim | Why it's not tested yet |
| :--- | :--- | :--- | :--- |
| [Seppia](https://github.com/sfumato-ai/seppia) (`v0.8.7`) | Direct GGUF | 96 t/s solo on RTX 3090 (`UD-Q4_K_XL`) | No 12 GB NemoChonk numbers yet; beta (`BUSL-1.1`), reads standard GGUF directly |
| [NInfer-All](https://github.com/iamwavecut/ninfer-all) | `.ninfer` (~55 GiB) | 135-140 t/s on RTX 4090 24 GB | Tight fit on 12 GB (~5.9 GiB fixed); needs another ~55 GiB pack |
| [Xolotl-Ada](https://github.com/Indras-Mirror/Xolotl) | `XQ-EXL3 3.0 bpw` (44.6 GiB) | 130-152 t/s on 4090+3060, KL `0.018` | Single-12 GB unmeasured; prebuilt HF pack is uncensored |
| [Project Maya](https://github.com/mw00/project-maya) (`v1.2.48`) | `Maya-M IQ3_S` (45.9 GiB) | KL `0.0197` / 95.0% top-1 vs MXFP4 | Single-12 GB Ada speed unmeasured |
| [dseif0x/nemochonk-engine](https://github.com/dseif0x/nemochonk-engine) | Direct MXFP4 GGUF | 67-86 t/s at 262K on 4070 SUPER | Hardcodes AVX-512 (i5-12600K only has AVX-VNNI) |

Skipped for hard platform blockers on this box: Windows-only (`ChonkStream`, `Sneo`), Ampere-only (`llamAmpere`), Blackwell/Hopper-only (`capy-flash`, `nemochonk-5070`, `phylotic`), and 24 GB+ VRAM (`QEngine`, `merlin-engine`).

## Exact settings

```bash
# NimbleChonk (live native MXFP4, 100% RAM, GPU-borrowed vision, /dev/shm RAM chat cache)
nimblechonk serve --offline --no-auto-update \
  --disk-spillover on --disk-cache-dir /dev/shm/nimble-kv --disk-cache-max-gb 4.0 \
  --ckpt /mnt/media/models/nemochonk-nano-base-mxfp4.ncxmodel \
  --gdp-nvfp4 off --head-q6 off --head-fp8 off --kv-host-kv off \
  --vision-mode auto --effort high --ctx 131072

# Basalt-Ada (100% RAM text-only peak; add "vision": "dynamic" at cost of ~3.5 GiB SSD spill)
basalt serve --config config.json
# config.json model options: "max-context": 131072, "kv": "fp8", "kv-resident": "host", "resident-budget-gib": 47

# Strata ncx (live 3-bit IQ3_S + DMTP-5 + GPU-borrowed vision)
# env: NCX_SPEC_CPU=0 NCX_SPEC_SAMPLED=1
# args: --ctx 131072 --kv q8_0 --dmtp5 ... --conversation-cache-mib 6144 --conversation-cache-slots 8 --conversation-cache-ckpts 3
```

## Which one I'm keeping

{# AUTHOR SECTION: add your own verdict and closing thoughts here. #}

Raw logs and scripts live in the l3ms repo:

- [Matched greedy, daily-sampled, and 16K chat-switch shootout (Dec 31, 2026)](https://github.com/carteakey/l3ms/tree/main/logs/results/nemochonk-matched-parity-20261231)
- [NimbleChonk v1.2.5 evaluation, vision timing, and KLD ablation](https://github.com/carteakey/l3ms/tree/main/logs/results/nimblechonk-eval-20261230)
- [Basalt-Ada v0.12.0-ada.2 evaluation, 120K recall, and KLD ablation](https://github.com/carteakey/l3ms/tree/main/logs/results/basalt-ada-eval-20261230)
- [Strata v0.2.47 cherry-picks onto adastrata](https://github.com/carteakey/l3ms/tree/main/logs/results/ncx-0247-ports-20261230)
- [Full NemoChonk engine research survey (Dec 30, 2026)](https://github.com/carteakey/l3ms/blob/main/docs/nemochonk-engine-research-20261230.md)
