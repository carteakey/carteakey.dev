---
title: "Local LLM Inference Optimization: The Complete Guide"
description: "A practical guide to hardware, OS, and llama.cpp tuning, from a year of experiments on one consumer CUDA workstation."
image: /img/blog-sketches/unique/local-llm-optimization-stamp-trim.png
imageAlt: "Transparent monochrome sketch of a workstation PC tower with exposed GPU fans, monitor displaying tuning parameters, and dials measuring tokens-per-second performance"
date: 2026-06-12
updated: 2026-12-26
giscusTerm: "/blog/local-inference/local-llm-optimization/"
authored_by: ai-assisted
draft: false
tags:
  - AI
  - Self-Host
pinned: true
---

{% callout "note", "How this guide was built" %}
I put this reference together from my notes, benchmark runs, and server scripts in the [L3MS homelab toolkit](https://github.com/carteakey/l3ms) alongside the local inference posts on this site. Every experiment, measurement, and failure mode documented here comes from real runs on my own workstation.
{% endcallout %}

## Preface

Over the past year I've written posts on running [gpt-oss-120b](/blog/local-inference/optimizing-gpt-oss-120b-local-inference/), [Qwen3-Coder-Next](/blog/local-inference/optimizing-qwen3-coder-next-local-inference/), [Gemma 4 26B](/blog/local-inference/running-gemma-4-26b-a4b-locally/), [Qwen3.6-35B-A3B](/blog/local-inference/running-qwen3-6-35b-a3b-locally/), [Gemma 4 MTP](/blog/local-inference/running-gemma-4-mtp-locally/), [Qwen3.8-27B](/blog/local-inference/running-qwen3-8-27b-locally/), [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/), [Strata](/blog/local-inference/strata-on-an-rtx-4070/), [Inkling 2 Mini](/blog/local-inference/optimizing-inkling-2-mini-on-an-rtx-4070/), [Qwen4-35B-A3B](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/), [NemoChonk 95B](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/), and [Muse Glimmer 30B](/blog/local-inference/muse-glimmer-30b-on-an-rtx-4070/) locally on consumer hardware, plus side-by-sides on [Strata vs llama.cpp quality](/blog/local-inference/strata-vs-llama-cpp/) and [Unsloth Dynamic vs GSQ-RCO quants](/blog/local-inference/unsloth-dynamic-vs-gsq-quants/). Each post has its own failure modes and tuning logs, yet the same lessons keep showing up: check your RAM speed first, pin threads to P-cores, quantize the KV cache, and don't trust the default desktop power profile.

Rather than re-discovering the same flags in every new model write-up, I wanted one master reference I could link back to. If you're hitting a throughput wall, setting up a workstation from scratch, or trying to figure out what a specific knob actually changes, start here.

The scope is wide, though my measurements come from one machine: {% device "yeti" %}, my main homelab node with an RTX 4070, an Intel i5-12600K, DDR5 memory (upgraded from 32 GB to 64 GB mid-year), CachyOS Linux, CUDA, and source builds of llama.cpp alongside model-specific runtimes like [Strata](/blog/local-inference/strata-on-an-rtx-4070/), [PolyStrata](https://github.com/simplexai-labs/PolyStrata), and my [MegaChonk](https://github.com/carteakey/megachonk) fork of chonk.cpp. Because my RAM capacity changed during the project, the [L3MS dashboard](https://github.com/carteakey/l3ms) records the exact hardware snapshot for each run instead of pretending every result came from a fixed box. The Apple Silicon, AMD, and multi-GPU sections are here as starting points, though I haven't tested those setups myself.

When I share a throughput number or memory ceiling, I measured it on this node. Where I'm describing upstream llama.cpp behavior or an untested lead, I'll say so plainly.

{% callout "note", "How to read the claims in this guide" %}
- **Tested here** means I measured it on the RTX 4070 node. The exact command and available run metadata live in the [L3MS dashboard](https://github.com/carteakey/l3ms).
- **Upstream behavior** means it comes from current llama.cpp (or the named project's) documentation and source, last checked on December 24, 2026 against llama.cpp master (the latest release then was v1.2.0, from December 16).
- **Needs testing** (or "untested here") means it is a useful lead, not a recommendation.
{% endcallout %}

## 1. TL;DR: Start Here

- Build llama.cpp from source when you want full flag control and portable performance. Most of this guide assumes you have direct access to `llama-server` flags.
- If a custom "overfit" engine exists for your exact model and GPU, test it alongside llama.cpp. With every routing shortcut off, [Strata](/blog/local-inference/strata-vs-llama-cpp/) runs 1.6 to 2.3x faster than llama.cpp on the same file on my RTX 4070, and over 3x with my full setup (a 3-bit quant, DFlash 2 and elastic KV). The often-quoted 27 to 75 tok/s jump on [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/) compares complete serving setups with different quants, not one engine swap.
- Don't expect one engine to win everywhere. I run one engine per model family, each pinned to its own version, behind a single llama-swap router ([§5.5](#5-5-running-more-than-one-engine)). On NemoChonk 95B, Strata and llama.cpp landed within 0.98 to 1.26x of each other on the same shards.
- On an offloaded MoE in mainline llama.cpp, try the new GPU expert cache (`--moe-cache-mib` or `--moe-cache-fit`) before reaching for a fork. On Qwen4-35B-A3B, a 7 GiB GPU cache plus MTP reached 72.3 tok/s sampled, against 49.7 tok/s with the experts streaming from DDR5.
- On a 12 GB MoE card, every gigabyte a drafter uses comes out of the expert cache. A smaller DFlash 2 drafter with lower acceptance nearly doubled Qwen4's decode because it freed VRAM for experts ([§19.5](#19-5-choosing-a-speculation-type)).
- 3-bit GSQ-RCO quants (ISTA-DASLab) are now my daily quants on Qwen4, Inkling 2 Mini and Muse Glimmer. Compare quants by file size, not by the bit name on the file.
- Gate every speedup on quality. I score each engine refresh, quant swap or KV change with teacher-forced top-1 agreement and next-token accuracy against llama.cpp f16 KV on the same GGUF before it serves ([§3.1](#3-1-quality-gate-before-speed)).
- Lock the GPU core clock as well as the power limit. A power cap alone barely changed decode power on my card; `-lgc 210,2400` with a 150 W cap kept about 99% of decode at much lower peak power ([§6.5](#6-5-gpu-power-and-clock-limits)).
- Use LM Studio when you want a desktop GUI, easy model browsing, and a local OpenAI-compatible server with JIT loading and idle eviction.
- Evaluate vLLM when you need multi-user serving and continuous batching on datacenter GPUs.
- On Apple Silicon, compare llama.cpp Metal with mlx; unified memory changes the sizing math completely.
- If token generation is unexpectedly slow on an MoE model, check your RAM clock before touching any software flags. Enabling XMP brought my machine back from roughly one-third speed.
- When you hit VRAM limits, drop `--parallel` to a single slot, quantize the KV cache (symmetric q8_0 or asymmetric K8V4), trim context to what you actually use, and let `--fit` place the remaining layers.
- When a model ships with Per-Layer Embeddings (PLE) like Qwen3.8-Flash-Next or Qwen4-35B-A3B, never force the PLE table into RAM. Keep the default `--load-mode auto` (mmap) or use llama.cpp's lazy loading so the giant lookup table streams from NVMe SSD instead of evicting active MoE experts from system RAM.
- For MTP speculative decoding, benchmark draft acceptance and KV cache precision under your real sampling parameters. Greedy decoding (`temp = 0`) flatters draft acceptance and can trigger `<think>` repetition loops on reasoning models.
- For coding agents, measure time to first token, prompt processing, decode speed, prompt-cache reuse, and full tool-call loop latency together.

### 1.1 Where to Jump In

This is a workbench reference, not a linear tutorial. Jump straight to the part that matches your problem:

- Slow MoE generation: check [the 3-tier memory hierarchy and RAM speed](#6-1-the-memory-hierarchy-the-most-important-mental-model), then [layer placement and dynamic expert caching](#10-layer-placement-and-expert-caching-the-core-optimization-for-moe), and [P-core thread pinning](#14-3-taskset-p-core-pinning-linux).
- A model that won't load or crashes mid-session: start with [`--fit` placement](#10-4-fit-automatic-placement), [context and KV cache sizing](#11-context-linear-attention-and-kv-cache), and the [known OOM and TG variability table](#known-tg-variability-and-crash-root-causes).
- A model with a huge PLE table (like Qwen3.8-Flash-Next) thrashing RAM: see [the load-mode PLE exception](#15-1-load-mode-and-the-critical-ple-exception) and [3-tier NVMe streaming](#6-1-the-memory-hierarchy-the-most-important-mental-model).
- Vision failing at load or on the first image: go to [Vision / Multimodal](#20-vision-multimodal-mmproj). The projector needs its own VRAM headroom (or a CPU offload path) and a large enough micro-batch.
- MTP speculation that isn't faster than plain decoding: check [target vs draft KV precision](#19-2-target-and-draft-kv-cache-precision), [rejection spirals on offloaded MoEs](#19-1-mtp-drafting-configuration-flags), and [Thinking Mode sampling](#13-1-temp-greedy-decoding-vs-thinking-mode-sampling).
- Coding agents that feel sluggish despite fast decode: measure the full inspect-and-edit loop in [Coding Workloads](#18-coding-workloads-what-to-measure).
- Pushing a flagship MoE past llama.cpp's layer-offload ceiling: read [Dynamic Per-Expert Caching](#10-5-static-placement-vs-dynamic-per-expert-caching) and [Custom Inference Engines & Specialized Forks](#22-custom-inference-engines-and-specialized-forks-strata-ik-llama-cpp).
- Deciding whether a second engine is worth the upkeep: read [Running More Than One Engine](#5-5-running-more-than-one-engine) and check the [optimization matrix](#2-1-optimization-matrix) for what each lever did on each model I serve.
- A faster setup you're not sure you can trust: run the [quality gate](#3-1-quality-gate-before-speed) before it serves.
- More than one GPU: read the [Multi-GPU Primer](#21-multi-gpu-primer) before guessing tensor split ratios.
- LM Studio or Ollama users: the [hardware](#6-hardware), [OS tuning](#7-os-choice-and-kernel-tuning), and [security](#23-security-notes) sections still apply directly, even where CLI flags don't.

### 1.2 Start with the Symptom

| Symptom | Check first | Then change |
| --- | --- | --- |
| Model fails to load or dies late in a session | Free VRAM and real serving context | Drop slots to 1, quantize KV (`q8_0` or `K8V4`), raise `--fit-target` headroom, then tune [placement](#10-layer-placement-and-expert-caching-the-core-optimization-for-moe) |
| Prompt processing is slow | Prefill speed with a realistic prompt | Sweep [`--ubatch-size`](#12-2-ubatch-size-ub-physical-micro-batch); verify GPU offload and Flash Attention |
| Token generation is slow | Decode speed, RAM MT/s, CPU frequency | Fix XMP and OS power state, then compare [placement / expert caching](#10-layer-placement-and-expert-caching-the-core-optimization-for-moe) and [P-core pinning](#14-3-taskset-p-core-pinning-linux) |
| Speculation adds no speed | Draft acceptance, expert-cache hit rate, and end-to-end loop time | Check whether the drafter is [evicting experts](#19-5-choosing-a-speculation-type), cap `--spec-draft-n-max` (2 on offloaded MoEs), raise `--spec-draft-p-min` only if the drafter tolerates it, or check [KV precision](#19-2-target-and-draft-kv-cache-precision) and [PLE quantization](#15-1-load-mode-and-the-critical-ple-exception) |
| Reasoning model loops inside `<think>` | Sampling temperature and penalties | Switch from greedy (`temp 0`) to [official Thinking Mode sampling](#13-1-temp-greedy-decoding-vs-thinking-mode-sampling) (`temp 1.0, top-p 0.95, top-k 20`) |
| Reasoning model cuts its thinking short | Thinking-budget caps copied from another profile | Remove the token cap and let the model pace itself from `reasoning_effort` ([§13.6](#13-6-thinking-budgets-and-reasoning-effort)) |
| Decode is ~15 tok/s low after a cold boot | PCIe link generation at engine start | Warm the link before the engine probes it and pin the PCIe split ([§24](#24-diagnostic-checklist)) |
| A faster setup "feels dumber" | Teacher-forced agreement against a reference | Run the [quality gate](#3-1-quality-gate-before-speed) and turn routing shortcuts off |
| Two GPUs are slower than one | Split mode and PCIe interconnect | Start with [layer mode](#21-multi-gpu-primer); treat tensor mode as experimental |

### 1.3 Safe Starting Profiles

These are the conservative starting profiles I use on my single-user node before doing model-specific sweeps.

{% wide %}
| Workload | `--fit-target` | Context | KV cache | `--parallel` | Batch / ubatch |
| --- | ---: | ---: | --- | ---: | ---: |
| Text, 12 GB VRAM (standard) | 512 MiB | 64k | `q8_0` / `q8_0` | 1 | 1024 / 512 |
| Text, 12 GB VRAM (long-context MoE / hybrid) | 512 MiB | 128k–262k | `q8_0` / `q4_0` (`K8V4`) | 1 | 1024 / 512 |
| Text, 24 GB VRAM | 512–768 MiB | 128k | `q8_0` / `q8_0` | 1–2 | 1024 / 512 |
| Vision, 12 GB VRAM (GPU mmproj) | 2048 MiB to start (I now run 512–1536) | 64k | `q8_0` / `q8_0` | 1 | 1024 / 512 |
| MTP speculative decoding | 512+ MiB | 64k–128k | Benchmark per model | 1 | 1024 / 512 |
{% endwide %}

Upstream's default `--fit-target` is 1024 MiB per device. My text profiles run tighter at 512 MiB, which has held up on long sessions on this card; start at the default if you haven't tested yours.

{% callout "warning", "Avoid the classic 12 GB failure modes" %}
I always leave at least 512 MiB of `--fit-target` headroom so CUDA's VMM pool can grow as context fills, exclude E-cores on hybrid Intel CPUs, never load an external PLE table fully into RAM, and test `GGML_CUDA_GRAPH_OPT` on long sessions before trusting it.
{% endcallout %}

## 2. Optimization Priority Checklist

Here's the order I work through on my node, ranked by how much throughput or stability each step actually buys.

{% wide %}
| # | Action | Measured impact / reason | Section |
| ---: | --- | --- | ---: |
| 1 | **Enable rated XMP / EXPO memory profile in BIOS** | Restored MoE decode from roughly one-third speed back to baseline | §6.1 |
| 2 | **Evaluate a model-specific engine (e.g. Strata, PolyStrata) for giant MoEs** | With strict routing, Strata ran 1.6–2.3x faster than llama.cpp on the same file (over 3x with my full setup); on NemoChonk the two engines were within 0.98–1.26x | §5.5, §10.5, §22 |
| 3 | **Gate every speedup on teacher-forced quality** | Caught two routing shortcuts (+32% and +44% decode on Qwen3.8) that cost top-1 agreement against llama.cpp f16 or agent-task quality | §3.1, §22.3 |
| 4 | **Turn on llama.cpp's GPU expert cache for offloaded MoEs** | `--moe-cache-mib` plus MTP took Qwen4 to 72.3 tok/s against 49.7 with CPU experts; NemoChonk went from 6–10 to 19 tok/s | §10.5 |
| 5 | **Use a matched speculative drafter (MTP, DFlash 2, DSpark)** | 2.0x on GPU-resident Gemma 4 12B; DFlash 2 plus a 3-bit quant took Qwen4 from 117.8 to 218.2 tok/s sampled | §19 |
| 6 | **Count the drafter's VRAM against the expert cache** | On Qwen4, a 569 MiB DFlash 2 drafter at 67.9% acceptance beat a 1,956 MiB MTP layer at 78.1%; on Inkling Q4 (PolyStrata and Strata) and NemoChonk, no drafter beat running without one | §19.5 |
| 7 | **Keep PLE tables uncompressed (`Q8_0`) on NVMe** | Costs zero VRAM/RAM and lifted Strata decode by +31.7% (56.8 to 74.8 tok/s) via higher draft acceptance | §6.1, §15.1 |
| 8 | **Prefer QAT, GSQ-RCO or Dynamic GGUF low-bit quants over plain PTQ, sized by file size** | Gemma 4 QAT Q4 matched near-Q8 quality while fitting 12 GB VRAM; Qwen4 GSQ-RCO IQ3_XXS matched UD-Q4_K_XL on next-token accuracy (68.05% vs 67.96%) | §9.3, §9.4 |
| 9 | **Run Linux, or switch Windows to High/Ultimate Performance** | Linux ran 15–20% faster than the Windows setup I compared on the same hardware | §7 |
| 10 | **Replace `power-profiles-daemon` with `tuned-ppd` on Linux** | Eliminated an intermittent 20–30% boot-to-boot decode drop on Intel HWP | §7.4 |
| 11 | **Build `llama.cpp` from source and keep a known-good binary** | Captures new fused CUDA kernels and NVMe prefetching while allowing clean A/B tests | §8.2, §17.4 |
| 12 | **Let `--fit` probe placement before hardcoding `-ngl` / `-ot`** | Accounts for KV cache and `mmproj` within your VRAM headroom target; passing `-ngl` switches off its layer placement | §10.4 |
| 13 | **Quantize KV cache (`q8_0/q8_0` or asymmetric `K8V4`)** | Frees 2–4 GB of VRAM at 64k–128k context so more layers or experts stay on the GPU | §11.2 |
| 14 | **Benchmark target and draft KV precision together for MTP** | Target `q8_0` drove Gemma 4 draft acceptance near zero; `f16` kept it above 70% (100.6 tok/s with MTP in June). Judge by decode speed, not acceptance alone | §19.2 |
| 15 | **Use official Thinking Mode sampling (`temp 1.0`) on reasoning models** | Prevents `<think>` repetition loops at a ~4.9% decode cost vs greedy (`temp 0`) | §13.1 |
| 16 | **Set `--parallel 1` on a single-user server** | Reclaimed over half a gigabyte on gpt-oss-120b on an older build; upstream now defaults to 4 slots sharing one KV pool | §11.3 |
| 17 | **Pin threads to P-cores with `taskset -c` on hybrid Intel CPUs** | Keeping E-cores out of the thread pool improved MoE decode by 20–30% | §14.3 |
| 18 | **Enable Flash Attention (`--flash-attn on`)** | Cuts attention memory traffic and makes 64k–262k context practical on 12 GB | §11.4 |
| 19 | **Use `--load-mode none` on standard hybrid MoEs that fit in RAM, but NEVER on PLE models** | Removes cold page-fault jitter for RAM-resident experts; fatal if a giant PLE table is present | §15.1 |
| 20 | **Use `--load-mode mmap+mlock` when ZRAM/swap degrades long sessions** | Pins active model pages in RAM when host memory has enough headroom | §15.2 |
| 21 | **Drop to headless mode or route display through the iGPU** | Reclaims 300–1000 MiB of desktop compositor VRAM on the dedicated GPU | §6.2, §7.4 |
| 22 | **Lock the GPU core clock alongside the power cap** | 150 W plus a 2400 MHz ceiling kept ~99% of stock decode and prefill with 58 W lower peak power | §6.5 |
| 23 | **Sweep `--ubatch-size` against your real prompt shape** | Balances prefill speed against peak VRAM allocation | §12.2 |
| 24 | **A/B test `GGML_CUDA_GRAPH_OPT` on long sessions** | Removing it gained 1.2% greedy and 4.4% sampled on Gemma 4 26B without MTP, but results were mixed with MTP | §17.1 |
{% endwide %}

### 2.1 Optimization Matrix

The checklist ranks levers in general. This matrix shows what each one actually did on the six models I serve today, each on its own engine. A cell is a measured effect, "hurt" with the number when it made things worse, "n/a" when the lever doesn't apply, or "untested".

{% wide %}
| Lever | Qwen4-35B-A3B · Strata | Qwen3.8-Flash-Next · Strata (PolyStrata cut) | Inkling 2 Mini · PolyStrata | NemoChonk 95B · MegaChonk | Gemma 4 26B QAT · llama.cpp | Muse Glimmer 30B · Strata |
| --- | --- | --- | --- | --- | --- | --- |
| **Model-specific engine vs llama.cpp** | Same Q4 quant: 117.8 vs 72.3 (both drafting) | Same quant: 56.1 vs 23.9 | 74.7 vs 68.7 on my patched llama.cpp; 8k prefill 2,036 vs 727 | Tuned Strata 42.4 vs 19.4; first build 0.98–1.26x | Reference engine | Strata + drafter: 51 prose / 78 code vs 37 |
| **GPU expert cache** | llama.cpp 7 GiB cache + MTP: 72.3 vs 49.7 | Strata `ADAPT_FETCH` (keep fetched misses): 55.6 → 70.4, hit rate 46.6% → 67.2% | llama.cpp LRU cache (Unsloth's fork): 44.1 → 52.0 | llama.cpp: 6–10 → 19 | Untested | n/a (dense) |
| **CPU computes some misses** | Untested | Prefill CPU share to 3,072 tokens: pp2k 939 → 1,116 | `--moe-cache-cpu-share 0.70`: 58.2 → 65.8 | CPU/PCIe split: 42 → 49 at 128K | Untested | n/a |
| **Native MTP** | Draft window 3 beat 5 (118.9 vs 117.1) | llama.cpp: 20.7 → 25.3–27.1; on Strata beats DFlash 2 | n/a (no MTP head) | Hurt: 34 vs 40 | June: 69.0 → 100.6; Dec: 73.7 → 82.4 greedy, hurt sampled 73.7 → 66.7 | n/a |
| **Block drafter (DFlash 2 / DSpark)** | DFlash 2 with 3-bit quant: 117.8 → 218.2 sampled | Hurt: DFlash 2 72.4 vs MTP 76.3 | DFlash 2 on IQ3_S: 87.7 → 109.1; DSpark on Q4 hurt (46.8 → 42.9) | DFlash 2: no gain | Untested | 0.93 GB drafter fit; 1.65 GB drafter spilled (5–8) |
| **n-gram / prompt lookup** | Untested | llama.cpp MTP + `ngram-mod`: 30.6 vs 19.8 on a repeated probe, no gain on unique text | On in serving (`--lookup 3`), not isolated | Untested | Untested | Untested |
| **KV quantization** | 256k `k8v4` in ~2.25 GB; same speed as 64k int8 | `k8v4`: 128k in 1.32 GiB, KL ~0.0008 | FP8: ~16.5 KiB/token | `q8_0`; others untested | Hurt MTP: `q8_0` target broke acceptance, so `f16` | `q4_1` fixed slow long chats |
| **Elastic KV** | On (`--kv-grow`), not isolated | `--kv-grow`: 70.7 → 73.5 | `--vram-pool`: 128k → 256k for ~13 MiB | Untested | n/a | Untested |
| **`Q8_0` PLE on NVMe** | 20.3 GB table, 0 VRAM; ~6% lower KLD (Unsloth's eval) | 56.8 → 74.8 (+31.7%) | n/a | n/a | n/a | n/a |
| **3-bit GSQ-RCO / low-bit quant** | IQ3_XXS next-token 68.05% vs Q4 67.96% | UD-IQ2_XS: +11.5 DeepSWE, 4.4 GB less RAM | IQ3_S 96.9 vs Q4 78.6 (both `poly.6`, `--lookup 3`) | n/a: native MXFP4, don't re-quantize | QAT Q4: 69.0 vs 38.5 on UD-Q5_K_XL | IQ3_XXS fits (9.94 GB), 99.7% of original |
| **Routing shortcuts (`STRATA_ROUTE_*`)** | Off, not tested | +32% and +44% decode, both rejected on quality | Tail skip: no change | n/a | n/a | n/a |
| **Free host RAM headroom** | Untested | Hurt: a newer engine holding ~5 GB more RAM ran 30% slower | Untested | Rereading a 40k chat: 199 s short on RAM vs 43 s | Untested | Uses ~4 GB |
| **P-core pinning** | Hurt with E-core helpers: 105.3 vs ~116 | Hurt with E-cores in the pool: 57.7 vs 67.5 | Untested | Untested | Untested | Untested |
| **GPU clock cap (150 W + 2400 MHz)** | Untested | ~99% of stock decode (61.9 vs 62.5) | Untested | Untested | Untested | Untested |
| **Batch / prefill chunk sweep** | Untested | Untested | llama.cpp prefill 184 → ~900 as `-ub` grew to 2048, but that didn't fit beside a 7.5 GiB cache | Untested | Untested | `--prefill-chunk 1024`: ~10% faster long prompts than 512 |
{% endwide %}

Numbers are decode tok/s unless marked, and each cell compares arms inside its own run. Don't compare cells across columns: models, quants, harnesses and dates all differ. Sources: the [Qwen4](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/), [Strata vs llama.cpp](/blog/local-inference/strata-vs-llama-cpp/), [Strata on an RTX 4070](/blog/local-inference/strata-on-an-rtx-4070/), [Unsloth Dynamic vs GSQ-RCO](/blog/local-inference/unsloth-dynamic-vs-gsq-quants/), [Inkling 2 Mini](/blog/local-inference/optimizing-inkling-2-mini-on-an-rtx-4070/), [NemoChonk](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/), [Gemma 4 QAT + MTP](/blog/local-inference/gemma-4-26b-qat-mtp/) and [Muse Glimmer](/blog/local-inference/muse-glimmer-30b-on-an-rtx-4070/) posts, the [GPU clock note](/notes/gpu-longevity-and-clock-capping/), and my L3MS records (September to December 2026). The Qwen3.8 llama.cpp cells used older builds and quants than today's UD-IQ2_XS tier, and the clock-cap cell comes from a Strata run on the October Qwen3.8 tier.

Three patterns show up when you read down the columns. The largest wins come from memory layout (which experts sit in VRAM, and what the drafter and KV cache take from them), not from kernel flags. The same lever flips sign between models: MTP and DFlash 2 each win on one Qwen and lose on the other. And an engine swap pays most when a large share of the experts can live on the GPU, which is why NemoChonk barely moved when the first Strata build replaced llama.cpp.

## 3. What to Measure Before Tuning

Tuning only makes sense when you know which phase is actually holding you back. I check whether I'm bottlenecked on prefill, decode bandwidth, draft acceptance, or memory spill before changing flags.

| Metric | What it tells you | Common bottleneck |
| --- | --- | --- |
| **TTFT** (time to first token) | How long before output starts streaming | Model load, cold prefill, or uncached system prompts |
| **PP** (prompt processing) | How fast the model reads input context (prefill) | Batch/ubatch size, GPU compute kernels, cold SSD page-in |
| **TG** (token generation) | How fast output streams after prefill (decode) | VRAM/DDR5 bandwidth, expert placement, CPU thread pinning |
| **VRAM at load** | Whether weights, KV cache, and `mmproj` fit cleanly | Context length, `--parallel` slots, quant bit-width |
| **VRAM after long sessions** | Whether memory creeps into OOM territory over time | CUDA graph re-capture, VMM pool growth, tight `--fit-target` |
| **RAM bandwidth & spill** | Whether offloaded MoE experts are starving the CPU | Disabled XMP/EXPO, single-channel RAM, or SSD page thrashing |
| **Draft acceptance rate** | Whether speculative decoding is doing useful work | Draft head quality, KV precision mismatch, PLE quantization, or draft length |
| **Expert-cache hit rate** | How many per-token expert lookups land in VRAM on an offloaded MoE | Cache size, drafter and KV VRAM, quant size, routing skew |
| **Quality vs a reference** | Whether a faster setup still predicts the same tokens | Routing shortcuts, aggressive quants, KV precision ([§3.1](#3-1-quality-gate-before-speed)) |
| **Prompt-cache hit rate** | Whether repeated agent context is reused across turns | Cache key drift, prompt prefix changes, or server restarts |
| **Tool-call loop time** | Real wall-clock latency felt in an editor or CLI | TTFT + tool execution + repeated prefill across turns |

Don't optimize from a single short prompt. Short prompts hide KV cache costs, long-context VMM growth, and slot allocations. Always benchmark at the context length you actually serve.

Three habits keep my numbers comparable across runs:

- Discard the warm-up. Decode speed has a cold transient right after load while n-gram pools, expert caches, and OS page tables settle. I throw away the first two or three probes and report steady state; cold page-in converges over the first 5–10 generations after load. Use a unique prefix on each prefill probe, or KV reuse will inflate the result.
- Log the system state with every run. I record the CPU scaling governor, EPP state, RAM speed, free memory, Transparent Huge Pages state, and temperatures. `powersave` alone drops decode ~15–25% against `performance`, so I never compare runs across governors. All four arms of my December Qwen4 IQ3_XXS and DFlash 2 A/B (the 218.2 tok/s run) ran under `powersave`, so compare them with each other, not with runs on `performance`. On the CPU-heavy UD-IQ2_XS Qwen3.8 tier, idle cores under `powersave` cost about 5 tok/s between cache misses.
- Check for SSD spill during decode. With the model loaded and warmed up, diff `/proc/<llama-server-pid>/io` `read_bytes` across a steady generation probe. Near zero (or a few kilobytes per token for SSD-resident PLE tables) is healthy; tens of megabytes per token means hot expert pages are re-faulting from disk and decode will crater. Ignore ZRAM counters here; check physical `/proc/<pid>/io` after several warm-up generations.

### 3.1 Quality Gate Before Speed

Once you tune with long sweeps or coding agents, speed alone becomes dangerous: an optimizer pointed at tok/s will happily turn on every lossy shortcut it finds. So my rule in L3MS is simple: no engine refresh, quant swap, KV change, or `STRATA_*` flag reaches serving on speed alone.

Greedy identity checks don't work for this on hybrid MoEs. My first attempt was a seven-prompt greedy check at `temperature 0`, and the *same* baseline config diverged against itself on 3 or 4 of 7 prompts between runs. Because only part of the model sits in VRAM, which experts run on GPU tensor cores versus CPU AVX2 threads shifts slightly between passes, and the changed floating-point accumulation order is enough to flip near-ties.

What works is teacher forcing: feed both engines the exact same token ids and record what each one predicts next at every position.

- **Reference:** llama.cpp with an `f16` KV cache on the same GGUF, plus one rerun of it for its own noise floor.
- **Candidate:** the new engine, quant or flag, forced along the identical token stream. When it bundles several changes, add one arm per switch with that switch turned off.
- **Corpus:** mine is eight chunks of Rust source and technical docs from L3MS, 4,088 scored positions.
- **Two numbers:** top-1 agreement (did it pick the same #1 token as the reference?) and next-token accuracy (did it predict the real next token in the file?).
- **Pass:** next-token accuracy within the binomial standard error of the reference (about 0.73 points on this corpus), and mean KLD well under 0.013.

The 0.013 yardstick is llama.cpp's own `q8_0` KV cache: against `f16` it agrees on the top-1 token only 95.3% of the time (mean KLD 0.0132), and nobody calls `q8_0` KV broken. So 95% top-1 agreement is not a 5% drop in intelligence. When Strata and llama.cpp f16 disagree, the reference was usually on a coin flip anyway, with a median gap of 0.029 between its top two picks.

| Engine setup (same Qwen4 GSQ-RCO IQ3_XXS GGUF) | Top-1 vs llama.cpp f16 | Outside reference top-5 | Next-token accuracy |
| --- | ---: | ---: | ---: |
| llama.cpp `f16` KV (reference) | 100.00% | - | 68.05% |
| Strata 0.1.81 + 0-ULP + calibrated STRP | 95.33% | 4 / 4,088 | 67.76% |

The gate has cost me real speed, which is the point:

- `STRATA_ROUTE_TAIL_SKIP=6` and `=7` gave +32% decode on Qwen3.8-Flash-Next but dropped top-1 agreement from 93.6% to 91.6% and 91.9%, well past noise.
- `STRATA_ROUTE_PRIOR=1.5` gave +44% (102 tok/s on Qwen3.8), and I left it off after reading what it does and seeing upstream's own agent-task average fall from 5.6 to 4.5 out of 10. Upstream later made it opt-in again after long-session repetition loops were reported.
- `qwen4_fast` at 260.6 tok/s sampled beat my served Strata, but its bundled `IQ4_NL` PLE table scored 0.0175 KLD (over my 0.013 ceiling) and it caps at 64k context, so it stayed unpromoted.

Many "Strata feels dumber" reports in community threads trace back to the routing shortcuts above or to Strata's ultra-low-bit Compact preset packs, not to the engine on a standard quant. Where no same-quant llama.cpp reference exists (Inkling 2 Mini on PolyStrata), I use the currently served build with full-vocabulary logits as the reference. One Rust corpus doesn't cover every reasoning or tool-calling case, so before a model becomes my daily driver it also runs end-to-end tasks: tool calls, 32k and 128k needle recall, and prose drafts. Gate heavy arms on free RAM too: back-to-back pinned Strata runs next to a memory-mapped `llama-perplexity` hung my machine twice.

## 4. Glossary

| Term | Definition |
| --- | --- |
| **GGUF** | The binary file format `llama.cpp` uses to store quantized weights, architecture metadata, and the tokenizer in a single file (or shard set). |
| **Quantization** | Lowering weight precision (e.g. FP16 to 4-bit) to shrink memory footprint and reduce bandwidth traffic per token. |
| **GSQ-RCO** | ISTA-DASLab's calibrated low-bit quantization recipe, published as standard IQ-type GGUFs (`IQ2_XS`, `IQ3_XXS`, `IQ3_S`) that load in mainline llama.cpp and Strata. |
| **`MXFP4_MOE`** | A GGUF layout with routed experts in 4-bit MXFP4 (17 bytes per 32 weights) and the rest at higher precision; NemoChonk's native release uses it with a `Q8_0` trunk. |
| **QAT (Quantization-Aware Training)** | Training or fine-tuning with simulated quantization noise in the loop so weights adapt to low-bit rounding before export. |
| **MTP (Multi-Token Prediction)** | Speculative decoding using a built-in or companion draft head trained to propose multiple future tokens that the target model verifies in one forward pass. |
| **DFlash 2** | A block-diffusion draft model that proposes up to an 8-token block per step in parallel, released per target model (Qwen4, Inkling 2 Mini, Muse Glimmer and others). |
| **DSpark** | The block drafter shipped for Inkling 2 Mini (`--spec-type draft-dspark` in llama.cpp), later replaced by DFlash 2 in Strata. |
| **PLE (Per-Layer Embeddings)** | A large external lookup table (`per_layer_token_embd.weight`, used in models like Qwen3.8-Flash-Next and Qwen4-35B-A3B) that injects high-dimensional n-gram token representations into every layer while reading only a few kilobytes per token. |
| **Gated-DeltaNet (Linear Attention)** | A recurrent state-space-style attention layer that keeps a fixed-size state instead of a growing per-token KV cache, drastically shrinking long-context VRAM use when interleaved with full attention. |
| **PP / Prompt Processing** | Tokens per second while reading the input prompt (the compute-bound prefill phase). |
| **TG / Token Generation** | Tokens per second while streaming the response (the bandwidth-bound autoregressive decode phase). |
| **TTFT (time to first token)** | The delay between sending a request and the first streamed token; dominated by model load and prefill. |
| **KV Cache** | The VRAM buffer storing attention Key and Value tensors for prior tokens in the session. Grows linearly with context length on full-attention layers. |
| **K8V4** | Shorthand for an 8-bit key / 4-bit value KV cache (`-ctk q8_0 -ctv q4_0` in llama.cpp, `--kv k8v4` in Strata). |
| **`f8_e4m3`** | An FP8 KV cache type (4 exponent bits, 3 mantissa bits) in llama.cpp since v1.0.0. |
| **Elastic KV** | Mapping KV pages on demand instead of reserving the whole context at startup, so unused KV VRAM can hold experts (Strata `--kv-grow`, PolyStrata `--vram-pool`). |
| **Context Window** | The maximum combined input and output tokens a server slot can hold, which sets the upper bound on KV cache memory. |
| **Dense Model** | A standard transformer where every parameter activates on every token. Needs to fit entirely in VRAM for fast generation. |
| **MoE / Mixture of Experts** | A sparse architecture where each token routes through only a small fraction of total expert weights (e.g. 10 of 512 experts per layer), making hybrid VRAM + RAM execution practical. |
| **Expert cache / hit rate** | VRAM that holds individual hot MoE experts from any layer; the hit rate is the share of per-token expert lookups served from VRAM instead of RAM or PCIe. |
| **Active Parameters** | The subset of weights read and computed for a single token. Decode speed follows the active parameter path and where those weights live in memory. |
| **Perplexity (PPL)** | A statistical measure of model surprise on a reference text corpus. Good for catching broken quants, though blind to subtle answer flips. |
| **KLD / KL Divergence** | The distributional distance between a quantized model's next-token probabilities and the unquantized reference model on identical prompts. |
| **Top-1 agreement** | How often a candidate picks the same most-likely token as a reference model when both are fed identical text. Measures sameness, not correctness. |
| **Next-token accuracy** | How often a model's most-likely token is the actual next token of the test text. Measures correctness against the text itself. |
| **`llama-bench`** | The synthetic CLI benchmark included with `llama.cpp` for isolated PP and TG sweeps. |
| **`llama-fit-params`** | A dry-run utility that probes free VRAM and prints deterministic `-ngl` and `-ot` placement flags without starting the server. |
| **`-ngl` / `--n-gpu-layers`** | The number of transformer blocks offloaded to GPU VRAM. |
| **`-ot` / `--override-tensor`** | A regex-based rule for routing specific tensor families (such as routed MoE experts or PLE tables) to the CPU or GPU. |
| **XMP / EXPO** | Intel and AMD BIOS memory profiles that run DDR4/DDR5 RAM at its rated speed instead of the slow JEDEC fallback clock. |

## 5. The Inference Landscape

### 5.1 Why Run Locally?

- Prompts, private codebases, and local notes never leave hardware I control.
- There's no per-token bill once the machine is running.
- I can pick any checkpoint, quant, context window, and sampling setup the hardware will tolerate without an API changing underneath my workflow.
- Everything keeps working offline.
- I can run controlled benchmarks and swap runtimes while holding the hardware constant.

### 5.2 Cloud vs Local: Honest Tradeoffs

| Dimension | Hosted API | Rented Cloud GPU | Local Workstation |
| --- | --- | --- | --- |
| Setup time | Minutes | Hours | Hours to days |
| Model ceiling | Frontier proprietary models, plus open-weight models too big for a desktop | Limited by rented VRAM | Limited by the hardware you own |
| Ongoing cost | Per token or monthly seat | Per GPU-hour plus storage | Electricity under load |
| Data privacy | Provider processes every prompt | You control the container | Prompts stay on your LAN |
| Upfront hardware | None | None | Consumer GPU + fast system RAM |

I use both every day. Hosted APIs are still better for frontier architectural tasks, while local models on {% device "yeti" %} handle private repo indexing, routine coding loops, classification, and experiments without a meter running.

Small, self-contained jobs are the easiest place to start locally: a shell command, a SQL query, a commit message. You can check the answer at a glance, and it costs little to retry.

You can also try an open-weight model through a hosted API such as [OpenRouter](https://openrouter.ai/) before buying hardware for it. Your prompts go to a provider, and the hosted version may use a different quant from the one you'd run at home, so treat it as a test of the model and not of your setup.

### 5.3 Local Inference Tools & Custom Engines

Before touching flags, pick the runtime that matches your job. Most of this guide focuses on llama.cpp because it's the universal reference runtime across hardware backends. Recently, though, a second category has emerged: model-specific ("overfit") inference engines like [Strata](/blog/local-inference/strata-on-an-rtx-4070/) that drop multi-vendor abstractions to squeeze maximum speed out of a single model family on a single GPU architecture (a trend I wrote about in [The Rise of Overfit Inference Engines](/blog/local-inference/the-rise-of-overfit-inference-engines/)).

{% wide %}
| Tool | Best for | Tradeoffs & notes |
| --- | --- | --- |
| **`llama.cpp`** | Universal hardware/model support, full flag control, rock-solid server, and the reference for quality checks | Build from source. Now has a GPU expert cache (`--moe-cache-mib`), but on my card it still trails model-specific engines on the MoEs where most experts can be cached |
| **Custom / Overfit Engines ([Strata](/blog/local-inference/strata-on-an-rtx-4070/), PolyStrata, chonk.cpp, `ninfer`, `ds4`)** | Maximum single-GPU speed on specific model families (e.g. Qwen4-35B-A3B, Qwen3.8-Flash-Next, Inkling 2 Mini) | Purpose-built features like per-expert VRAM caching, elastic KV and matched drafters; narrower model support, fast-moving code, and env vars that can change routing |
| **`ik_llama.cpp`** | Advanced CPU / hybrid MoE kernels and frontier `IQ_K` quants | Fork-specific quant formats and flags that don't merge back to mainline `llama.cpp`; only CPU (AVX2+/NEON) and CUDA (Turing+) are fully supported |
| **LM Studio** | Desktop GUI, model discovery, and clean headless/server UX | Wraps `llama.cpp` (and MLX on Apple Silicon). JIT loading is on by default with a 60-minute idle TTL and auto-evict to one JIT model; headless via `llmster` (`lms daemon up`) or `lms server start`. Fewer low-level placement knobs |
| **Ollama** | Quick Docker/CLI setup and simple model lifecycle | Runs GGUF through `llama.cpp` (plus an MLX engine on Apple Silicon). Exposes Flash Attention, one KV cache type for both K and V, context length, keep-alive and parallel slots, but none of the placement, asymmetric KV, draft-cache or expert-cache controls in §10–§19 |
| **`vLLM`** | Multi-user production serving and continuous batching | Built for models that mostly fit in VRAM. Has static CPU weight offload (`cpu_offload_gb`) and experimental GGUF loading, but no NVMe or dynamic per-expert offload |
| **`exllamav3`** (`exllamav2` is archived) | Fast CUDA inference on models that fit in VRAM | CUDA-focused. v3 adds tensor and expert parallelism and CPU offload for large MoEs; development moved there from v2 |
| **`mlx` / `mlx-lm`** | Apple Silicon Macs | Native unified-memory framework on macOS; LM Studio and Ollama both ship MLX engines now. Worth benchmarking alongside `llama.cpp` Metal |
{% endwide %}

### 5.4 Backends Within `llama.cpp`

{% wide %}
| Backend | CMake build flag | Best for |
| --- | --- | --- |
| **CUDA** | `-DGGML_CUDA=ON` | NVIDIA GPUs; highest performance and broadest kernel coverage |
| **HIP / ROCm** | `-DGGML_HIP=ON` | AMD GPUs via the ROCm stack |
| **Vulkan** | `-DGGML_VULKAN=ON` | Cross-vendor GPU fallback (AMD, Intel Arc, and NVIDIA) |
| **Metal** | *(enabled by default on macOS)* | Apple Silicon unified memory |
| **SYCL** | `-DGGML_SYCL=ON` | Intel Arc, Data Center Max, and integrated GPUs |
| **CPU-only** | *(no GPU flag)* | Pure CPU execution, debugging, or small models |
| **RPC** | `-DGGML_RPC=ON` | Experimental distributed multi-node inference |
{% endwide %}

{% callout "note", "CUDA-first perspective" %}
This guide assumes a CUDA build on Linux. Where behavior differs on Vulkan or CPU-only builds, I've marked it with `[Vulkan]` or `[CPU]`. You can also compile multiple backends as runtime plugins with `-DGGML_BACKEND_DL=ON`, though for a single NVIDIA box I prefer a static CUDA build with fewer moving parts.
{% endcallout %}

### 5.5 Running More Than One Engine

When I say I run several engines, I don't mean several big engines on the GPU at once. A 12 GB card holds one large model at a time. I mean one engine per model family, each pinned to its own version in its own directory, all behind one [llama-swap](#16-3-running-multiple-engines-behind-one-port-with-llama-swap) router that stops one and starts the next on the same card. Small CPU utilities (an embedding model, a 2B decision model and a TTS model) stay co-resident on the E-cores with the GPU hidden from them, so they never evict the GPU model.

| Model | Role | Engine |
| --- | --- | --- |
| [Qwen4-35B-A3B](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/) | Daily driver, loaded at startup | Strata (engine 0.1.89) |
| [Qwen3.8-Flash-Next](/blog/local-inference/strata-on-an-rtx-4070/) | Hardest one-shot reasoning | Strata 0.1.66 from my lean PolyStrata cut |
| [Gemma 4 26B QAT](/blog/local-inference/gemma-4-26b-qat-mtp/) | Reading images, fast general chat | Mainline `llama-server` |
| [Inkling 2 Mini](/blog/local-inference/optimizing-inkling-2-mini-on-an-rtx-4070/) | Prose, second opinions | PolyStrata (`strata-poly`) |
| [NemoChonk 95B](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/) | 128K second opinion | MegaChonk, my chonk.cpp fork |
| [Muse Glimmer 30B](/blog/local-inference/muse-glimmer-30b-on-an-rtx-4070/) | Optional dense second opinion | Strata (Glimmer build) |

Why not one engine for everything?

- **Engine choice matters for some models and not others.** In my December records, Strata led llama.cpp by 2.9 to 3.3x on the Qwen4 and Qwen3.8 serving tiers, where it keeps most experts in VRAM (the Qwen4 ratio also mixes in a quant difference). On NemoChonk, with byte-identical shards, the first Strata build landed at 0.98 to 1.26x of llama.cpp, because only 1,736 of 14,336 experts fit in VRAM on either engine. And on Qwen4, the tier (quant plus drafter) moved decode more than the engine did: 122.1 tok/s greedy on the older Q4 tier against 240.5 on the current one, both on Strata.
- **One engine build can't serve every model well.** A newer Strata (0.1.81) ran Qwen3.8 about 30% slower on decode than my pinned 0.1.66 in a host-memory-bound A/B, apparently because it holds about 5 GB more host RAM, while the same release line moved Qwen4 forward. PolyStrata's core is still Strata 0.2.20, so it can't carry the later Strata kernels for Qwen3.8. Inkling stays on PolyStrata anyway, because upstream's own `strata-inkling` measured 46.8 tok/s against 71.9 for `strata-poly` on the same Q4 file.
- **A shared binary moves several tiers at once.** My Gemma, decision and embedding profiles all point at one llama.cpp master symlink, so refreshing it moves all of them together. That's an open issue in L3MS, and the fix is the same pattern: one pinned build per tier.
- **llama.cpp stays in the lineup** as the reference for the [quality gate](#3-1-quality-gate-before-speed), and it serves Gemma 4 directly. In December I retired my separate llama.cpp serving profiles for Qwen4 and Qwen3.8: they were slower and I wasn't falling back to them.

What it costs:

- **Cold starts.** A Strata boot on Qwen3.8 loads about 40 GiB at roughly 0.64 GiB/s, so 60 to 90 seconds. The first NemoChonk Strata build took 158.65 s to start; MegaChonk now starts in about 30 s.
- **Slower decode right after a swap.** Qwen4 wrote about 25% slower on the first pass after a model switch in one run, on two engine versions. A plain restart was fine, and I still don't know the cause.
- **Router reload races.** `kill -HUP` can start the new preload before the old server releases its port, so I restart the service instead (§16.3).
- **Orphaned engines.** An engine left running outside the router still holds VRAM, and the next one fits fewer experts. Check `nvidia-smi` before blaming the new engine.
- **More to pin and patch.** Each engine has its own build, its own carry-forward patches (my Strata cuts still carry an external `Q8_0` PLE shard exemption and a PCIe ASPM warmup), and its own quality gate after every refresh.

## 6. Hardware

### 6.1 The Memory Hierarchy: The Most Important Mental Model

Autoregressive token generation is limited by how fast the runtime can stream active weights through the memory hierarchy. Here's what the bandwidth cliff looks like across a workstation:

```text
GPU VRAM (on-die GDDR6X / GDDR7)    ~500–1,000+ GB/s   (RTX 4070: 504 GB/s)
Apple Silicon Unified Memory        ~200–800 GB/s      (M-series Pro / Max / Ultra)
System RAM (dual-channel DDR5)       ~60–95 GB/s       (DDR5-5800/6000: ~90 GB/s theoretical)
PCIe 4.0 x16 interconnect            ~25–32 GB/s       (host-to-device transfer ceiling)
NVMe Gen4 SSD (via OS mmap)           ~5–7 GB/s        (viable ONLY for sparse KB-per-token lookups)
SATA SSD / HDD                      ~0.5–3 GB/s        (unusable for active inference traffic)
```

Those are theoretical tiers. When I measured my own box with the GPU idle, the real ceilings came in lower:

| Subsystem (yeti) | Theoretical | Measured |
| --- | ---: | ---: |
| RTX 4070 VRAM copy | 504 GB/s | 455.8 GB/s |
| Pinned PCIe Gen4 host-to-device | ~32 GB/s | 25.0 GB/s |
| DDR5 read (12 threads) | ~75–90 GB/s | 60.0 GB/s |
| FP16 GEMM compute | - | 60.5 TFLOPS |

Use the measured numbers for decode-ceiling math: bytes read per token divided by the bandwidth of the tier they come from. Inkling 2 Mini reads 3.92 GB per token across its 48 layer visits, so even with all of it in VRAM and zero overhead, 455.8 GB/s caps plain decode at about 114 tok/s at 4k context (74 at 128k). Add the expert misses coming off DDR5 and real launch overhead, and the practical 12 GB ceiling lands around 83 to 95 tok/s. Several of my recent rows also ran at stock DDR5-5200 rather than the DDR5-5800 overclock, which is another reason to log RAM speed with every run.

How an architecture maps onto those tiers shapes your entire tuning strategy:

| Architecture class | Active memory tiers | How weights are placed |
| --- | --- | --- |
| **Dense models** (e.g. [Qwen3.8-27B](/blog/local-inference/running-qwen3-8-27b-locally/)) | **1-tier (VRAM)** | Every token reads all weights. Must fit in VRAM for full speed; spilling to RAM causes a steep decode drop. |
| **Standard MoE** (e.g. [Qwen3.6-35B-A3B](/blog/local-inference/running-qwen3-6-35b-a3b-locally/), [gpt-oss-120b](/blog/local-inference/optimizing-gpt-oss-120b-local-inference/)) | **2-tier (VRAM + DDR5 RAM)** | Attention and shared weights stay in VRAM; sparse routed experts stream from dual-channel system RAM. |
| **MoE + Per-Layer Embeddings** (e.g. [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/), [Qwen4-35B-A3B](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/)) | **3-tier (VRAM + DDR5 RAM + NVMe SSD)** | Attention, KV cache, and hot experts live in VRAM; remaining routed experts live in DDR5 RAM; the giant PLE lookup table streams from NVMe via mmap or direct I/O (~5 KB/token). |

Why does a 3-tier layout work for PLE models when SSD offloading normally ruins LLM speed? Because the Per-Layer Embedding table (`per_layer_token_embd.weight`) is a sparse n-gram lookup table rather than a dense matrix multiply. Each token only faults in its own row (a few kilobytes of data), which an NVMe SSD serves in microseconds while leaving system RAM completely free for active MoE experts.

{% callout "warning", "Check your RAM clock before touching a single flag" %}
When my system RAM silently reset from its XMP profile to the base JEDEC clock, MoE token generation dropped to roughly one-third of normal speed. Don't read that recovery as a normal XMP overclock uplift; read it as fixing a hardware fault condition before wasting hours chasing llama.cpp flags.
{% endcallout %}

Verify that your RAM is running at its rated speed right now:

```bash
sudo dmidecode -t memory | grep -E "Speed|Configured"
# "Configured Memory Speed" must match your XMP/EXPO profile speed.
# If it doesn't, enable XMP/EXPO in BIOS.
```

### 6.2 GPU and VRAM Sizing

VRAM is your primary inference resource. Every megabyte you save on desktop overhead or KV caches translates into more layers or more hot experts living on the GPU.

| VRAM tier | Dense model sweet spot | Hybrid MoE / 3-tier sweet spot |
| --- | --- | --- |
| **8 GB** | 7B–14B Q4 | 30B–35B MoE (e.g. Qwen3.6-35B-A3B) with RAM offload |
| **12 GB** | 14B Q4; 27B–30B only at IQ3 (e.g. Qwen3.8-27B UD-IQ3_XXS at 262k ctx, Muse Glimmer 30B IQ3_XXS) | 35B–176B MoE (Qwen4-35B-A3B, gpt-oss-120b, Qwen3.8-Flash-Next, NemoChonk 95B) with 32–64 GB DDR5 (64 GB for NemoChonk and Flash-Next) |
| **24 GB** | 32B–34B Q4/Q5; 27B Q6/Q8 | 120B–176B MoE with high GPU expert residency |
| **48 GB+** | 70B Q4/Q5; 32B FP16 | Most mid-size MoEs partially or fully on GPU |
| **80 GB+** | 70B–120B Q8/FP16 | Full-VRAM serving without host RAM offload |

For specific picks at 12 GB, see [my 3 best local models for a 12 GB GPU](/notes/best-local-models-for-a-12gb-gpu/).

If your desktop CPU has integrated graphics, route your monitor through the motherboard video output instead of the discrete NVIDIA card. Moving desktop composition off the discrete GPU frees half a gigabyte to a full gigabyte of VRAM, which is enough to hold an extra layer or widen your dynamic expert cache.

### 6.3 CPU Architecture & P-Core Pinning

For dense models that sit entirely in VRAM, the CPU is nearly idle during decode.

For hybrid MoE runs, CPU-resident experts make the processor and memory bus a direct decode bottleneck. On Intel hybrid CPUs, P-cores and E-cores have very different matrix throughput. Including E-cores in the thread pool dragged my token generation down by 20–30%, so I always pin inference to P-cores only:

```bash
taskset -c 0-11 llama-server ...   # i5-12600K: cores 0-11 are P-cores
```

Set `--threads` to your P-core thread count minus a thread or two for the OS, then confirm with a quick sweep.

### 6.4 How Throughput Feels in Daily Use

| Decode speed (TG) | What it feels like in practice |
| --- | --- |
| **< 5 tok/s** | Painful; barely usable |
| **5–10 tok/s** | Functional for short chats (~7 tok/s is human reading speed) |
| **10–25 tok/s** | Comfortable for interactive chat |
| **25–50 tok/s** | Fast; coding agents feel snappy |
| **50–100+ tok/s** | Near-instant; long `<think>` traces and multi-file edits fly by |

For coding agents, don't read this table in isolation. Cold time to first token and repeated prefill can still dominate the session if your prompt cache isn't hitting.

### 6.5 GPU Power and Clock Limits

Decode is gated by memory bandwidth, so the GPU's shaders spend most of a decode step waiting on VRAM. The boost algorithm sees power headroom and pushes core clocks and voltage up anyway: on my RTX 4070, prefill sat around 2595–2610 MHz while decode boosted to 2760–2835 MHz just to wait on memory fetches.

A power cap alone barely touches that. Strata averaged about 125 W during decode, so a 165 W cap (`nvidia-smi -pl 165`) never engaged and the card still boosted to 2820 MHz. Locking the upper core clock alongside the power cap is what works:

| Profile | Decode | Prefill | Peak | Avg | Clock | Temp |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| Stock (`200 W`) | 62.5 t/s | 926.0 t/s | 187.2 W | 126.0 W | 2835 MHz | 57 °C |
| `165 W` cap only | 60.0 t/s | 921.2 t/s | 154.3 W | 125.1 W | 2820 MHz | 54 °C |
| `165 W` + `2610 MHz` | 60.9 t/s | 914.0 t/s | 150.2 W | 107.4 W | 2610 MHz | 51 °C |
| `150 W` + `2610 MHz` | 65.2 t/s | 918.3 t/s | 146.2 W | 109.5 W | 2610 MHz | 52 °C |
| **`150 W` + `2400 MHz`** | **61.9 t/s** | **915.0 t/s** | **129.2 W** | **92.3 W** | **2400 MHz** | **49 °C** |

```bash
sudo nvidia-smi -pl 150             # power limit in watts
sudo nvidia-smi -lgc 210,2400       # lock graphics clock range (min,max MHz)
sudo nvidia-smi -rgc                # reset clocks to default
```

At 150 W with a 2400 MHz ceiling, peak power dropped by 58 W, average load power dropped 27%, and the GPU stayed under 49 °C while keeping about 99% of stock decode and prefill. I keep it across reboots with a systemd oneshot on Linux and an `nvidia-smi.exe` startup task on Windows; the [full setup](/snippets/nvidia-gpu-power-and-clock-cap.html) and the [longer write-up](/notes/gpu-longevity-and-clock-capping/) have the details. These numbers are from one card and one October workload (Qwen3.8-Flash-Next on Strata plus `llama-bench`), so check your own decode before and after.

## 7. OS Choice & Kernel Tuning

### 7.1 Linux

Linux exposes the CPU, memory, and service controls that matter most for hybrid inference.

- In my comparisons on this exact machine, Linux ran 15–20% faster than Windows thanks to leaner driver overhead and better scheduling under sustained load.
- You get direct access to the CPU governor, hardware P-states, huge pages, `taskset`, and headless targets.
- Pick a distribution with a current GPU stack. My node runs CachyOS; Arch, Ubuntu, and Debian are great choices too.

### 7.2 Windows

Windows works well and CUDA support is solid, provided you fix two default power settings:

- Set the Windows power plan to High Performance or Ultimate Performance. The default Balanced plan throttles the CPU between token barriers.
- In NVIDIA Control Panel under Power management mode, select Prefer maximum performance.
- WSL2 runs close to native CUDA speed, though virtualization takes a slice of RAM and VRAM. If dual-booting isn't an option, WSL2 is fine as long as you aren't scraping the memory ceiling.

### 7.3 macOS (Apple Silicon)

macOS runs a completely different stack where CUDA flags don't apply:

- The Metal backend activates automatically in llama.cpp.
- Because the CPU and GPU share unified physical memory, a high-memory Mac can hold large dense or MoE models without crossing a PCIe bus.
- Memory bandwidth on Max and Ultra chips is competitive with mid-range discrete GPUs for the models they can hold.
- Evaluate Apple's native mlx framework alongside llama.cpp for Metal workloads.

### 7.4 Linux OS Tuning

These settings fixed measurable regressions on my workstation. Apply them one at a time and verify against your baseline.

#### CPU Governor and the `power-profiles-daemon` Trap

```bash
# Must be "performance" on all cores
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor

# EPP must also be "performance" - governor alone is not enough on intel_pstate
cat /sys/devices/system/cpu/cpu0/cpufreq/energy_performance_preference

# Verify actual P-core frequency near max boost
grep "cpu MHz" /proc/cpuinfo | sort -rn | head -6
```

KDE and GNOME ship with power-profiles-daemon, which can leave Intel hardware P-states (HWP) in a degraded mode on some boots. What makes this trap so insidious is that every standard sysfs check (scaling_governor, energy_performance_preference, and cpuinfo) still reports performance mode, yet token generation runs 20–30% slower and varies from one reboot to the next. The throttling happens at the hardware MSR level where standard sysfs checks don't look.

Replacing power-profiles-daemon with `tuned-ppd` made my throughput rock-solid across reboots:

```bash
# Arch / CachyOS
sudo pacman -S tuned-ppd       # removes power-profiles-daemon automatically
sudo systemctl enable --now tuned
sudo tuned-adm profile throughput-performance

# Ubuntu / Debian
sudo apt install tuned
sudo systemctl enable --now tuned
sudo tuned-adm profile throughput-performance
```

This is a diagnosis for that symptom, not a blanket desktop recommendation. If your decode is stable across reboots, there's nothing to fix here.

#### Transparent Huge Pages (THP) and the Pinned-Memory Caveat

Enabling system-wide Transparent Huge Pages cuts TLB misses when the CPU scans large offloaded MoE expert tables:

```bash
cat /sys/kernel/mm/transparent_hugepage/enabled
# Recommended on this node: [always]
echo always | sudo tee /sys/kernel/mm/transparent_hugepage/enabled
```

{% callout "warning", "Do not force MADV_HUGEPAGE on giant pinned CUDA arenas" %}
While standard kernel THP is safe and helpful, watch out for runtimes or patches that explicitly call `madvise(MADV_HUGEPAGE)` on massive pinned CUDA memory pools. When I tested explicit huge-page advice on Strata's pinned expert arena on a 64 GB host, forcing contiguous huge-page compaction alongside pinned DMA buffers and an NVMe-mapped PLE file triggered a hard kernel crash under memory pressure. Stick to standard kernel THP (`[always]`), which backs allocations with huge pages when contiguous space is free and falls back cleanly when RAM gets tight.
{% endcallout %}

#### Headless Mode

```bash
# Stop desktop compositor - frees desktop RAM + compositor VRAM
sudo systemctl isolate multi-user.target
sudo sync && sudo sh -c "echo 3 > /proc/sys/vm/drop_caches"

# Restore when done
sudo systemctl isolate graphical.target
```

Without a display server, run zellij or tmux in any TTY to get split panes without X11 or Wayland overhead.

## 8. Why `llama.cpp`, and How to Build It

### 8.1 Why Not Ollama?

Ollama runs GGUF models through llama.cpp (and has an MLX engine on Apple Silicon), but it deliberately exposes a small configuration surface. It does give you the basics through environment variables or the model file: Flash Attention (`OLLAMA_FLASH_ATTENTION`), a KV cache type (`OLLAMA_KV_CACHE_TYPE`: `f16`, `q8_0` or `q4_0`), context length (`OLLAMA_CONTEXT_LENGTH` or `num_ctx`, default 4096), keep-alive (`OLLAMA_KEEP_ALIVE`) and parallel slots (`OLLAMA_NUM_PARALLEL`). What it doesn't expose is most of §10 through §20: tensor-override placement regexes, asymmetric KV (the one cache type applies to both K and V, so no K8V4), `--fit-target` headroom, separate target/draft KV precision for MTP, external PLE mounts, and the GPU expert cache.

Ollama is great for quick setup. If you're reading this guide, you've outgrown it. Run `llama-server` directly and front it with llama-swap if you still want automatic model lifecycle management.

### 8.2 Building from Source

Always build from source when tuning. Distro packages lag behind upstream and aren't compiled for your exact GPU architecture, while MoE and linear-attention kernel performance improves regularly on master. Keep your previous binary around when rebuilding so you can A/B test commits cleanly.

**CUDA build (NVIDIA):**

```bash
git clone https://github.com/ggml-org/llama.cpp
cd llama.cpp
mkdir build && cd build

cmake .. \
  -DCMAKE_BUILD_TYPE=Release \
  -DGGML_CUDA=ON \
  -DGGML_NATIVE=ON \
  -DGGML_LTO=ON \
  -DGGML_CUDA_FA_QUANTS=all \
  -DCMAKE_CUDA_ARCHITECTURES=89
# 120 = RTX 50 | 89 = RTX 40 | 86 = RTX 30 | 75 = RTX 20

cmake --build . --config Release \
  --target llama-server llama-bench llama-fit-params llama-cli --parallel
```

`CMAKE_CUDA_ARCHITECTURES=89` matches my RTX 4070. Don't cargo-cult that number; check NVIDIA's [compute capability table](https://developer.nvidia.com/cuda/gpus) for your card. If you have mixed cards, pass a semicolon list like `"86;89"`.

A few build options changed in 2026 (upstream behavior):

- `LLAMA_CURL` is deprecated and ignored. Model downloads over HTTPS now go through OpenSSL (`LLAMA_OPENSSL`, on by default), so install your distro's OpenSSL development package instead of libcurl.
- `GGML_CUDA_FA_ALL_QUANTS` is now a deprecated alias for `GGML_CUDA_FA_QUANTS=all`. The default list only covers matched pairs (`q4_0-q4_0`, `q8_0-q8_0`, `f16-f16`, `bf16-bf16`, `f8_e4m3`), so an asymmetric cache like K8V4 (`q8_0-q4_0`) falls back to the slower `f16` kernel with a warning unless you build with `all`.
- `GGML_CUDA_GRAPHS` and `GGML_CUDA_FA` are on by default, so passing them is redundant (but harmless).

If you're building a portable binary to copy between machines, turn `GGML_NATIVE` off:

```bash
# Portable CUDA build: larger binary, less tuned to one exact box
cmake .. \
  -DCMAKE_BUILD_TYPE=Release \
  -DGGML_CUDA=ON \
  -DGGML_NATIVE=OFF
```

**Vulkan build (AMD, Intel GPU):**

```bash
cmake .. \
  -DCMAKE_BUILD_TYPE=Release \
  -DGGML_VULKAN=ON \
  -DGGML_NATIVE=ON
```

**ROCm / HIP build (AMD GPU):**

```bash
HIPCXX="$(hipconfig -l)/clang" HIP_PATH="$(hipconfig -R)" \
cmake .. \
  -DGGML_HIP=ON \
  -DCMAKE_BUILD_TYPE=Release

cmake --build . --config Release --parallel
```

Set `GPU_TARGETS` if the build system guesses wrong or you're compiling for a different AMD GPU (for example, `gfx1100` for RDNA3 desktop cards).

**Dynamic backend build:**

```bash
cmake .. \
  -DCMAKE_BUILD_TYPE=Release \
  -DBUILD_SHARED_LIBS=ON \
  -DGGML_BACKEND_DL=ON \
  -DGGML_CUDA=ON \
  -DGGML_VULKAN=ON
```

This lets backends load as shared libraries at runtime, which is handy for packaged builds across mixed hardware. `GGML_BACKEND_DL` requires `BUILD_SHARED_LIBS`.

### 8.3 Key Binaries

| Binary | Purpose |
| --- | --- |
| `llama-server` | OpenAI- and Anthropic-compatible HTTP inference server |
| `llama-bench` | Synthetic PP and TG benchmarking; `-d` / `--n-depth` benchmarks at a given context depth instead of an empty cache |
| `llama-batched-bench` | Throughput across batch sizes and parallel sequences |
| `llama-fit-params` | Dry-run VRAM probe that outputs optimal `-ngl` + `-ot` flags |
| `llama-cli` | Interactive CLI prompt for quick smoke tests |
| `llama-quantize` | Converts a GGUF to another quant type |

Upstream also ships a unified `llama` binary with subcommands (`llama cli`, `llama serve`) alongside the classic per-tool binaries. `llama-sweep-bench`, which older guides (including this one) listed here, lives in `ik_llama.cpp`, not mainline ([§22.2](#22-2-ik-llama-cpp-fork)).

## 9. Model Selection and Quantization

### 9.1 Dense vs MoE: Choose Your Tuning Strategy

| Dimension | Dense | MoE |
| --- | --- | --- |
| Active params/token | All weights | Small fraction (e.g. 3B–5B of 80B–176B) |
| Must fit in VRAM | Yes, for best performance | No; routed experts can live in RAM |
| Primary tuning lever | Quant level + context | Expert placement / caching + RAM bandwidth |
| TG speed driver | VRAM bandwidth | PCIe / DDR5 bandwidth + GPU expert hit rate |
| Example models | [Qwen3.8-27B](/blog/local-inference/running-qwen3-8-27b-locally/), [Muse Glimmer 30B](/blog/local-inference/muse-glimmer-30b-on-an-rtx-4070/), Gemma 4 12B, Llama 3 | [Qwen4-35B-A3B](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/), [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/), [Inkling 2 Mini](/blog/local-inference/optimizing-inkling-2-mini-on-an-rtx-4070/), [NemoChonk 95B](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/), [Qwen3.6-35B-A3B](/blog/local-inference/running-qwen3-6-35b-a3b-locally/), [Gemma 4 26B](/blog/local-inference/running-gemma-4-26b-a4b-locally/), [gpt-oss-120b](/blog/local-inference/optimizing-gpt-oss-120b-local-inference/) |

### 9.2 Quantization Reference

{% wide %}
| Quant | Size vs FP16 | Quality | Notes |
| --- | --- | --- | --- |
| `Q2_K` | ~25% | Noticeable degradation | Use only under extreme size constraints |
| `IQ3_XXS` / `IQ3_S` / `IQ4_XS` | ~25–35% | Much better than older uniform low-bit quants | Great when shrinking a model across a hard RAM or VRAM boundary |
| `Q4_K_M` | ~35% | Good | Classic size/quality balance when no dynamic or QAT quant exists |
| `Q4_K_XL` / `UD-Q4_K_XL` | ~35–38% | Often better than plain Q4 | Keeps sensitive attention and router tensors at higher precision |
| `Q5_K_M` / `UD-Q5_K_XL` | ~40–43% | Very close to FP16 | Strong default when VRAM and RAM allow |
| `Q6_K` | ~50% | Near-lossless | High-VRAM setups or smaller dense models |
| `Q8_0` | ~65% | Effectively lossless | Ideal for small models and **NVMe-mapped PLE tables** (costs zero VRAM) |
| `FP16` | 100% | Reference | Maximum quality; maximum size |
| `MXFP4` (native) | ~35% | Better than post-training Q4 | Used by `gpt-oss` models trained natively in MXFP4 |
| GSQ-RCO `IQ3_XXS` / `IQ3_S` (ISTA-DASLab) | ~20–22% (3.25–3.5 bpw) | Matched `UD-Q4_K_XL` next-token accuracy on Qwen4; 99.2% of the base average on Inkling 2 Mini; 99.7% on Muse Glimmer (ISTA's evals) | My daily quants on Qwen4, Inkling 2 Mini and Muse Glimmer |
| `UD-IQ2_XS` (Unsloth Dynamic) | Same file size as GSQ-RCO `IQ3_XXS` on Qwen3.8 | 99.4% of the BF16 12-benchmark average on Qwen3.8-Flash-Next and +11.5 DeepSWE over GSQ-RCO `IQ3_XXS` (Unsloth's numbers) | Mixed bits per tensor: the name says 2-bit, the file size says otherwise |
| `MXFP4_MOE` (native release) | ~27% for the experts (4.25 bpw) | The release precision | NemoChonk 95B ships this way; don't re-quantize it |
| `NVFP4` (native layers) | ~25% (4-bit) | Native precision in Unsloth's Inkling 2 Mini `UD-Q4_K_XL` (layers 0–19) | On Ada, PolyStrata ran these through FP16 until `STRATA_PREFILL_NVFP4=w4a8` routed them to INT8 tensor cores, nearly doubling prefill |
{% endwide %}

Unsloth Dynamic (UD) quants keep sensitive tensors at higher precision and push tolerant tensors lower. My rule of thumb: use the highest quant that fits your fast memory budget while leaving room for a real context window. Drop to Q4 or IQ3/IQ4 when needed, then check KLD and your actual workload.

Compare quants by total file size, not by the bit name on the file. On Qwen3.8-Flash-Next, Unsloth's `UD-IQ2_XS` is the size peer of GSQ-RCO `IQ3_XXS`; picking `UD-IQ3_XXS` because the name matched would have used nearly 55 GB of fast RAM on my 64 GB box, pushed pages into zram and dropped decode to single digits. And when a model ships natively in a low-bit format, run that file: for NemoChonk I skip the community `Q4_K_M`, because it's 5.67 GB bigger and squeezes the weights again.

### 9.3 Quantization-Aware Training (QAT)

Standard Post-Training Quantization (PTQ) rounds weights after the model is already trained. When you drop down to low bit-widths after the fact, rounding noise can hurt multi-step reasoning, formatting, and code constraints.

Quantization-Aware Training (QAT) models that low-precision rounding noise during training or fine-tuning so the weights adapt ahead of time:

- In the [Gemma 4 QAT](/blog/local-inference/running-gemma-4-mtp-locally/) builds I tested, 4-bit QAT behaved much closer to Q8 than ordinary post-training 4-bit quantization.
- A 26B MoE model in Q8 or dynamic Q5 takes roughly 18 GB, spilling heavily to system RAM on a 12 GB card. The QAT Q4 build drops to about 14.2 GB, letting nearly all active layers stay in VRAM for full GPU speed.

{% callout "warning", "Still test low-bit wins on your own workload" %}
QAT, Dynamic GGUF, and imatrix quants are different ways of spending a quality budget. None of them make low-bit files immune to workload-specific regressions.
{% endcallout %}

### 9.4 iMatrix, IQ Quants, and Dynamic GGUFs

Importance-matrix quantization (`imatrix`) calibrates the quantizer against representative text instead of treating every weight channel equally. If a weight matters more for the calibration activations, the quantizer works harder not to damage it. That's why calibration data matters: a WikiText imatrix and a code/chat imatrix don't protect the exact same pathways.

IQ quants are worth paying attention to when you're pushing below the normal Q4/Q5 comfort zone:

- Mainline llama.cpp IQ quants are the easiest to run everywhere.
- ik_llama.cpp IK quants are often where frontier CPU and hybrid MoE quant schemes appear first.
- Unsloth Dynamic GGUFs package per-tensor precision choices into standard GGUFs that run on mainline llama.cpp.

Kawrakow's comparisons are helpful because they explain the families rather than just the filenames. Non-linear formats like IQ4_XS and IQ3_S beat older uniform quants at similar bits per weight, and Unsloth's notes show the same lesson from the packaging side: expert tensors, attention tensors, and linear-attention state tensors don't all tolerate the same compression.

| Situation | What I try first |
| --- | --- |
| Trusted Unsloth Dynamic GGUF exists | Try `UD-Q4_K_XL` / `UD-Q5_K_XL` before a generic community Q4/Q5. |
| ISTA-DASLab GSQ-RCO GGUF exists | Try the 3-bit `IQ3_XXS` / `IQ3_S` against the 4-bit file on a 12 GB MoE card: the smaller experts let far more of them stay in VRAM. |
| Squeezing a dense 27B–30B model ([Qwen3.8-27B](/blog/local-inference/running-qwen3-8-27b-locally/), [Muse Glimmer](/blog/local-inference/muse-glimmer-30b-on-an-rtx-4070/)) into 12 GB | IQ3 is the ceiling on 12 GB. I ran Qwen3.8-27B as `UD-IQ3_XXS` at 262k and Glimmer as GSQ-RCO `IQ3_XXS` (9.94 GB on GPU), with `q5_0`/`q4_1` and `q4_1` KV caches respectively to leave room for context. |
| Shrinking a giant MoE ([Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/)) to fit 64 GB RAM | Use a calibrated 2- or 3-bit body sized by file size (`UD-IQ2_XS` is what I serve now) + uncompressed `Q8_0` PLE on NVMe. |
| CPU or hybrid CPU/GPU MoE | Check `ik_llama.cpp` results; this is one of its strongest lanes. |
| The model is already QAT or native low-bit | Test the native/QAT path first. Don't stack cleverness for sport. |

The trap to watch for: a quant that wins on WikiText perplexity can still lose on real coding or long-context sessions. A quant only wins in my setup if it survives the context length and tool loops I actually run.

Fitting is not the same as being good. A dense 27B-class model in a tiny IQ quant may load on a 12 GB card, but you're spending quality budget on two fronts:

- lower weight precision,
- lower effective context or fewer KV options, because VRAM is still tight.

For coding, I would rather run a slightly smaller model at a comfortable Q4/Q5 than a larger model at the edge of collapse unless benchmarks prove otherwise. MoEs on a 12 GB card are the exception I keep running into: there, a 3-bit quant that keeps most experts in VRAM has matched the 4-bit file on next-token accuracy while running much faster, but only the [quality gate](#3-1-quality-gate-before-speed) can tell you that for your model.

If you make your own quants, `llama-quantize` now has `--target-bpw` and `--target-size`, which pick per-tensor types automatically to hit a size budget (upstream behavior, untested here).

| Question | Why it matters |
| --- | --- |
| What calibration data was used? | Chat/code calibration and Wiki calibration preserve different behavior. |
| Is it dynamic per-layer/per-tensor, uniform, or fork-specific? | Nominal "Q4" files can have very different tensor allocations. |
| Is the quant mainline `llama.cpp` or `ik_llama.cpp`-only? | Runtime compatibility matters. |
| Does the model survive your real context length? | A short chat test says very little about a long coding session. |
| Did `q8_0` or `K8V4` KV still fit? | Weight savings that force an overly aggressive KV quant may be a wash. |
| Did TG drop vs K-quant? | IQ dequantization can trade a bit of speed for size and quality. |
| Is PP slower because the GPU is packed to the roof? | Fit is not the same as usable latency. |

### 9.5 Perplexity, KLD, and Actually Choosing a Quant

File size and decode speed are easy to measure. Quality is where things get muddy.

Perplexity (PPL) is still a good smoke test: if a quant has much worse PPL than another quant of the same size, something went wrong. Still, PPL can hide answer flips because positive and negative token shifts average out.

KL Divergence (KLD) is a sharper compression metric because it compares the quantized model's full next-token probability distribution against the original model on the same prompts, as shown in [*Accuracy is Not All You Need*](https://arxiv.org/abs/2407.09141) and Unsloth's Dynamic GGUF studies. Unsloth's GLM-5.2 results are a useful example because they separate "smaller" from "dumber." Their dynamic 4-bit and 5-bit GGUFs are mostly lossless by KLD, and even 1-bit / 2-bit keep high top-1 agreement with Q8.

Even when reading top-1 agreement tables, remember that top-1 is argmax-token match, not factual accuracy: when a quant matches the reference token three-quarters of the time, most of the remaining steps are synonyms, formatting choices, or high-entropy branches where the baseline wasn't strongly committed either. That's why my [quality gate](#3-1-quality-gate-before-speed) also tracks next-token accuracy against the real text, which tells you whether a disagreement was a loss or a coin flip.

Unsloth's warning about calibration overfit is the important bit for local users. If the imatrix and the evaluation both look like WikiText, a quant can look great on PPL/KLD and still be worse for chat, code, or tool use. Instruct models also have chat templates, so plain text calibration can under-test the actual path you use.

{% image_cc "./src/static/img/diagrams/quant-eval-stack.png", "Diagram showing file size, perplexity, KL divergence, task evals, and workload tests as a quantization evaluation stack", "sketch-draw", "My read: PPL catches obviously damaged quants, KLD catches distribution drift, and the workload still gets the final vote." %}

| Metric | Good for | Failure mode |
| --- | --- | --- |
| File size / BPW | Fit planning | Says nothing about quality. |
| PPL | Quick regression check | Can miss answer flips and calibration overfit. |
| KLD | Distribution drift vs the original model | Depends heavily on eval/calibration data. |
| Task evals | Aider, LiveCodeBench, MMLU, tool calling | Slow and sometimes brittle to templates. |
| My workload | The real serving profile | Annoying to run, but this is the one that matters. |

A concrete case: for [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/) in October, I compared an `IQ3_XXS` quant (ISTA-DASLab GSQ-RCO) against a 4.27 bpw one by KLD, then by decode speed on the fit that actually loads. A bigger quant that no longer fits fast memory loses to a smaller one that does; `IQ4_XS` fit but was quality-lateral to the 4.27 bpw baseline (KLD 0.0836 vs 0.0842), so it bought nothing.

I've since moved Flash-Next to [Unsloth's `UD-IQ2_XS`](/blog/local-inference/unsloth-dynamic-vs-gsq-quants/), the same-size peer of that `IQ3_XXS`: it scores 11.5 points higher on DeepSWE v1.1 in Unsloth's evals, lifted MTP acceptance from 72.5% to 77.0% on my box, and uses 4.4 GB less host RAM. The served build agrees with same-GGUF llama.cpp f16 on 93.6% of top-1 picks in my gate.

I don't rank quants by a single number. I shortlist by size, KLD, and maintainer trust, then run the survivors at my real context length.

## 10. Layer Placement & Expert Caching: The Core Optimization for MoE

{% callout "tip", "Running a dense model that fits in VRAM?" %}
Use `-ngl 99` (or let `--fit` handle it) and skip ahead to [§11 (Context and KV Cache)](#11-context-linear-attention-and-kv-cache). Layer placement and expert offloading only apply when a model exceeds your GPU's VRAM.
{% endcallout %}

For hybrid MoE setups, how you divide tensors between VRAM, system RAM, and NVMe SSD is where most of your performance lives. You want attention weights, shared experts, and the KV cache on the GPU first, and then as many hot routed experts in remaining VRAM as will fit.

### 10.1 `--n-gpu-layers` (`-ngl`)

Sets how many transformer blocks load onto the GPU. Start at 99 (all layers) for dense models that fit. On MoE models, either let `--fit` place layers or set `-ngl` yourself and place experts with `-ot`, `--n-cpu-moe` or the expert cache, but don't mix `-ngl` with `--fit` and expect both: setting `-ngl` (or a tensor split, or `-ot`) switches off fit's layer placement step, and only the context still gets fitted (upstream behavior). On Inkling 2 Mini, passing `-ngl 99` alongside `--fit on` aborted the fitter without warning and the server tried to allocate the whole model on the GPU, which OOM'd straight away.

```bash
llama-server -m model.gguf --n-gpu-layers 99    # all on GPU
llama-server -m model.gguf --n-gpu-layers 37    # 37 on GPU, rest on CPU
```

### 10.2 `--n-cpu-moe` (`-ncmoe`)

An integer shorthand that keeps the routed MoE experts of the first *N* layers on the CPU while leaving attention tensors on the GPU:

```bash
--n-cpu-moe 35   # first 35 MoE layer experts on CPU
--cpu-moe        # -cmoe: every MoE layer's experts on CPU
--n-cpu-ffn 4    # -ncffn: dense FFN tensors of the first 4 layers on CPU
```

`--cpu-moe` is the usual starting point when you pair it with the GPU expert cache in [§10.5](#10-5-static-placement-vs-dynamic-per-expert-caching): all experts live in RAM, and the cache pulls the hot ones onto the GPU.

{% callout "warning", "Watch your host RAM ceiling" %}
For a large MoE model, putting all expert layers on the CPU tries to allocate tens of gigabytes in system RAM. If that exceeds your physical memory without swap headroom, it will hard-crash the machine. Always run `llama-fit-params` (§10.4) to find safe values first.
{% endcallout %}

### 10.3 `--override-tensor` (`-ot`): Fine-Grained Placement

Per-tensor, per-layer placement via regular expressions. It gives you the finest manual control in llama.cpp:

```bash
# All expert projections in all layers → CPU:
--override-tensor "\.ffn_(up|down|gate|gate_up)_(ch|)exps=CPU"

# Layers 5+ experts → CPU; keep layers 0-4 fully on GPU:
--override-tensor "blk\.(5|[6-9]|[0-9][0-9]+)\.ffn_(up|down|gate|gate_up)_(ch|)exps=CPU"

# Keep a Per-Layer Embedding (PLE) table on CPU / NVMe mmap:
--override-tensor "per_layer_token_embd\.weight=CPU"
```

The `gate_up` alternative covers models that store gate and up as one fused `ffn_gate_up_exps` tensor; it matches the regex upstream's own `--n-cpu-moe` uses (`\.ffn_(up|down|gate|gate_up)_(ch|)exps`).

Some models (like Qwen3.5/3.8 and certain gpt-oss variants) have two expert tensor families: routed experts (`ffn_{up,down,gate}_exps`) and an always-active shared expert (`ffn_{up,down,gate}_shexp`). The `(ch|)exps` part of the patterns above matches `_exps` and `_chexps`, not `_shexp`, so these patterns leave the shared expert on the GPU. That's usually what you want: the shared expert runs on every token, so keeping it on CUDA is faster when you have the headroom. When VRAM is tight, move it explicitly:

```bash
# Shared expert → CPU as well (only when VRAM is tight):
--override-tensor "\.ffn_(up|down|gate)_shexp=CPU"
```

For PLE tables, current llama.cpp also has a native path that needs no regex: with lazy loading on (`-lzm` / `--lazy-mode`, default `auto`), rows of tensors over 4 GiB are read from disk on demand, and `--ple FILE` (or `--shard FNAME,...`) mounts an external PLE file or extra shards from any drive ([§15.1](#15-1-load-mode-and-the-critical-ple-exception)). The `-ot "per_layer_token_embd\.weight=CPU"` recipe above is the manual alternative.

### 10.4 `--fit`: Automatic Placement

Current llama.cpp builds enable `--fit` by default whenever explicit layer-split or tensor-override flags aren't supplied. It probes free VRAM at startup and computes `-ngl` and `-ot` placement automatically while accounting for the KV cache and multimodal projector. Two knobs set its goal: `--fit-ctx` is the minimum context it must leave room for (default 4096), and `--fit-target` is the VRAM headroom in MiB to leave free on each device (default 1024; pass a comma-separated list for several GPUs). `--fit-print` (`-fitp`) prints the plan it settled on. I still write `--fit on` in my scripts so the intent is obvious:

```bash
llama-server \
  -m model.gguf \
  --fit on \
  --fit-ctx 65536 \
  --fit-target 512
```

CUDA's VMM pool grows as context fills. In my testing, a tiny headroom target survived short benchmarks and then crashed later in a long coding session, so my persistent text profiles leave at least 512 MiB of headroom. That's tighter than the 1024 MiB upstream default and has held up on my card; if you haven't tested yours, start at the default. My GPU vision profiles started at 2048 MiB and now run 512 to 1536 ([§20](#20-vision-multimodal-mmproj)). Current builds include the projector's weights and compute buffers in the fit ([PR #21489](https://github.com/ggml-org/llama.cpp/pull/21489)); older builds need that headroom set by hand.

Fit has limits worth knowing (upstream behavior): passing `-ngl`, a tensor split or `-ot` turns off its layer placement step and only the context is fitted ([§10.1](#10-1-n-gpu-layers-ngl)), and it refuses `--split-mode tensor`.

To get a deterministic command without running the startup probe every time, do a dry run with `llama-fit-params`:

```bash
llama-fit-params \
  -m /path/to/model.gguf \
  -fitt 512 \
  -fitc 65536
# Outputs deterministic -c, -ngl, and -ot flags to paste into your launch script
```

For a repeatable profile, derive placement once with `llama-fit-params` and save the result with the benchmark. Re-run fit after changing the model, context, backend, or available VRAM.

### 10.5 Static Placement vs Dynamic Per-Expert Caching

{% wide %}
| Placement approach | `--fit on` (Startup Probe) | Hardcoded `-ngl` + `-ot` / `-ncmoe` | llama.cpp GPU expert cache (`--moe-cache-mib`) | Dynamic Per-Expert Cache ([Strata](/blog/local-inference/strata-on-an-rtx-4070/)) |
| --- | --- | --- | --- | --- |
| **Granularity** | Whole layers / tensor families | Whole layers / tensor families | Individual experts (LRU cache over CPU-resident experts) | Individual hot experts across all layers |
| **Startup** | Small probe delay | Instant | Cache size reserved at startup (or chosen by `--moe-cache-fit`) | Fast (supports `--expert-profile` pre-load) |
| **Qwen3.8-Flash-Next GPU residency** | ~13 of 48 expert layers (27%) | 13 of 48 expert layers (6,656 fixed experts) | Not measured | **3,086 hottest experts across all 48 layers (~74–75% lookup hit rate)** |
| **DDR5 traffic per token** | ~770 MB/token | ~770 MB/token | Not measured | **< 230 MB/token** |
| **Sustained decode (128k ctx)** | ~19–21 tok/s | 27.1 tok/s (with MTP) | 23.9 tok/s with MTP (October, same `IQ3_XXS` quant on which Strata ran 56.1) | **74.8 tok/s** (with native MTP + `Q8_0` PLE) |
{% endwide %}

Why does static layer placement hit a ceiling on giant MoEs like [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/)? Because when you offload by whole layers (`-ncmoe 35`), the layers that fit in VRAM keep all 512 of their experts on the GPU (even the cold ones that never fire), while the remaining three-quarters of layers keep *every* expert in system RAM. On every single token, three-quarters of the model's expert lookups miss VRAM completely.

Real MoE routing is heavily skewed: across all layers, a small fraction of experts fires constantly for code and common syntax while hundreds of niche experts sit idle. **Dynamic per-expert caching** (used in [Strata](/blog/local-inference/strata-on-an-rtx-4070/) via `--expert-cache auto` and saved across restarts with `--expert-profile`) turns remaining VRAM into a frequency-tracked cache that holds the hottest individual experts across every layer in the model. Even though the cache only holds about one-eighth of the total experts, routing skew means those cached experts satisfy roughly three-quarters of all per-token expert lookups right inside GDDR6X VRAM, cutting DDR5 traffic by nearly two-thirds.

Mainline llama.cpp now has its own version of this idea (upstream behavior; see `docs/moe-cache.md` in the repo): keep every expert in RAM and give the GPU a cache for the hot ones.

```bash
llama-server -m model.gguf \
  --cpu-moe \
  --moe-cache-mib 7168 \
  --moe-cache-cpu-share 0.0
# --moe-cache-mib N        GPU cache for CPU-resident experts (default 0 = off)
# --moe-cache-cpu-share F  share of cache misses computed on the CPU instead of fetched over PCIe (default 0)
# --moe-cache-fit          picks placement, cache size, load mode, threads, and batch / ubatch for you
```

Here's what it did on my card:

| Model | Without the cache | With the GPU cache | For comparison |
| --- | ---: | ---: | --- |
| Qwen4-35B-A3B (`UD-Q4_K_XL`) | 49.7 tok/s (experts in DDR5) | 72.3 tok/s sampled (7 GiB cache + MTP, 64k `q8_0` KV) | Strata: 117.8 on the same quant with MTP at 256k |
| Qwen3.8-Flash-Next (`IQ3_XXS`, October) | Not measured on this quant | 23.9 tok/s (with MTP) | Strata: 56.1 on the same quant |
| Inkling 2 Mini (`UD-Q4_K_XL`, Unsloth's llama.cpp fork) | 44.1 tok/s (looped core pinned to GPU) | 52.0 tok/s; 65.8 with `--moe-cache-cpu-share 0.70` + DSpark | PolyStrata: 74.7 |
| NemoChonk 95B (`MXFP4_MOE`) | 6–10 tok/s (all experts on CPU) | 19 tok/s | MegaChonk: ~49 at 128K |

`--moe-cache-cpu-share` has a sharp sweet spot. At 0, every cache miss serializes over PCIe; at 1, every miss runs on the CPU with no PCIe overlap at all. On Inkling, splitting misses 70% CPU and 30% PCIe peaked at 65.8 tok/s, against 58.2 at 0 and 41.0 at 1. A static cache also competes with prefill scratch: Inkling's prefill sat at 184 tok/s because a larger `-ub` couldn't fit beside the 7.5 GiB cache reserved at startup, so my patched build releases the cache during large prompt batches and reclaims it before decode (§12.2).

So the upstream cache closes part of the gap but not all of it. With strict routing, Strata still ran 1.6x (Qwen4) and 2.3x (Qwen3.8) faster on the same file. What's left is memory layout that a general runtime struggles to do across dozens of model families: elastic KV (`--kv-grow`) lends unused KV VRAM to the expert cache, `STRATA_ADAPT_FETCH` keeps a PCIe-fetched miss in an idle GPU slot instead of discarding it, and calibrated profiles preload hot experts at boot. On Qwen4 that puts about two thirds of all experts on the card with a 97 to 99% decode hit rate.

{% callout "note", "The host RAM caveat for dynamic expert caching" %}
Because dynamic per-expert caching streams cache misses to the GPU over asynchronous DMA (`cudaMemcpyAsync`), the full routed-expert arena has to live in page-locked (pinned) host RAM (`cudaHostAlloc`) rather than movable OS page cache. How much that takes depends on the model and quant: my October Qwen3.8-Flash-Next `IQ3_XXS` tier had ~52.5 GB of host RAM in use during real tool calls, the current `UD-IQ2_XS` tier uses about 39–41 GB, and Qwen4-35B-A3B about 20–24 GB. All of those fit on 64 GB DDR5; none of the Qwen3.8 tiers fit on a 32 GB box.

NemoChonk 95B is where free RAM becomes the bottleneck. chonk.cpp pins the experts so the GPU can fetch them directly, which takes 44.6 GiB, and at one point left me 1.52 GiB free. Pinning 16 of the 28 layers and leaving the rest to Linux kept 39 tok/s with about 26 GiB free. It wants about 49 GB free to run well: rereading a 40,000-token chat took 199 s when RAM was short and 43 s when it wasn't, so my launcher now refuses to start it below 52,340 MiB free. Close heavy apps before loading a big MoE, and check `free -m` first ([§24](#24-diagnostic-checklist)).
{% endcallout %}

## 11. Context, Linear Attention, and KV Cache

### 11.1 `--ctx-size`: Choosing Context Length & Hybrid Linear Attention

On standard full-attention transformers, the KV cache grows linearly with context length and lives entirely in VRAM. Allocating a huge context window on my card steals VRAM directly from model layers and cached experts.

Approximate KV cache VRAM usage on a standard full-attention model:

| Context window | `f16` KV cache | `q8_0` KV cache | `K8V4` (`q8_0` / `q4_0`) |
| --- | --- | --- | --- |
| **8k** | ~0.5 GB | ~0.25 GB | ~0.18 GB |
| **32k** | ~2.0 GB | ~1.0 GB | ~0.75 GB |
| **64k** | ~4.0 GB | ~2.0 GB | ~1.5 GB |
| **128k** | ~8.0 GB | ~4.0 GB | ~3.0 GB |

Newer hybrid linear-attention architectures like [Qwen3.8-27B](/blog/local-inference/running-qwen3-8-27b-locally/), [Qwen3.6-35B-A3B](/blog/local-inference/running-qwen3-6-35b-a3b-locally/), and [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/) change that math completely by interleaving Gated-DeltaNet (linear attention) layers with standard full-attention layers in a three-to-one ratio. Only a quarter of the model's layers allocate a growing per-token KV cache, while the other three-quarters maintain a compact, fixed-size recurrent state regardless of how long the prompt gets.

That architectural shift cuts KV cache memory by three-quarters compared to a classic transformer. On my card, [Qwen3.8-27B](/blog/local-inference/running-qwen3-8-27b-locally/) holds its full native context window in VRAM with a quantized KV cache while sustaining fast interactive decode, and the newer models push the same idea further:

| Architecture | Full-attention layers | Max context on 12 GB VRAM (KV type) | Sustained decode on RTX 4070 |
| --- | --- | --- | --- |
| **Classic full-attention transformer** | 100% of layers | 32k - 64k before evicting layers | Drops as layers spill to RAM |
| **[Qwen3.8-27B](/blog/local-inference/running-qwen3-8-27b-locally/) (Gated-DeltaNet 3:1)** | 16 of 64 layers (25%) | **262,144 tokens (262k)** (`q5_0` / `q4_1` KV, `UD-IQ3_XXS`) | **36.7 tok/s** |
| **[Qwen3.8-Flash-Next](/blog/local-inference/strata-on-an-rtx-4070/) (Gated-DeltaNet 3:1)** | 12 of 48 layers (25%) | **131,072 tokens (128k)** (`K8V4` KV) | **76.7 tok/s** (`UD-IQ2_XS` on Strata + MTP; 74.8 on the October `IQ3_XXS` tier) |
| **[Qwen4-35B-A3B](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/) (Gated-DeltaNet 3:1)** | 10 of 40 layers (25%) | **262,144 tokens (256k)** (`K8V4` KV, tops out around 2.25 GB) | **218.2 tok/s sampled** (Strata + DFlash 2; 225.1 in my latest run) |
| **[Inkling 2 Mini](/blog/local-inference/optimizing-inkling-2-mini-on-an-rtx-4070/) (sliding window)** | 8 of 48 layer visits; the other 40 use 1,024-token sliding windows | **262,144 tokens (256k)** (FP8 KV, ~16.5 KiB/token, ~4.1 GiB at 256k) | **109.6 tok/s** fresh (PolyStrata + DFlash 2), fading to ~45 at 135K live context |

Elastic KV makes these long windows cheaper still. Instead of reserving the whole context at startup, Strata's `--kv-grow` and PolyStrata's `--vram-pool` map KV pages on demand through CUDA virtual memory and lend the unused VRAM to the expert cache. On Qwen3.8, `--kv-grow` mapped 0.21 GiB at boot instead of reserving 1.32 GiB and lifted decode from 70.7 to 73.5 tok/s; on Inkling, raising the window from 128k to 256k only added ~13 MiB at boot. The catch is that a long session gives that VRAM back: past ~100K on Inkling, ~1.7 GiB of FP8 KV in the pool pushes experts back out to host RAM and decode settles into the 55 to 70 tok/s band.

### 11.2 KV Cache Quantization (`-ctk`, `-ctv`) [CUDA]

Quantizing the KV cache cuts its VRAM footprint in half with symmetric 8-bit (`q8_0`), or by nearly two-thirds with asymmetric K8V4:

```bash
# Symmetric 8-bit KV cache (my standard text baseline):
-ctk q8_0 -ctv q8_0

# Asymmetric K8V4 cache (fits 128k context alongside cached MoE experts on 12 GB VRAM):
-ctk q8_0 -ctv q4_0

# FP8 KV cache (upstream since v1.0.0; untested here in llama.cpp):
-ctk f8_e4m3 -ctv f8_e4m3
```

On CUDA, asymmetric pairs like K8V4 only get a fast Flash Attention kernel if llama.cpp was built with `-DGGML_CUDA_FA_QUANTS=all` ([§8.2](#8-2-building-from-source)); otherwise they fall back to the `f16` kernel with a warning.

{% wide %}
| KV configuration | VRAM vs `f16` | Quality impact | When to use it |
| --- | --- | --- | --- |
| `f16` / `f16` | 1.0x | Reference | Validating a new model or sensitive MTP target caches (e.g. Gemma 4) |
| **`q8_0` / `q8_0`** | **~0.5x** | **Virtually indistinguishable from `f16`** | **Default recommendation for text and coding servers** |
| **`q8_0` / `q4_0` (`K8V4`)** | **~0.37x** | **Preserves key addressing while compressing values** | **Fitting 128k–256k context on 12 GB VRAM ([Qwen3.8-Flash-Next](/blog/local-inference/strata-on-an-rtx-4070/), [Qwen4](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/))** |
| `f8_e4m3` / `f8_e4m3` | ~0.5x | Untested in llama.cpp here; PolyStrata's FP8 KV serves Inkling 2 Mini at 256k | Worth an A/B against `q8_0` on cards with FP8 support |
| `q4_0` / `q4_0` | ~0.33x | Noticeable needle-retrieval drift at long context | Emergency VRAM relief only |
{% endwide %}

Quantizing the KV cache has a compounding effect on hybrid models: freeing two gigabytes of KV memory lets `--fit` keep one or two more transformer blocks (or hundreds of additional hot MoE experts) on the GPU, which directly increases decode speed. On [Qwen3-Coder-Next](/blog/local-inference/optimizing-qwen3-coder-next-local-inference/), switching to 8-bit KV at 64k unlocked two extra GPU layers and added two tokens per second to decode.

Why does asymmetric K8V4 work so well? Attention Keys determine *where* the head attends across a long window and are much more sensitive to rounding error than Values, which get averaged together after softmax. Keeping Keys at 8-bit and dropping Values to 4-bit (`-ctk q8_0 -ctv q4_0` in llama.cpp, or `--kv k8v4` in Strata) freed the exact VRAM margin I needed to hold a full 128k context window alongside my cached GPU experts.

{% callout "note", "Always benchmark KV quantization at your real context length" %}
At a synthetic short benchmark prompt, the KV cache is tiny and the VRAM difference between full precision and quantized KV is invisible. I always test at my real working context size so the true memory footprint shows up.
{% endcallout %}

### 11.3 `--parallel`: Concurrent Inference Slots

Upstream changed this default (upstream behavior): `--parallel` is now `auto` (-1), which gives you 4 slots sharing one unified KV cache. With a unified cache the slots share a single pool of `--ctx-size` tokens, so four slots no longer multiply KV VRAM by four; that only happens if you opt into separate per-slot caches (`--kv-unified-per-slot`). On a single-user workstation I still set one slot, so one deep session owns the whole context and the server skips the extra slot buffers:

```bash
--parallel 1   # single-user workstation: one deep context slot
```

On [gpt-oss-120b](/blog/local-inference/optimizing-gpt-oss-120b-local-inference/), on an older build from before the unified KV default, dropping from four parallel slots down to `--parallel 1` reclaimed over half a gigabyte of VRAM, which was enough to fit one more layer on the GPU and pick up an extra token per second.

Two related server options matter for coding agents that resend a long prefix (upstream behavior, untested here): `--cache-ram` (`-cram`, default 8192 MiB) keeps a prompt cache in host RAM so a returning prefix skips prefill, and the experimental `--cache-disk` (`-cdisk`) does the same on disk. My NemoChonk profile sets `--cache-ram 0`; on a model that already needs most of your host RAM ([§10.5](#10-5-static-placement-vs-dynamic-per-expert-caching)), check what the default 8 GiB would cost before leaving it on.

### 11.4 Flash Attention (`--flash-attn` / `-fa`)

Flash Attention fuses the attention pass in SRAM and avoids materializing the quadratic attention matrix in VRAM, which is essential for long context windows and required by several quantized KV cache kernels:

```bash
--flash-attn on
```

Current llama.cpp defaults to `--flash-attn auto`. On CUDA builds compiled with `-DGGML_CUDA_FA_QUANTS=all`, I explicitly pass `--flash-attn on`. On Vulkan or unfamiliar drivers, leave it on `auto` until you've verified stability.

## 12. Batch Sizes

### 12.1 `--batch-size` (`-b`): Logical Prefill Batch

Controls how many prompt tokens can be queued into a single logical prefill pass. Larger values improve prompt processing throughput at the cost of higher scratch buffer VRAM:

```bash
--batch-size 2048   # current upstream default; fast prefill when VRAM allows
--batch-size 1024   # balanced default on my 12 GB text and vision profiles
```

If your server loads cleanly but crashes with a CUDA OOM the moment you paste a large file, lower `--batch-size` and `--ubatch-size` first.

### 12.2 `--ubatch-size` (`-ub`): Physical Micro-Batch

While `--batch-size` sets the logical prefill chunk, `--ubatch-size` controls how many tokens the GPU actually crunches in one physical kernel pass (and must not exceed `--batch-size`; llama.cpp clamps a larger `-ub` down to `-b`, so `-b 256 -ub 512` really runs a 256-token micro-batch):

```bash
--ubatch-size 512   # standard baseline
```

Don't treat the default micro-batch size as a sacred constant. Larger micro-batches improve prefill compute utilization on dense and GPU-resident layers, while smaller micro-batches cap peak scratch buffer allocation during prefill. I run a quick four-point sweep on the prompt size I actually serve:

```bash
for ub in 128 256 512 1024; do
  ./build/bin/llama-bench \
    -m /models/model.gguf \
    -p 2048 -n 128 \
    -b 1024 -ub "$ub" \
    -ngl 99 \
    -ctk q8_0 -ctv q8_0 \
    -fa on
done
```

I always re-verify the top two contenders inside `llama-server` under my real context window, because server memory layout, `--parallel`, and prompt cache can change the result.

On offloaded MoEs, `-ub` also decides whether prefill uses the GPU at all for CPU-resident experts. On Inkling 2 Mini in llama.cpp, prefill sat at 184 tok/s and climbed toward 900 tok/s as `-ub` grew from 256 to 2048, because CUDA streams host experts over PCIe for big prompt batches. Bigger micro-batches need more scratch, though: `-ub 512` reserved a 3,387 MiB compute buffer on that model, and `-b 1024 -ub 256` reclaimed ~1.5 GiB. Drafters can inherit the target's micro-batch too, which is what `--spec-draft-n-ubatch` is for ([§19.1](#19-1-mtp-drafting-configuration-flags)).

{% callout "warning", "Vision trap: keep --ubatch-size >= 512" %}
A single high-resolution image tokenizes into several hundred vision patches that can't be split across micro-batches. Older builds aborted with an assertion failure on the first image request when `--ubatch-size` was smaller than the image's token count. Current builds (upstream behavior) cap image tokens to the micro-batch instead (half of it on mixed-batch models) and log `increase n_ubatch (-ub) to increase vision token budget`, and v1.2.0 returns an error instead of aborting when a batch is too big. So a small `-ub` now silently lowers image resolution rather than crashing. My vision profiles run `--batch-size 1024 --ubatch-size 512`. Because the micro-batch is clamped to the logical batch, the old `-b 256 -ub 512` recipe in earlier versions of this guide really ran at 256.
{% endcallout %}

## 13. Sampling Parameters & The Thinking Mode Trap

Sampling parameters reshape the logit distribution at every decode step. Always start from the model author's published generation config before inventing your own, and pass it at server startup. `llama-server`'s own defaults are `temp 0.80`, `top-k 40`, `top-p 0.95`, `min-p 0.05`, `repeat-penalty 1.00` and `presence-penalty 0.00` (upstream behavior), so a client that omits a field gets those, not the model card's values. The "0.0 min-p" style values below are model-card values, and they only take effect if you set them.

### 13.1 `--temp`: Greedy Decoding vs Thinking Mode Sampling

- Unwarped temperature (`--temp 1.0`) is the standard for modern reasoning and instruct models, applying no temperature warping to the raw distribution and relying on top-p, top-k, and min-p to trim the tail.
- Moderate temperature (0.6 to 0.7) is common for older non-reasoning chat and instruct checkpoints.
- Greedy argmax (`--temp 0.0`) picks the single highest-probability token at every step.

{% callout "warning", "Why greedy decoding (temp = 0) breaks reasoning models and distorts MTP benchmarks" %}
Older tuning guides (including earlier versions of this post) recommended greedy decoding for coding agents to maximize determinism. On modern reasoning models that emit long `<think>...</think>` chains (such as Qwen3.6, Qwen3.8, and Gemma 4), greedy decoding is an anti-pattern for two reasons:

1. Repetition loops inside thinking blocks: when a reasoning model hits an ambiguous step during a long chain of thought, zero temperature forces it down the exact same argmax branch every time, frequently locking the model into an infinite repetition loop until it exhausts its token budget.
2. Artificially inflated MTP acceptance: under greedy decoding, verification is a trivial argmax equality check. Under stochastic sampling (`--temp 1.0`), verification uses rejection sampling, which rejects more drafts when logits are flat. On [Strata](/blog/local-inference/strata-on-an-rtx-4070/), switching from greedy decoding to official Thinking Mode cost less than five percent in real decode speed while completely eliminating thinking-block repetition loops. Once paired with an uncompressed 8-bit PLE table, Thinking Mode acceptance climbed right back above 78%.
{% endcallout %}

Here is how greedy decoding and official Thinking Mode compare on [Strata](/blog/local-inference/strata-on-an-rtx-4070/) with Qwen3.8-Flash-Next:

| Sampling mode & PLE precision | MTP draft acceptance | Sustained decode | Reasoning behavior |
| --- | ---: | ---: | --- |
| Greedy (`temp 0.0`) + 4-bit `IQ4_NL` PLE | 68.9% | 57.3 tok/s | Prone to `<think>` repetition loops |
| Thinking Mode (`temp 1.0, top-p 0.95, top-k 20`) + 4-bit `IQ4_NL` PLE | 55.7% | 54.5 - 56.8 tok/s | Clean reasoning chains, no loops |
| **Thinking Mode (`temp 1.0, top-p 0.95, top-k 20`) + 8-bit `Q8_0` PLE** | **78.2%** | **74.8 tok/s** | **Clean reasoning + maximum MTP speedup** |

Even better, I pass my model's official sampling parameters at server startup (`--temp 1.0 --top-p 0.95 --top-k 20`) rather than relying on every editor plugin or CLI client to remember them. That way, any client that omits sampling fields in its JSON request inherits the safe Thinking Mode defaults automatically.

One more knob ties sampling to speculation (upstream behavior, untested here): llama.cpp's drafter picks its own tokens greedily by default, and `--spec-draft-sampling probabilistic` samples the draft instead and verifies it by rejection sampling. That's the one to A/B when you serve at `temp 1.0`.

### 13.2 `--top-k`: Vocabulary Truncation

Truncates the candidate pool to the highest-probability tokens before nucleus sampling:

- A tight pool (20 to 64) is standard for the Qwen and Gemma families, and also speeds up CPU-side sampling by avoiding a full-vocabulary sort over 150k+ tokens.
- A wider cap (100) works well as a safe performance cap for models whose cards specify 0 (I confirmed zero quality loss on gpt-oss-120b).
- Setting 0 keeps the full vocabulary (slowest to sample).

### 13.3 `--top-p`: Nucleus Sampling

Keeps the smallest set of tokens whose cumulative probability exceeds the threshold (applied after top-k):

- 0.95 is the standard sweet spot for Qwen and Gemma coding and reasoning.
- 1.0 disables nucleus truncation (used by gpt-oss-120b and Sarvam when paired with top-k).

### 13.4 `--min-p`

Drops any token whose probability falls below `min_p * max_token_probability`, scaling dynamically with how confident the model is at the current step:

- 0.0 turns it off (the model-card value for Qwen3.8 Thinking Mode and Gemma 4). The server's own default is 0.05, so pass `--min-p 0.0` explicitly.
- 0.01 to 0.05 provides a light dynamic floor that's useful on non-thinking code models (Qwen3-Coder-Next).

### 13.5 `--repeat-penalty` and `--presence-penalty`

- `--repeat-penalty 1.0` (disabled) is strongly recommended for code. Code naturally repeats variable names, struct fields, and indentation; multiplicative repeat penalties actively damage syntax and induce bugs.
- `--presence-penalty 1.5` is recommended by Qwen's model card for Thinking Mode (when supported by the runtime) to gently discourage circular reasoning inside long thinking blocks without corrupting code syntax.

### Recommended Defaults by Model Family

{% wide %}
| Model family | `temp` | `top-k` | `top-p` | `min-p` | `repeat-penalty` | `presence-penalty` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Qwen4-35B-A3B (thinking)** | `1.0` | `20` | `0.95` | - | - | - |
| **Qwen4-35B-A3B (thinking off, quick commands)** | `0.7` | `20` | `0.8` | - | - | `1.5` |
| **Qwen3.8 (Thinking Mode)** | `1.0` | `20` | `0.95` | `0.0` | `1.0` | `1.5` |
| **Qwen3 / Qwen3-Coder** | `1.0` | `40` | `0.95` | `0.01` | `1.0` | `0.0` |
| **Gemma 4 (26B / 12B)** | `1.0` | `64` | `0.95` | `0.0` | `1.0` | `0.0` |
| **Muse Glimmer 1.5 30B** | `1.0` | `64` | `0.95` | - | - | - |
| **gpt-oss-120b** | `1.0` | `100` | `1.0` | `0.0` | `1.0` | `0.0` |
| **Sarvam** | `1.0` | `20` | `1.0` | `0.0` | `1.0` | `0.0` |
{% endwide %}

A dash means the setup I serve doesn't set that value, so it falls back to the engine's default; check your engine's default before you rely on it.

### 13.6 Thinking Budgets and `reasoning_effort`

Newer reasoning models pace their own thinking. Qwen4-35B-A3B takes a `reasoning_effort` per request (`off`, `low`, `high`, `xhigh`) and is trained to size its `<think>` block from it. When I first served it, I'd copied an 8k thinking-budget cap from my Qwen3.8 profile, and it quietly cut `<think>` short even when I asked for `xhigh` effort. Dropping the token cap to zero let it finish its thoughts.

- Don't carry thinking-budget caps between models. Check what each one expects.
- Prefer the model's own effort control where it has one. Per-request effort also means one loaded model can serve both instant smart-home commands (thinking off) and long coding sessions (`high` or `xhigh`) with no reload.
- Give reasoning models a generous `max_tokens`. A short limit can run out inside `<think>` before the model says anything (§16.3).

## 14. Threading and CPU Control

### 14.1 `--threads` (`-t`)

Sets the CPU thread count used during token generation (which executes CPU-offloaded MoE experts):

```bash
--threads 10   # P-core logical thread count minus 1-2 threads for OS/driver headroom
```

Spawning more decode threads than you have P-core threads hurts throughput: the extra threads fight over the same dual-channel DDR5 memory bus and force straggler barriers onto E-cores.

### 14.2 `--threads-batch` (`-tb`)

Sets the CPU thread count for prompt processing (prefill). Because prefill is a compute-heavy burst, you can safely set this to your full P-core thread count:

```bash
--threads-batch 12
```

### 14.3 `taskset`: P-Core Pinning [Linux]

The single most reliable way to keep the server off Intel E-cores on hybrid desktop CPUs:

```bash
taskset -c 0-11 llama-server ...   # pin all worker threads to P-cores (cores 0-11 on i5-12600K)
```

Check your exact P-core topology with `lscpu -e` or `lstopo`. On my i5-12600K, logical CPUs 0-11 are the six hyperthreaded P-cores and 12-15 are the four single-threaded E-cores.

Mainline llama.cpp also has its own affinity flags (upstream behavior): `-C` / `--cpu-mask` takes a hex mask, `-Cr` / `--cpu-range` takes a range like `0-11`, and `--cpu-strict 1` pins threads strictly to it. I still use `taskset` because it also covers custom engines and helper threads that don't read llama.cpp flags. Those matter too: on Strata, letting `--aux-cpus auto` recruit the E-cores into its worker pool cost 9.8 tok/s on Qwen3.8 (57.7 vs 67.5), and pinning Qwen4's helper threads to the E-cores dropped decode to 105.3 tok/s from about 116.

The flip side is that E-cores are useful for work that should never touch the GPU. My embedding, triage and TTS models run on cores 12-15 with `CUDA_VISIBLE_DEVICES=` set empty, so they stay co-resident without evicting the GPU model ([§5.5](#5-5-running-more-than-one-engine)).

### 14.4 `--poll`

Controls how aggressively CPU worker threads busy-spin (0 = no polling, 100 = continuous spin; default 50) while waiting for GPU kernels. Across multiple sweeps on hybrid CPU+GPU inference, `--poll` made zero measurable difference because PCIe transfers and kernel execution dominate synchronization. I leave it at the default or drop it to 0 so my CPU idles coolly between requests.

### 14.5 `--numa`

Configures NUMA memory policy (distribute, isolate, or numactl). Skip this on single-socket desktops. Consumer boards only have one NUMA node, so enabling `--numa` adds overhead for zero gain. It only matters on multi-socket EPYC or Xeon servers with split memory controllers.

## 15. Host Memory, `mmap`, and Per-Layer Embeddings (PLE)

### 15.1 `--load-mode` and the Critical PLE Exception

By default, llama.cpp maps GGUF files into virtual memory with `mmap()` so the Linux kernel pages weights in from disk on demand. On a standard hybrid MoE where all weights fit inside VRAM plus system RAM, cold page faults during the first few minutes of random expert routing cause noticeable decode stutter. Loading the whole GGUF into RAM at startup removes that jitter. Tradeoff: longer startup.

Current llama.cpp replaces the old `--no-mmap` and `--mlock` switches with one option, `-lm` / `--load-mode` (upstream behavior):

| `--load-mode` | What it does | Replaces |
| --- | --- | --- |
| `auto` (default) | mmap, unless a device can't use it | the old default |
| `mmap` | Map the file and fault pages in on demand | - |
| `none` | Read the whole GGUF into RAM at startup | `--no-mmap` |
| `mlock` | Load into RAM and lock the pages there | `--no-mmap --mlock` |
| `mmap+mlock` | Map the file and lock the mapped pages | `--mlock` |
| `dio` | Read with direct I/O, bypassing the OS page cache | - |

```bash
--load-mode none   # was --no-mmap: good for standard MoEs that fit entirely in VRAM + RAM
```

{% callout "warning", "Exception: never load a Per-Layer Embedding (PLE) table fully into RAM" %}
Architectures like [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/) and [Qwen4-35B-A3B](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/) carry a massive Per-Layer Embedding (PLE) lookup table (`per_layer_token_embd.weight`) alongside the routed MoE body.

During decode, each token only looks up its own row in that PLE table, reading roughly five kilobytes per token out of the multi-dozen-gigabyte tensor. If you keep the default load mode and pin the tensor to the CPU (`-ot "per_layer_token_embd\.weight=CPU"` in llama.cpp, or `--ple-gguf` in Strata), the Linux kernel leaves the cold 99.99% of the PLE table on your NVMe SSD and faults in those tiny slices in microseconds while keeping all active MoE experts resident in your DDR5 RAM.

If you pass `--load-mode none`, `mlock` or `mmap+mlock` (the old `--no-mmap` and `--mlock`) on a 64 GB machine, you force the MoE body and the full PLE table into physical RAM at once, evicting hot MoE experts and thrashing your SSD at tens of megabytes per token. The golden rule for three-tier inference is simple: non-PLE weights must fit inside fast memory (VRAM + RAM), while the PLE table stays on NVMe, read by mmap or direct I/O.
{% endcallout %}

llama.cpp now also handles big PLE tables natively (upstream behavior, not yet in my served profiles):

- `-lzm` / `--lazy-mode on|auto|off` (default `auto`) reads rows of tensors larger than 4 GiB from disk on demand instead of loading them. It needs mmap, so don't combine it with `--load-mode none`. Some older PR builds spelled this `--tensor-read-lazy on`; check `llama-server --help` before porting flags between builds.
- `--ple FILE` mounts an external PLE file, and `--shard FNAME,...` adds extra shards, from any drive.

The `-ot "per_layer_token_embd\.weight=CPU"` recipe from [§10.3](#10-3-override-tensor-ot-fine-grained-placement) is still the manual way to do the same thing.

mmap isn't free either. Strata reads PLE rows with direct I/O by default. When I switched it to `--ple-io mmap` on Qwen3.8, decode matched direct I/O (66.9 vs 67.5 tok/s), but the 30.5 GB table's page cache displaced the 39.4 GB expert arena from RAM and the next runs re-faulted experts from SSD. Qwen4's 20.3 GB `Q8_0` table also streams by direct I/O; reading it through mmap there was within noise on speed (115.0 tok/s).

Because the external PLE file (`--ple-gguf` in [Strata](/blog/local-inference/strata-on-an-rtx-4070/)) streams straight from NVMe and uses zero GPU VRAM and almost zero resident host RAM, compressing the PLE table to 4-bit saves nothing except SSD disk space. Worse, 4-bit rounding noise in those per-layer embeddings cascades across every layer and knocks the target model's logits out of alignment with the MTP draft head.

Here is what happened on my RTX 4070 when I replaced the 4-bit PLE file with an uncompressed 8-bit PLE file on NVMe using the exact same model body:

| PLE file on NVMe (`--ple-gguf`) | Disk size | GPU VRAM used | MTP acceptance (`temp 1.0`) | Sustained decode (128k ctx) |
| --- | ---: | ---: | ---: | ---: |
| 4-bit `IQ4_NL` PLE | 28.8 GB | 11,298 MiB | 55.7% | 56.8 tok/s |
| **8-bit `Q8_0` PLE (uncompressed)** | **54.4 GB** | **11,298 MiB (+0 MiB)** | **78.2% (+22.5 pts)** | **74.8 tok/s (+31.7%)** |

If your NVMe drive has the free disk space, always serve the PLE table in `Q8_0`.

### 15.2 Locking Pages in RAM (`mmap+mlock` and `mlock`)

Locks model pages in physical RAM so the Linux kernel can't swap them out to ZRAM or disk when background processes allocate memory:

```bash
--load-mode mmap+mlock   # was --mlock: use only when non-PLE weights fit comfortably in RAM
--load-mode mlock        # was --no-mmap --mlock: load up front, then lock
```

It's helpful on distributions that ship aggressive ZRAM defaults, provided your model fits in RAM with room to spare and doesn't include a giant NVMe-streamed PLE table. My Gemma 4 26B profiles run `--load-mode mlock`; none of my PLE models lock anything.

## 16. Process Priority, Warmup, and Model Routing (`llama-swap`)

### 16.1 `--prio`

Raises the OS scheduling priority of inference worker threads:

```bash
--prio 2   # high scheduling priority; keeps desktop background tasks from preempting decode
```

The values are -1 (low), 0 (normal), 1 (medium), 2 (high) and 3 (realtime). I stop at 2: realtime priority on busy inference threads can starve the rest of the system, so I don't use it.

### 16.2 `--no-warmup`

Skips the dummy warmup pass at server boot and compiles or warms kernels on the first real request instead. It's useful when I'm iterating quickly on server flags; for persistent production profiles (especially vision servers), I let warmup run at startup so the first user request doesn't stall.

### 16.3 Running Multiple Engines Behind One Port with `llama-swap`

On a single-GPU workstation, you can only keep one large model in VRAM at a time, and you'll often want to mix `llama-server` profiles with custom engines like Strata. [llama-swap](https://github.com/mostlygeek/llama-swap) (v278 at the time of writing) sits in front of all of them on a single OpenAI-compatible port and swaps processes on demand based on the model name in the API request. [§5.5](#5-5-running-more-than-one-engine) covers why I run one engine per model family; this is the operational side.

- Automatic cartridge swapping: requesting my Qwen3.8-Flash-Next profile stops whatever server was loaded, launches Strata with its dynamic expert cache and 8-bit PLE flags, and proxies the request. All six GPU profiles in [§5.5](#5-5-running-more-than-one-engine) are mutually exclusive on one card and share one fixed inference port.
- Idle TTL unload (`globalTTL: 600`): automatically stops the active engine after ten idle minutes, returning VRAM and pinned host RAM to the OS. Per-model `ttl` overrides it; my daily driver is pinned with `ttl: 0` and preloaded at startup so the first request is instant.
- Co-resident CPU utilities: a group with `swap: false` and `exclusive: false` lets small CPU models (embeddings, a 2B decision model, a TTS model) run alongside whatever holds the GPU. I pin them to the E-cores and set `CUDA_VISIBLE_DEVICES=` empty so they can never touch the GPU.
- Reloading the config: prefer `systemctl --user restart llama-swap.service` over `kill -HUP $(pgrep '[l]lama-swap')` when a model is resident on a fixed port, because `SIGHUP` can start the new preload before the old server releases that port. llama-swap also has a `-watch-config` flag that reloads when the file changes.
- `sendLoadingState: false`: with it on, llama-swap injects loading banners into `reasoning_content`, and coding harnesses that preserve earlier `<think>` blocks replay that banner on every turn.
- Stop before manual VRAM sweeps: run `systemctl --user stop llama-swap.service` before running `llama-bench` or `--fit` probes so a background request doesn't spawn a server mid-benchmark.
- Smoke-testing reasoning models: always give reasoning models a generous token budget in health checks and smoke tests (`max_tokens: 256`); with a tiny limit, a reasoning model spends its entire budget inside `<think>` and returns an empty response string, which looks like a broken server when it's working as designed.

A trimmed sketch of that layout (paths and most flags left out):

```yaml
globalTTL: 600
sendLoadingState: false

models:
  "qwen4-35b-a3b":            # daily driver
    ttl: 0                    # never unload
    proxy: http://127.0.0.1:8089
    cmd: taskset -c 0-11 <strata launcher> --config qwen4.json --port 8089
  "gemma-4-26b-qat":
    proxy: http://127.0.0.1:8089
    cmd: taskset -c 0-11 llama-server -m gemma-4-26b-qat.gguf --port 8089 ...
  "embeddings":
    ttl: 300
    cmd: env CUDA_VISIBLE_DEVICES= taskset -c 12-15 llama-server -m embed.gguf --embedding -ngl 0 --port ${PORT}

groups:
  co-resident:
    swap: false
    exclusive: false
    members: ["embeddings"]

hooks:
  on_startup:
    preload: ["qwen4-35b-a3b"]
```

## 17. CUDA-Specific Settings & Kernel Advances [CUDA]

### 17.1 Environment Variables (`GGML_CUDA_GRAPH_OPT`)

```bash
export GGML_CUDA_GRAPH_OPT=0    # default and safe baseline; A/B test against 1 on long sessions
```

Note that `LLAMA_SET_ROWS` (which appeared in older community scripts) is no longer read by current llama.cpp builds and can be deleted from your environment files.

What does it actually do? `GGML_CUDA_GRAPH_OPT=1` turns on the concurrent-stream interleaving step of the CUDA backend's graph optimizer (default 0, upstream behavior). It is not CUDA graph capture itself: that's the `GGML_CUDA_GRAPHS` build option, which is on by default and cuts kernel launch overhead during decode either way.

Why A/B test it? Because the result depends on the model and the session. On an earlier build it gave me intermittent OOMs at long prompts as context varied. In December, removing it from my Gemma 4 26B profile without MTP gained 1.2% greedy and 4.4% sampled decode, while results on the MTP profile were mixed, so that one keeps it on. Benchmark 0 against 1 across a deep-context session before keeping it.

### 17.2 Essential CMake Build Flags

{% wide %}
| CMake Flag | What it enables |
| --- | --- |
| `GGML_CUDA_GRAPHS=ON` | Compiles CUDA graph capture support into the binary (on by default, so passing it is redundant but harmless) |
| `GGML_CUDA_FA=ON` | Compiles native CUDA Flash Attention kernels (on by default) |
| `GGML_CUDA_FA_QUANTS=all` | Compiles Flash Attention kernels for every KV cache quant pair, including asymmetric `K8V4`. The default list covers only matched pairs and `f8_e4m3`. Replaces `GGML_CUDA_FA_ALL_QUANTS`, now a deprecated alias |
| `GGML_NATIVE=ON` | Enables host CPU AVX2 / AVX-512 / FMA instruction sets for fast CPU-side MoE expert math |
| `GGML_LTO=ON` | Enables Link-Time Optimization across translation units; slower build, faster runtime |
| `GGML_CUDA_NCCL=ON` | Uses NCCL for multi-GPU communication (on by default; see [§21](#21-multi-gpu-primer)) |
{% endwide %}

### 17.3 `GGML_CUDA_FORCE_CUBLAS`: Tested and Closed

Setting `-DGGML_CUDA_FORCE_CUBLAS=ON` forces standard cuBLAS matrix multiplication instead of GGML's custom MMQ (mixed-precision matrix quantization) kernels. In my tests on MXFP4 and Q4 models on the RTX 4070, forcing cuBLAS regressed prompt processing by roughly forty-five tokens per second and provided zero decode gain. GGML's native MMQ kernels have native MXFP4/Q4 paths tuned for consumer decode batch sizes (1–16 tokens); leave cuBLAS forcing off on a card like mine.

Upstream's own note points the same way from the other side: the custom kernels were tuned primarily for RTX 3000/4000 cards, and forcing cuBLAS may help prompt processing on recent datacenter GPUs. It may be worth re-evaluating on 24+ GB cards where larger batch sizes make cuBLAS more competitive.

### 17.4 Upstream Kernel Improvements Worth Rebuilding For

Rebuilding llama.cpp from current master regularly pays off even when you don't change a single CLI flag. Over my autumn [Qwen3.8-Flash-Next](/blog/local-inference/running-qwen3-8-flash-next-locally/) test cycle, upstream commits landed CUDA sparse Flash Attention (#28770), RMS_NORM+SCALE fusion (#29393), further kernel fusions (#28896, #28901), and NVMe `madvise` row prefetching for memory-mapped tensors (#29599). That last change alone tripled my cold-prefill throughput (jumping from 44 to 135 tok/s) when streaming SSD-backed PLE weights. For NemoChonk, [#35314](https://github.com/ggml-org/llama.cpp/pull/35314) adds a CUDA kernel for its small K=3 hyper-connection matmuls, and [#35176](https://github.com/ggml-org/llama.cpp/pull/35176) lets its masked attention layers use sparse Flash Attention past 2K context. The general rule from the 2026 builds: re-benchmark after pulling master, and don't assume a flag from an older build still applies.

### 17.5 Engine-Specific Environment Variables

Custom engines and forks expose much of their tuning as environment variables rather than CLI flags: `STRATA_*` in Strata and PolyStrata, `LLAMA_MOE_*` and `LLAMA_CHONK_*` in chonk.cpp and my MegaChonk fork. They're part of the serving config now, so I keep them in the same place as the flags and pin them with the engine version. Two habits keep them safe:

- Sort them into switches that change routing or math and switches that only change memory layout or caching. `STRATA_ADAPT_FETCH`, which keeps a PCIe-fetched expert in an idle GPU slot, lifted Qwen3.8 decode by about 15 tok/s and was accuracy-neutral. `STRATA_ROUTE_TAIL_SKIP` skips low-ranked uncached experts, which is a math change, and it failed my gate.
- Gate every one of them with the [quality test](#3-1-quality-gate-before-speed) and verify it actually took effect. On NemoChonk, a prefill streaming mode I'd turned on had been silently falling back to the slow path every time because my card lacked room for it; only the log showed it. The mode that did fit made a 14,000-token prompt 26% faster.

## 18. Coding Workloads: What to Measure

In an interactive coding agent (Cline, Roo Code, Aider, Claude Code, or OpenCode), raw decode speed is only one piece of latency. Coding sessions send tens of thousands of tokens of system instructions, file trees, and tool outputs on every turn, which makes prompt processing, prompt-cache reuse, and time-to-first-token (TTFT) dominate wall-clock time.

To connect one, pick its OpenAI-compatible provider option and set the base URL to your server, usually `http://127.0.0.1:8080/v1` for `llama-server` or llama-swap. Behind llama-swap, the model name has to match a profile name in its config, because that's how it decides [which engine to start](#16-3-running-multiple-engines-behind-one-port-with-llama-swap). Set the agent's context limit to match the server's too.

| Metric | What I check for coding agents |
| --- | --- |
| **Cold TTFT** | How long does the first turn take when opening a fresh repository? |
| **Warm TTFT (prompt-cache hit)** | After a tool call appends 300 tokens to a 40k context, does the response start in under 1-2 seconds? |
| **Prefill (PP) at 32k-64k** | Can the runtime ingest a multi-file diff without freezing the editor for a full minute? |
| **Sustained decode (TG) at 64k-128k** | Does decode stay fast once the context window is half full, or does it collapse? |
| **Speculation under Thinking Mode** | Does the drafter still raise *sampled* decode at `temp 1.0`? Acceptance alone isn't the test: on Qwen4, a drafter at 67.9% acceptance beat one at 78.1% because it left more VRAM for experts. |
| **Multi-turn VRAM stability** | Does VRAM stay flat across a 45-minute refactoring loop without hitting a late VMM OOM? |

Here is my four-step acceptance test before I promote any model profile into daily coding use:

1. Cold repository prompt right after server startup (measures cold prefill and NVMe page-in).
2. Follow-up turn on the same prefix (verifies KV prefix cache reuse and warm TTFT).
3. Full inspect, edit, and verify tool-call loop under official Thinking Mode sampling.
4. Long-context stress probe at deep context (verifies decode stability and VRAM headroom).

To keep comparisons reproducible in the [L3MS toolkit](https://github.com/carteakey/l3ms), every recorded profile logs this exact evidence block:

```text
model:
quant:
engine / commit:
benchmark command:
context:
parallel:
batch / ubatch:
KV cache:
sampling (temp / top-p / top-k):
prompt-cache state:
PP (prefill tok/s):
TG (decode tok/s at short & long ctx):
TTFT (cold / warm):
decode (sampled / greedy):
draft acceptance:
expert-cache hit rate:
quality gate (top-1 / next-token acc / KLD vs reference):
VRAM at load / after long session:
host RAM resident / free:
notes:
```

L3MS publishes this evidence with each local profile. Old runs keep unknown fields as "not recorded" instead of inventing values. Community submissions use a [separate schema](https://github.com/carteakey/l3ms/blob/main/docs/community-runs.md) and appear in an unranked community view; they never enter the local RTX 4070 ranking.

## 19. Speculative Decoding & MTP (Multi-Token Prediction)

Because autoregressive decode is bottlenecked by reading active weights from memory on every single token, speculative decoding uses a fast, lightweight draft head to guess the next few tokens and lets the base model verify all of them in a single batched forward pass. When the base model accepts two or three drafted tokens at once, you generate multiple tokens for roughly the memory-bandwidth cost of one.

Models trained with native Multi-Token Prediction (MTP) heads (such as Gemma 4, Qwen3.6, Qwen3.8-Flash-Next and Qwen4-35B-A3B) pair specifically trained draft layers with the base checkpoint, delivering much higher acceptance rates than unrelated small draft models. Block drafters such as DFlash 2 and DSpark are separate small models that propose a whole block of tokens per pass (DFlash 2 drafts up to 8 at once, against a 5-token cap for Qwen4's MTP in Strata).

### 19.1 MTP Drafting Configuration Flags

In llama.cpp, companion MTP drafting is configured with four core flags:

- `--spec-draft-model <path>` points to the companion draft GGUF (for example, Gemma 4's ~460 MB MTP draft file or Qwen3.8's quantized MTP head). Current llama.cpp can also auto-load an MTP head bundled with the main model as a sidecar (upstream behavior). In [Strata](/blog/local-inference/strata-on-an-rtx-4070/), native MTP weights load directly from the GGUF without a separate flag.
- `--spec-type draft-mtp` instructs the server to run native MTP draft verification.
- `--spec-draft-n-max <int>` sets the maximum number of candidate tokens drafted per step (upstream default 3; 4 works well on GPU-resident Gemma 4 12B, while 2 is the sweet spot on larger or hybrid-offloaded MoEs like Gemma 4 26B and Qwen3.8-Flash-Next).
- `--spec-draft-p-min <float>` sets the minimum draft token probability before the current draft step stops (upstream default 0.00). `0.7` was the right floor for Qwen3.8-Flash-Next's MTP head in my sweeps (0.5 inflated repeated-prompt numbers but dropped code acceptance to 0.67), but it's model-specific: with Inkling 2 Mini's DSpark block drafter, any value of 0.5 or more silenced drafting completely.

`--spec-type` takes more than MTP now (upstream behavior): `none` (the default), `draft-simple` (a classic small draft model), `draft-eagle3`, `draft-mtp`, `draft-dflash`, `draft-dflash2`, `draft-dspark`, `draft-lilicorr`, and the draftless `ngram-simple`, `ngram-map-k`, `ngram-map-k4v`, `ngram-mod` and `ngram-cache`. `--spec-default` turns on `ngram-mod` as a zero-VRAM default. Types can be chained with commas ([§19.4](#19-4-draftless-n-gram-speculative-decoding)).

Other draft flags worth knowing (upstream behavior):

- `--spec-draft-sampling greedy|probabilistic` (default greedy) decides how the drafter picks its tokens; `probabilistic` samples the draft and verifies it by rejection sampling ([§13.1](#13-1-temp-greedy-decoding-vs-thinking-mode-sampling)).
- `--spec-draft-n-min` sets a minimum draft length.
- `--spec-draft-n-ubatch` caps the drafter's micro-batch to save VRAM. A drafter otherwise inherits the target's `-ub`: Inkling 2 Mini's DSpark drafter inherited `-ub 2048` and tried to allocate 3 GiB of scratch at startup until I capped it at 256.
- `--spec-draft-ngl`, `--spec-draft-device`, `--spec-draft-cpu-moe`, `--spec-draft-n-cpu-moe` and `--spec-draft-override-tensor` place the drafter's own layers, like their target-model equivalents.

Older guides (including earlier versions of this one) used flags that are gone now: `--draft`, `--draft-n`, `--draft-max`, `--draft-min`, `--spec-ngram-size-n`, `--spec-ngram-size-m` and `--spec-ngram-min-hits`. If an old launch script still passes them, the server won't start.

{% callout "warning", "Avoiding the MTP rejection spiral on offloaded MoEs" %}
On an MoE with experts offloaded to system RAM, verifying a batch of drafted tokens isn't free: each speculative token can activate a different subset of routed experts, multiplying the number of unique experts that have to stream across DDR5 and PCIe during the verification pass. If the draft head proposes four low-confidence tokens and the first one gets rejected, you just paid for four times the expert memory traffic to advance by a single token. Setting `--spec-draft-n-max 2 --spec-draft-p-min 0.7` stopped Qwen3.8's MTP head from guessing out on a limb, keeping draft acceptance high and turning MTP into a net win on that hybrid MoE. Check the floor per drafter, though: block drafters like DSpark expect `p-min` at its default.
{% endcallout %}

### 19.2 Target and Draft KV Cache Precision

When running companion MTP in llama.cpp, there are two separate KV caches:

- `-ctk` and `-ctv` control the target model KV cache.
- `-ctkd` and `-ctvd` (`--cache-type-k-draft` / `--cache-type-v-draft`) control the draft model KV cache.

Treat them as independent knobs. In my [Gemma 4 MTP](/blog/local-inference/running-gemma-4-mtp-locally/) testing, quantizing the target model's KV cache to 8-bit caused subtle logit drift between the target and draft heads that drove draft acceptance down near zero. Keeping both caches in full 16-bit precision (`-ctk f16 -ctv f16 -ctkd f16 -ctvd f16`) used more VRAM, but kept draft acceptance above 70%, which was much faster overall (100.6 tok/s with MTP in June, against 69.0 without it).

By contrast, on [Qwen3.8-Flash-Next](/blog/local-inference/strata-on-an-rtx-4070/), asymmetric K8V4 KV cache preserved high draft acceptance under Thinking Mode once paired with an uncompressed 8-bit PLE table. Always record draft acceptance alongside decode speed when changing KV precision or PLE quantization.

### 19.3 Measured Speculative Speedups on the RTX 4070 12 GB

Every result below was measured on {% device "yeti" %}. The "without" column is the same engine and quant with the drafter off unless the row says otherwise:

{% wide %}
| Model & Engine | Without drafter | With drafter | Speedup | Key configuration |
| --- | ---: | ---: | ---: | --- |
| **Gemma 4 12B (`QAT Q4`, `llama.cpp`)** | 60.4 tok/s | **120.8 tok/s** | **2.0x** | MTP, `--spec-draft-n-max 4`, `f16` target & draft KV |
| **Gemma 4 26B-A4B (`QAT Q4`, `llama.cpp`, June)** | 69.0 tok/s | **100.6 tok/s** | **1.46x** | MTP, `--spec-draft-n-max 2`, `f16` target & draft KV (2.6x against the non-QAT `UD-Q5_K_XL` baseline of 38.5) |
| **Gemma 4 26B-A4B (`QAT Q4`, `llama.cpp` b13300, Dec 14)** | 73.7 greedy / 73.7 sampled | 82.4 greedy / 66.7 sampled | 1.12x greedy, **0.90x sampled** | Same MTP drafter; different prompts and build from the June row, so the two don't compare |
| **Qwen3.8-Flash-Next (`llama.cpp` exp)** | 20.7 tok/s | **25.3 - 27.1 tok/s** | **1.31x** | MTP, `--spec-draft-n-max 2 --spec-draft-p-min 0.7`, 1.78 GB `Q4_K_M` draft |
| **Qwen3.8-Flash-Next ([Strata](/blog/local-inference/strata-on-an-rtx-4070/))** | 20.7 tok/s (`llama.cpp`, different quant) | **74.8 tok/s** (at 128k) | 3.6x as complete setups (see note) | Dynamic GPU expert cache + native GPU MTP + `Q8_0` PLE (`78.2%` acceptance at `temp 1.0`) |
| **Qwen3.8-Flash-Next (Strata, `UD-IQ2_XS`)** | - | MTP `Q2_0`: **76.3 tok/s**; DFlash 2: 72.4 tok/s | MTP wins | 75.3% vs 66.2% acceptance; only ~11% of experts fit in VRAM either way |
| **Qwen4-35B-A3B (Strata)** | - | `UD-Q4_K_XL` + MTP: 117.8 sampled; `GSQ-RCO IQ3_XXS` + DFlash 2: **218.2 sampled / 240.0 greedy** | ~1.85x (drafter and quant changed together) | 256k `k8v4`; DFlash 2 at 67.9% acceptance vs MTP at 78.1% |
| **Inkling 2 Mini (Strata 0.1.71, `IQ3_S`)** | 87.7 tok/s | **109.1 tok/s** | **1.24x** | DFlash 2 |
| **Inkling 2 Mini (Strata v0.2.21, `UD-Q4_K_XL`)** | 46.8 tok/s | 42.9 tok/s | **0.92x** | DSpark; the drafter evicted resident experts |
| **NemoChonk 95B (MegaChonk)** | 40 tok/s | 34 tok/s (MTP) | **0.85x** | MTP took VRAM the expert cache needed; DFlash 2 gave no gain either |
{% endwide %}

A note on the Strata Flash-Next row: the 20.7 tok/s baseline is llama.cpp master on AtomicChat's 4.27-bit quant, while Strata ran ISTA-DASLab's 3-bit `IQ3_XXS`, so the 3.6x compares complete serving setups, not one engine swap or one drafter. On the same file with strict routing, Strata's lead over llama.cpp was 1.6 to 2.3x ([§10.5](#10-5-static-placement-vs-dynamic-per-expert-caching)). The same caution applies to the Gemma 26B pair: in my latest run the drafter helped greedy output but sampled chat was about 10% faster without it, and the older June figures came from different prompts and builds.

### 19.4 Draftless `n-gram` Speculative Decoding

Upstream llama.cpp also includes draftless speculative modes (`ngram-simple`, `ngram-mod`, and the newer `ngram-map-k`, `ngram-map-k4v` and `ngram-cache`) that require zero extra VRAM and no companion draft model. Instead, they match token sequences against n-grams already present in your context window, which is a natural fit for refactoring and code edits where variable names, file paths, and boilerplate repeat verbatim. It may do nothing on free-form chat.

For a persistent coding server, test `ngram-mod` (or start from `--spec-default`, which turns it on):

```bash
llama-server \
  -m model.gguf \
  --spec-type ngram-mod \
  --spec-ngram-mod-n-match 24 \
  --spec-ngram-mod-n-min 48 \
  --spec-ngram-mod-n-max 64 \
  --spec-draft-n-max 64
```

For simpler single-prompt repetition tests:

```bash
llama-server \
  -m model.gguf \
  --spec-type ngram-simple \
  --spec-draft-n-max 64
```

MTP and n-gram drafting can be combined because llama.cpp accepts comma-separated speculative types:

```bash
llama-server \
  -m model.gguf \
  --spec-draft-model mtp-model.gguf \
  --spec-type draft-mtp,ngram-mod \
  --spec-draft-n-max 64 \
  --spec-ngram-mod-n-match 24 \
  --spec-ngram-mod-n-min 48 \
  --spec-ngram-mod-n-max 64
```

Do not assume the combined setup wins. When you mix them, the draftless decoding takes precedence over the draft model (upstream behavior), and long drafts can waste verification bandwidth on offloaded MoEs if acceptance is poor. My own Qwen3.8-Flash-Next numbers show how misleading it can look: on a llama.cpp MTP build in September, MTP plus `ngram-mod` hit 30.6 tok/s on a repeated code probe against 19.8 with MTP alone, but on unique text both settled at about 20 tok/s. The gain was the n-gram pool replaying a prompt it had already seen. Measure acceptance, TG, and tool-loop time on fresh prompts.

### 19.5 Choosing a Speculation Type

Start with the rule that decides most of this on a 12 GB MoE card: **every gigabyte a drafter uses comes out of the expert cache**, and throughput is accepted tokens per pass times passes per second. Acceptance alone doesn't tell you which drafter wins.

Qwen4-35B-A3B is the clearest case. Swapping its 1,956 MiB `Q8_0` MTP layer for a `Q4_0` DFlash 2 drafter (399 MiB plus a 170 MiB draft head) grew the GPU expert cache from 4.20 to 6.13 GiB. Together with the smaller 3.25-bit experts from the quant change, resident GPU slots rose from 2,161 to 5,571 of 10,240, decode cache hits went from 86.0% to 95.6%, and PCIe expert fetches fell from 13.4% to 1.8%. DFlash 2 had *lower* acceptance than MTP (67.9% vs 78.1%) and still nearly doubled sampled decode.

The same rule cuts the other way on other models:

- **Qwen3.8-Flash-Next** caches only about 11% of its experts in 12 GB either way, so a smaller drafter doesn't climb the hit-rate cliff, and the higher-acceptance `Q2_0` MTP still beats DFlash 2 (76.3 vs 72.4 tok/s; 75.3% vs 66.2% acceptance).
- **Inkling 2 Mini** on full 4-bit weights ran faster with no drafter at all: loading DSpark and its KV cache evicted hundreds of resident experts, which slowed decode and prefill and tripled cold boot time. Once the 3.5-bit `IQ3_S` quant freed VRAM, DFlash 2 paid off (109.6 tok/s on PolyStrata).
- **NemoChonk 95B** ran slower with MTP (34 vs 40 tok/s) because it took VRAM the experts needed, and DFlash 2 gave no gain.
- **Muse Glimmer 30B** is dense, so a drafter that doesn't fit is a disaster: ISTA's 1.65 GB drafter pushed part of the model to the CPU (5 to 8 tok/s), while a 0.93 GB version of the same drafter kept everything on the GPU.

So my sweep for any new model looks like this, measured under the sampling I actually serve:

| Variant | What to compare | What I've seen |
| --- | --- | --- |
| baseline | no speculation | The number every other row has to beat |
| MTP only | the model's own MTP head (`draft-mtp`) | Wins on Gemma 4 12B and Qwen3.8; lost on NemoChonk; Gemma 4 26B gained on greedy but lost on sampled decode in my latest run |
| DFlash 2 | block drafter (`draft-dflash2`) | Big win on Qwen4 and Inkling `IQ3_S`; lost to MTP on Qwen3.8; no gain on NemoChonk |
| DSpark | Inkling's block drafter (`draft-dspark`) | Helped on llama.cpp (52.0 to 58.2 tok/s, 65.8 with a CPU miss share); hurt on Strata and PolyStrata at 4-bit |
| EAGLE-3 | `draft-eagle3` with an EAGLE-3 head | Untested here |
| `ngram-simple` | repetitive code prompt, no draft model | Untested in isolation here |
| `ngram-mod` | persistent server / repeated file-edit session | Inflated repeated prompts, no gain on unique text (Qwen3.8, with MTP) |
| `draft-mtp,ngram-mod` | combined mode; only keep if the end-to-end loop wins | Same as above |

Then A/B the draft cache. Start with a full-precision draft cache, then compare target cache types:

```bash
# Memory-saving target cache; full-precision draft cache
-ctk q8_0 -ctv q8_0 -ctkd f16 -ctvd f16

# Gemma baseline that preserved acceptance in my tests
-ctk f16 -ctv f16 -ctkd f16 -ctvd f16

# FP8 target cache (untested here)
-ctk f8_e4m3 -ctv f8_e4m3 -ctkd f16 -ctvd f16
```

Record acceptance rate, sampled and greedy TG, expert-cache hit rate, and VRAM. Saving memory is pointless if the draft model stops landing tokens, and a drafter that lands tokens is pointless if it evicts the experts that made decode fast.

## 20. Vision / Multimodal (`--mmproj`)

### 20.1 GPU vs CPU Vision Projector Placement

Multimodal GGUF models use a companion vision projector file:

```bash
--mmproj /path/to/mmproj-F16.gguf
```

The projector is often 1–3 GB (NemoChonk's is 3.14 GiB). By default it loads into VRAM alongside the language model. On a 12 GB card where every megabyte of VRAM is already spoken for by hot MoE experts and a deep KV cache, you have three choices:

1. **Keep the vision projector on the GPU and reserve headroom.** Current builds include the projector's weights and compute buffers in `--fit` ([PR #21489](https://github.com/ggml-org/llama.cpp/pull/21489)), so `--fit-target` only needs to cover image activation scratch on top. `--fit-target 2048` is a conservative start for a 64k vision profile; my Gemma 4 26B profiles now run 512 MiB (with `q8_0` KV) and 1536 MiB (with MTP and `f16` KV) on llama.cpp.
2. **Run the projector on the CPU for zero VRAM cost.** In mainline llama.cpp, `--no-mmproj-offload` (or `-mmdev none` / `--mmproj-device none`) keeps the projector in host RAM and encodes images on the CPU. In my [Strata MTMD](/blog/local-inference/strata-on-an-rtx-4070/) vision profile, a CPU vision encoder costs zero extra VRAM and kept all hot experts and the K8V4 cache in place (53–60 tok/s decode at 128k). Warm the vision path with a small test image at boot: cold first-image latency fell from ~8 minutes to ~1.8 s after adding a 512px warmup pass.
3. **Load the projector on the GPU only while an image is being read.** chonk.cpp has an on-demand mode (`--mmproj-on-demand`) for this. On NemoChonk 95B, a 512x512 image took about 50 s on the CPU and about 2 s with the projector loaded on demand. It failed later at long context, though: a 72.6K-token request with three images needed a 647 MiB encode buffer with ~594 MiB of VRAM free and OOM'd, so my NemoChonk vision profile went back to the CPU encoder (now about 5 s per 512px image, with VRAM flat).

### 20.2 Common Multimodal Failure Modes on 12 GB VRAM

- Startup or first-image CUDA OOM: happens when hardcoded layer or tensor placement flags were generated without `--mmproj` attached, or when `--fit-target` leaves no room for vision activation buffers. Fix it by running a current build (where `--fit` accounts for the vision projector automatically), raising `--fit-target` if the projector runs on the GPU, or moving the projector to the CPU.
- Late OOM on a long multi-image chat: the encode buffer grows with image count while the KV cache has already eaten the headroom. Watch free VRAM, not percent used, and move the encoder to the CPU if it keeps happening.
- Images come out blurry or details get missed: current builds cap image tokens to `--ubatch-size` (half of it on mixed-batch models) and log `increase n_ubatch (-ub) to increase vision token budget`. Older builds crashed with a micro-batch assertion (`n_ubatch >= n_tokens`) instead. Either way, keep `--ubatch-size 512` (or higher for high-resolution tiling models), and remember `-ub` is clamped to `-b`.

### 20.3 Safe 12 GB Vision Profile (`llama-server`)

```bash
llama-server \
  -m model.gguf \
  --mmproj mmproj.gguf \
  --ctx-size 65536 \
  --fit on --fit-ctx 65536 --fit-target 2048 \
  -ctk q8_0 -ctv q8_0 \
  --flash-attn on \
  --batch-size 1024 --ubatch-size 512 \
  --load-mode mlock \
  --parallel 1
```

`--fit-target 2048` is the conservative start; once a profile has survived long sessions with images on your card, step it down. Drop `--load-mode mlock` if the model carries a PLE table ([§15.1](#15-1-load-mode-and-the-critical-ple-exception)).

## 21. Multi-GPU Primer

{% callout "note", "Upstream reference (single-GPU node here)" %}
My workstation runs a single RTX 4070, so this section summarizes upstream llama.cpp multi-GPU behavior and constraints rather than local benchmark runs.
{% endcallout %}

Upstream llama.cpp supports these multi-GPU split modes:

| Split mode | How it partitions the model | When to use it |
| --- | --- | --- |
| **`none`** | Uses a single GPU only | Pinning a server to one card on a multi-GPU box. |
| **`layer`** | Places contiguous ranges of transformer blocks on each GPU (pipeline split) | **Default and most compatible.** Works with `--fit` and quantized KV caches. |
| **`row`** | Legacy row-split mode across GPUs | Deprecated upstream; avoid on new setups. |
| **`tensor`** | Experimental tensor parallelism across GPUs | Worth testing only on supported dense models over fast PCIe / NVLink interconnects. Needs Flash Attention and non-quantized KV, and `--fit` refuses it. |

Standard pipeline split (layer mode):

```bash
# Automatic VRAM-proportional layer split across all GPUs:
llama-server -m model.gguf --split-mode layer --n-gpu-layers all

# Manual ratio for asymmetric cards (e.g. 24 GB + 8 GB = 3:1):
llama-server -m model.gguf --split-mode layer --tensor-split 3,1
```

Experimental tensor-parallel split (tensor mode):

```bash
llama-server \
  -m model.gguf \
  --split-mode tensor \
  -ctk f16 -ctv f16 \
  --flash-attn on
```

Key multi-GPU guardrails:

- Start with `--split-mode layer`. Automatic fitting works in layer mode unless you override it with manual placement flags.
- `--split-mode tensor` is experimental: many MoE and hybrid linear-attention architectures will abort with a "not implemented" error, automatic fitting is disabled, and quantized KV caches aren't supported yet (use 16-bit KV).
- `GGML_CUDA_P2P=1` can speed up direct GPU-to-GPU transfers on motherboards and drivers that support peer-to-peer BAR mapping, though it can also hang or corrupt output on consumer chipsets. Test carefully before adding it to a service file.
- CUDA builds use NCCL for multi-GPU communication when it's available (`-DGGML_CUDA_NCCL=ON`, the default).

If multi-GPU is slower than one GPU, the interconnect is probably the bottleneck. Try `layer` before `tensor`, check whether NCCL is available on CUDA builds, and don't assume a `--tensor-split` ratio from someone else's hardware means anything on yours.

## 22. Custom Inference Engines & Specialized Forks ([Strata](/blog/local-inference/strata-on-an-rtx-4070/), `ik_llama.cpp`)

For years, local LLM optimization meant one workflow: build llama.cpp, tune flags, and accept whatever throughput the general-purpose graph scheduler gave you. Today, when you hit llama.cpp's architectural ceiling on a specific model and card, there's a second tier of tools worth knowing.

### 22.1 Model-Specific ("Overfit") Inference Engines

As I explored in [The Rise of Overfit Inference Engines](/blog/local-inference/the-rise-of-overfit-inference-engines/) and [Strata on an RTX 4070](/blog/local-inference/strata-on-an-rtx-4070/), llama.cpp pays a generality tax: its memory allocator and graph scheduler must stay compatible with dozens of model families across CUDA, Metal, Vulkan, ROCm, SYCL, and CPU backends.

A model-specific ("napkin" or "overfit") engine throws away that portability and targets one model family on one hardware architecture:

{% wide %}
| Engine | Target hardware | Target model family | Why it beats general runtimes in its niche |
| --- | --- | --- | --- |
| **[Strata](https://github.com/Niko1221/Strata)** | NVIDIA RTX 20–50, AMD RX 6000 (experimental) to 9000, Intel Arc (Linux), Apple Silicon M1+, Strix Halo, DGX Spark | Now a multi-model desktop and terminal app: Qwen4-35B-A3B, Qwen3.8-Flash-Next, Inkling 2 Mini, Qwen3.6-35B-A3B and others | Per-expert VRAM cache across all layers, elastic KV (`--kv-grow`), native MTP and DFlash 2, zero-VRAM PLE streaming. Its README recommends ISTA-DASLab quants first, then Unsloth |
| **[PolyStrata](https://github.com/simplexai-labs/PolyStrata)** (`strata-poly`) | NVIDIA (I run a pruned Ada `sm_89` cut) | [Inkling 2 Mini](/blog/local-inference/optimizing-inkling-2-mini-on-an-rtx-4070/); bundles an older Strata core for Qwen3.8 | INT8 prompt kernels on Ada, one elastic VRAM pool for FP8 KV and experts, pinned host experts on AVX-VNNI (109.6 tok/s on Inkling `IQ3_S` here) |
| **[chonk.cpp](https://github.com/V3sr/chonk.cpp)** / my **[MegaChonk](https://github.com/carteakey/megachonk)** fork | NVIDIA; MegaChonk targets Ada `sm_89` with 12 GB VRAM + 64 GB RAM | [NemoChonk 95B](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/) | llama.cpp fork that pins experts for direct GPU fetches and streams prefill; MegaChonk adds partial pinning, sparse attention and on-demand vision (~49 tok/s at 128K here) |
| **[qwen4_fast](https://github.com/chenwainuo/qwen4_fast)** | NVIDIA (I built it for Ada `sm_89`) | Qwen4-35B-A3B | Fastest Qwen4 decode I've measured (260.6 tok/s sampled), but caps at 64k context and bundles an `IQ4_NL` PLE table that failed my quality gate |
| **[ninfer](https://github.com/Neroued/ninfer)** | RTX 5090 only (`sm_120a`) | Qwen3.6 and Qwen3.8 27B, Qwen3.6-35B-A3B | Scratch C++/CUDA graph with zero multi-backend abstraction overhead |
| **[DwarfStar (`ds4`)](https://github.com/antirez/ds4)** | Metal first; CUDA mainly on DGX Spark; ROCm on Strix Halo | DeepSeek V4 / V4.1 Flash and PRO, GLM 5.x, Qwen3.8 Flash-Next | Aggressive routed-expert compression and SSD-backed KV/embedding streaming |
| **[Splash](https://github.com/incoai/splash)** | Apple Silicon M3+ (macOS 26.4+) | Qwen4, Qwen3.8, Inkling 2 Mini and others | Per-model Metal kernels and DFlash 2 speculative decoding |
| **[llamAmpere](https://github.com/JakeATX/llamAmpere)** | RTX 30-series (3070–3090, `sm_86`) | Mainly Inkling 2 Mini and Qwen3.8-27B | llama.cpp fork with its own SJ-KVaRN KV cache plus TurboQuant KV |
| **[gufo](https://github.com/gufo-org/gufo)** | AMD Strix Halo (Ryzen AI MAX+ 395) | Text, embedding, speech, image and video models | Strix Halo-tuned kernels and MTP for unified APU memory |
{% endwide %}

### 22.2 `ik_llama.cpp` Fork

The [ikawrakow/ik_llama.cpp](https://github.com/ikawrakow/ik_llama.cpp) fork by Iwan Kawrakow (the creator of llama.cpp's original K-quants and IQ-quants) focuses on advanced quantization schemes and fused CPU and hybrid MoE kernels. It doesn't aim to merge upstream into mainline llama.cpp, making it a strong specialized option when you're heavily CPU-bound on MoE inference and want quant formats tuned specifically for CPU cache lines. It's still active, though it last synced with upstream in August 2024, and only CPU (AVX2+ / NEON) and CUDA (Turing+) are fully supported. It also ships `llama-sweep-bench`, which benchmarks prefill and decode as the context fills (older versions of this guide listed it as a mainline binary).

{% callout "note", "Measured on a June 2026 build; flags not re-verified" %}
The flags and numbers below come from my June 2026 tests. I haven't re-checked them against current `ik_llama.cpp`, so confirm each flag with `--help` before using it.
{% endcallout %}

| Flag | Effect | Cost |
| --- | --- | --- |
| `-fmoe` (fused-moe; default on) | Fused MoE expert kernel: significant TG uplift | PP drops ~50% |
| `-muge` (merge-up-gate) | Repacks up+gate projections; better read locality | +25–30 GB RAM; slow startup |
| `-mqkv` (merge-qkv) | Merges Q, K, V projections | Small TG gain; no RAM cost |
| `-ger` (grouped-expert-routing) | Groups token-expert assignments for cache locality | Variable; sweep to confirm |

Real numbers on Qwen3-Coder-Next (RTX 4070 12 GB):

| Config | pp512 (t/s) | tg128 (t/s) | Notes |
| --- | ---: | ---: | --- |
| Upstream baseline (`N_CPU_MOE=40`) | **453** | 40.6 | Reference |
| ik fused-moe (default on) | 215 | 40.5 | PP halves; TG same as upstream |
| ik fused-moe + merge-qkv | 217 | 40.9 | Marginal gain over fused alone |
| ik fused-moe + merge-up-gate | 215 | **41.1** | Best TG; +27 GB RAM overhead |

On gpt-oss-120b, CUDA graph compilation overhead dominated: PP collapsed to ~98 t/s (vs 428 upstream) and TG dropped to 20 t/s (vs 28 upstream). Not competitive for that model. Performance is model-architecture-dependent. On Qwen3.8-Flash-Next in September, `-muge` was a non-starter: it disabled mmap and the deferred PLE path and tried an 83.3 GiB CPU allocation on my 64 GB host.

When to use it:

- **Use ik_llama** if TG is your sole bottleneck, you have RAM headroom, and the PP regression is acceptable (generation-heavy agent loops).
- **Stay on upstream** for RAG, long-prompt workloads, or when PP matters. Upstream also has better startup predictability and no extra RAM cost.

### 22.3 How to Use Specialized Engines Safely

- Keep your client layer stable with llama-swap: as long as a specialized runtime exposes `/v1/chat/completions`, put it behind llama-swap (§16.3) alongside your mainline `llama-server` fallback. If a bleeding-edge engine hits a bug on an unusual tool call, your fallback llama.cpp profile is one model name away.
- Gate every engine and every engine refresh on quality, not just speed. Run the [teacher-forced check](#3-1-quality-gate-before-speed) against llama.cpp f16 KV on the same GGUF before a new engine, release or `STRATA_*` switch serves. Keep llama.cpp installed for exactly this reason: it's the reference.
- Pin each engine separately ([§5.5](#5-5-running-more-than-one-engine)). An engine release that speeds up one model can slow down another, and a shared binary moves every tier that uses it.
- Mind the trust and supply-chain tradeoff: small, fast-moving engines ship native C++ and CUDA code that talks directly to your GPU driver without the review eyeballs of `ggml-org/llama.cpp`. Always build from source, pin a specific git commit, inspect diffs before pulling updates, and bind the server strictly to localhost or a private Tailscale interface.

## 23. Security Notes

Local inference servers are still network daemons executing complex parser and template code. Never expose your inference server or router directly to `0.0.0.0` on an untrusted network without authentication and rate limits.

Minimum safe practices:

- Bind to localhost by default, or bind exclusively to your Tailscale or WireGuard interface IP when accessing your workstation from a laptop or phone.
- Put an authenticated reverse proxy in front of any port reachable outside the host.
- Remember that prompts live in logs: system prompts, API keys pasted into chat, and file diffs can land in server stdout logs, proxy access logs, or prompt-cache files on disk.
- Verify model provenance: stick to official org uploads or trusted quant maintainers (Bartowski, Unsloth, ISTA-DASLab), and prefer GGUF or safetensors files over arbitrary Python pickle weights.
- Keep the runtime patched, even if you only load GGUF. The file carries a chat template that the runtime executes, and `llama-cpp-python` 0.2.30 to 0.2.71 rendered it without a sandbox, so a crafted model file could run code on your machine ([CVE-2024-34359](https://osv.dev/vulnerability/CVE-2024-34359)).
- Check what your coding agent can do without asking. A local model still gets a real shell through it. [OpenCode's defaults](https://opencode.ai/docs/permissions/), for example, allow almost everything except reading `.env` files, including edits outside the project folder.
- Treat model files like software dependencies: check license terms, source, and expected file hashes when possible.
- Keep separate endpoints for trusted local agent workflows and anything exposed to other devices.
- Keep API keys out of command lines and launch scripts: read them from the environment or the service unit, so they don't show up in `ps` output or shell history.

## 24. Diagnostic Checklist

Run through these checks whenever a new model or reboot feels slower than expected:

```bash
# 1. RAM speed - #1 culprit when hybrid MoE decode drops by 50-65%
sudo dmidecode -t memory | grep -E "Speed|Configured"
# "Configured Memory Speed" MUST match your XMP/EXPO profile (e.g. 5800 or 6000 MT/s)

# 2. CPU scaling governor
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor
# Expected: performance

# 3. Intel Energy Performance Preference (governor alone is not enough on intel_pstate)
cat /sys/devices/system/cpu/cpu0/cpufreq/energy_performance_preference
# Expected: performance (NOT balance_performance or powersave)

# 4. Active tuned profile (prevents power-profiles-daemon MSR throttling across reboots)
sudo tuned-adm active
# Expected: Current active profile: throughput-performance

# 5. Actual P-core frequency under load
grep "cpu MHz" /proc/cpuinfo | sort -rn | head -6

# 6. Free VRAM before model load (and which processes hold it)
nvidia-smi | grep MiB

# 7. Free host RAM before loading a big MoE
free -m
# "available" must cover what the model needs (NemoChonk 95B: ~49 GB, my launcher wants 52,340 MiB)

# 8. Check for SSD page-thrashing during steady-state decode
cat /proc/$(pgrep -n 'llama-server|strata')/io | grep read_bytes
# Diff across 256 tokens: ~0 to a few MB (PLE) is healthy; tens of MB/token = RAM spill

# 9. Swap / ZRAM churn
cat /proc/vmstat | grep -E "pswpin|pswpout"
# Growing non-zero values = model weights being swapped mid-session

# 10. PCIe link generation and width under load [CUDA]
nvidia-smi -q | grep -A 3 "PCIe Generation"
# Expected under load: Current Gen = 4 (or 5), Link Width = 16x
# Gen 1 at idle is normal with ASPM; it's a problem only if an engine measures the link then

# 11. GPU clocks and power while decoding [CUDA]
nvidia-smi --query-gpu=clocks.gr,power.draw,power.limit --format=csv -l 1
# Stock RTX 4070 boosts to 2760-2835 MHz during decode just to wait on memory (§6.5)

# 12. Thermal throttling check
cat /sys/class/thermal/thermal_zone*/temp
# In millidegrees; 80000 = 80°C; throttle typically starts 85–105°C depending on chip

# 13. Background CPU hogs
ps aux --sort=-%cpu | head -10
```

Item 10 has a trap on engines that measure the PCIe link at startup. Strata probes host-to-device bandwidth when it boots and sizes its prefill/decode split from the result. On both Qwen3.8 and Qwen4, the probe caught my card still waking from the Gen1 ASPM power state (reading 5.9 to 8.5 GB/s instead of ~25), clamped Strata's `pcie_frac`, and cost about 15 tok/s on Qwen3.8 until a restart. Warming the link before the probe and pinning `--pcie-frac` (0.30 on Qwen3.8, 0.55 on Qwen4 at the time) fixed it, and my benchmark harness now rejects any run whose startup probe reads below 20 GB/s. Newer Strata releases pick the split themselves; on those I don't pin it.

### Known TG Variability & Crash Root Causes

{% wide %}
| Root cause | What the symptom looks like | Fix |
| --- | --- | --- |
| **`power-profiles-daemon` MSR throttling** | Decode varies 20-30% between reboots even though `scaling_governor` says `performance` | Replace with `tuned-ppd` and set `throughput-performance` (§7.4) |
| **XMP / EXPO reset in BIOS** | Hybrid MoE decode is stable but stuck at roughly one-third of normal speed | Re-enable XMP/EXPO profile in BIOS and verify with `dmidecode` (§6.1) |
| **E-cores included in thread pool** | Hybrid MoE decode runs 20-30% below P-core baseline | Launch with `taskset -c <p-cores-only>` and set `--threads` below P-core count (§14.3) |
| **PLE model loaded fully into RAM (`--load-mode none` / `mlock` / `mmap+mlock`, formerly `--no-mmap` / `--mlock`)** | RAM fills to 100%, SSD reads spike to tens of MB/token, decode drops by 35%+ | Keep the default load mode and pin `per_layer_token_embd.weight=CPU`, use lazy mode / `--ple`, or use `--ple-gguf` on NVMe (§15.1) |
| **4-bit quantized PLE table hurting MTP** | Draft acceptance under `temp 1.0` sits around ~55% on Qwen3.8-Flash-Next | Swap to uncompressed `Q8_0` PLE on NVMe (0 VRAM cost, lifts acceptance to 78.2% and decode by +31.7%) (§15.1) |
| **Greedy decoding (`temp = 0`) on reasoning models** | Model gets stuck repeating sentences inside `<think>` until `max_tokens` runs out | Use official Thinking Mode sampling (`temp 1.0, top-p 0.95, top-k 20`) server-side (§13.1) |
| **MTP rejection spiral on offloaded MoE** | Enabling MTP makes an offloaded MoE slower than plain decode | Cap `--spec-draft-n-max 2` and set a `--spec-draft-p-min` floor that suits the drafter (0.7 on Qwen3.8's MTP head) (§19.1) |
| **Drafter evicting experts** | A drafter with good acceptance still makes a 12 GB MoE slower, or plain decode beats it | Try a smaller drafter, a smaller quant, or no drafter; compare expert-cache hit rates (§19.5) |
| **Thinking-budget cap copied from another profile** | A reasoning model cuts `<think>` short even at high effort | Remove the cap and let the model pace itself from `reasoning_effort` (§13.6) |
| **Gen1 ASPM caught by an engine's startup PCIe probe** | Decode ~15 tok/s low after a cold start, fine after a restart | Warm the link before the probe, pin the PCIe split, reject runs that probe below ~20 GB/s (§24) |
| **Not enough free host RAM for a big MoE** | Decode and prompt rereads slow down badly (199 s vs 43 s to reread a 40k chat on NemoChonk) | Close heavy apps, check `free -m`, pin fewer layers (§10.5) |
| **`-ngl 99` passed alongside `--fit on`** | Fitter aborts silently and the server OOMs at load | Use one or the other: let `--fit` place layers, or set `-ngl` and place experts yourself (§10.1) |
| **`GGML_CUDA_GRAPH_OPT=1` with varying context** | Intermittent OOM at long prompts | Set `GGML_CUDA_GRAPH_OPT=0` and A/B it per profile (§17.1) |
| **`vm.swappiness` + model too large for RAM** | TG stalls mid-session | `--load-mode mlock` (non-PLE models only), a smaller model, or more RAM (§15.2) |
| **Speed-only tuning of routing switches** | A faster setup gives subtly worse or looping answers | Turn routing shortcuts off and run the quality gate (§3.1) |
| **`MADV_HUGEPAGE` forced on 40 GB pinned arena** | Hard Linux kernel freeze under memory pressure on a 64 GB host | Remove explicit `MADV_HUGEPAGE` on pinned expert pools; rely on standard kernel THP `[always]` (§7.4) |
| **`--fit-target` too small** | Server passes short benchmarks, then hits CUDA OOM 20 minutes into a long coding session | Increase `--fit-target` to at least `512` MiB (start GPU vision at `2048` MiB) (§10.4) |
| **Vision batch too small** | Older builds abort with a batch assertion on the first image; current builds quietly lower image resolution and log `increase n_ubatch` | Set `--ubatch-size 512` or higher, with `--batch-size` at least as large (§12.2, §20.2) |
{% endwide %}

## Changelog

| Date | Note |
| --- | --- |
| 2026-12-26 | Added how to connect a coding agent, trying open-weight models through a hosted API first, and security notes on GGUF chat templates and agent permissions. |
| 2026-12-24 | Brought the guide up to date with current llama.cpp (load modes, the GPU expert cache, new speculative types, unified KV slots and build options) and my newer models and engines, including corrected Strata speedups. Added an optimization matrix, sections on running one engine per model family, the quality gate, drafter VRAM and GPU clock capping, and restored ik_llama.cpp numbers and other details lost in earlier rewrites. |
| 2026-10-18 | Restored full technical explanations and callouts; added the 3-tier memory hierarchy (VRAM + DDR5 + NVMe `mmap` PLE), the uncompressed `Q8_0` PLE breakthrough (+31.7% decode at 0 MiB VRAM), custom/overfit inference engines ([Strata](/blog/local-inference/strata-on-an-rtx-4070/)) and dynamic per-expert VRAM caching (`74.8 tok/s` at 128k), hybrid linear attention (Gated-DeltaNet 262k context on 12 GB), Greedy vs Thinking Mode sampling (`temp 1.0`), MTP rejection spirals, and the retired `MADV_HUGEPAGE` pinned-memory caveat. |
| 2026-10-01 | Added initial Qwen3.8 MoE notes: benchmark hygiene and the `read_bytes` spill check, dynamic expert caching, K8V4 KV, the PLE/mmap exception, MTP on offloaded MoE, CPU vision encoder, `llama-swap` operations, and upstream kernel work. |
| 2026-08-14 | Restored the TL;DR, problem-based reading map, complete optimization checklist, glossary, and local/cloud framing while retaining corrected `llama.cpp` defaults. |
| 2026-07-17 | Added symptom-first navigation; updated current `--fit`, batch, and Flash Attention defaults; linked L3MS profile evidence and the community-run schema. |
| 2026-06-25 | Added coding-workload metrics, n-gram speculation recipes, `ubatch` sweep guidance, ROCm/HIP and dynamic backend notes, `imatrix`/IQ/Unsloth Dynamic quant guidance, GLM-5.2 PPL/KLD evaluation notes, and a multi-GPU primer. |
| 2026-06-22 | Corrected `mmproj` fitting, separated target and draft KV caches for MTP, removed `LLAMA_SET_ROWS`, and made CUDA graphs an A/B test. |
| 2026-06-21 | Added problem-based reading map, safe starting profiles, and consolidated vision, CUDA graph, hybrid CPU, and MTP guardrails. |
| 2026-06-17 | Added TL;DR, priority checklist, measurement and security sections, and updated `llama.cpp` / LM Studio guidance. |
| 2026-06-12 | Added dedicated sections for QAT quantization and MTP speculative decoding. |
| 2026-04-04 | Initial guide synthesized from L3MS scripts, benchmark runbooks, and model posts. |

## References

- [L3MS: homelab LLM toolkit (scripts, bench runbook, profile dashboard)](https://github.com/carteakey/l3ms)
- [llama.cpp](https://github.com/ggml-org/llama.cpp) ([build guide](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md), [server README](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md), [speculative decoding](https://github.com/ggml-org/llama.cpp/blob/master/docs/speculative.md), [multi-GPU guide](https://github.com/ggml-org/llama.cpp/blob/master/docs/multi-gpu.md), [quantize README](https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md), [MoE expert cache](https://github.com/ggml-org/llama.cpp/blob/master/docs/moe-cache.md))
- [Strata: model-specific inference engine with dynamic expert caching](https://github.com/Niko1221/Strata), [PolyStrata](https://github.com/simplexai-labs/PolyStrata), [chonk.cpp](https://github.com/V3sr/chonk.cpp), and my [MegaChonk](https://github.com/carteakey/megachonk) fork
- [ik_llama.cpp fork](https://github.com/ikawrakow/ik_llama.cpp) and [FOSDEM 2025: History and advances of quantization in llama.cpp](https://archive.fosdem.org/2025/schedule/event/fosdem-2025-5991-history-and-advances-of-quantization-in-llama-cpp/)
- [llama-swap: single-port model router for llama-server and custom runtimes](https://github.com/mostlygeek/llama-swap)
- [Accuracy is Not All You Need (KLD evaluation of quantized LLMs)](https://arxiv.org/abs/2407.09141)
- [Unsloth Dynamic 3.0 GGUFs](https://unsloth.ai/docs/basics/unsloth-dynamic-2.0-ggufs), [Aider Polyglot benchmarks](https://unsloth.ai/docs/basics/unsloth-dynamic-2.0-ggufs/unsloth-dynamic-ggufs-on-aider-polyglot), and [GLM-5.2 KLD discussion](https://huggingface.co/unsloth/GLM-5.2-GGUF/discussions/3)
- [Strata vs llama.cpp: Does It Actually Lose Quality?](/blog/local-inference/strata-vs-llama-cpp/)
- [Running Qwen4-35B-A3B on an RTX 4070](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/)
- [Optimizing Inkling 2 Mini on an RTX 4070](/blog/local-inference/optimizing-inkling-2-mini-on-an-rtx-4070/)
- [Running NemoChonk 95B on a 12 GB GPU](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/)
- [Fitting a Dense 30B on a 12 GB GPU: Muse Glimmer 1.5](/blog/local-inference/muse-glimmer-30b-on-an-rtx-4070/)
- [Unsloth Dynamic vs GSQ-RCO: Testing Qwen3.8-Flash-Next on an RTX 4070](/blog/local-inference/unsloth-dynamic-vs-gsq-quants/)
- [Taking Care of the Silicon You Already Own (GPU clock capping)](/notes/gpu-longevity-and-clock-capping/) and the [power and clock cap snippet](/snippets/nvidia-gpu-power-and-clock-cap.html)
- [Strata on an RTX 4070: 75 tok/s from a 176B Model at 128k Context](/blog/local-inference/strata-on-an-rtx-4070/)
- [The Rise of Overfit Inference Engines](/blog/local-inference/the-rise-of-overfit-inference-engines/)
- [Running Qwen3.8-Flash-Next Locally](/blog/local-inference/running-qwen3-8-flash-next-locally/)
- [Running Qwen3.8-27B Locally: 262k Context on 12 GB VRAM](/blog/local-inference/running-qwen3-8-27b-locally/)
- [Qwen3.8-27B vs Qwen3.8-Flash-Next on 12 GB VRAM](/blog/local-inference/qwen3-8-27b-vs-flash-next/)
- [Running Gemma 4 MTP Locally](/blog/local-inference/running-gemma-4-mtp-locally/) and [Gemma 4 26B QAT + MTP](/blog/local-inference/gemma-4-26b-qat-mtp/)
- [Running Gemma 4 26B-A4B Locally](/blog/local-inference/running-gemma-4-26b-a4b-locally/)
- [Running Qwen3.6-35B-A3B Locally](/blog/local-inference/running-qwen3-6-35b-a3b-locally/)
- [Optimizing Qwen3-Coder-Next Local Inference](/blog/local-inference/optimizing-qwen3-coder-next-local-inference/)
- [Optimizing gpt-oss-120b Local Inference](/blog/local-inference/optimizing-gpt-oss-120b-local-inference/)

