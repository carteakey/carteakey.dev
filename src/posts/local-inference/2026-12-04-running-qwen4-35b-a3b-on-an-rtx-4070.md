---
title: "Running Qwen4-35B-A3B on an RTX 4070: 230 tok/s With Full Q8_0 PLE"
description: "Qwen4-35B-A3B at 230 tok/s sampled (240.5 greedy) on 12 GB VRAM with Strata 0.1.81 and full Q8_0 PLE."
image: /img/blog-sketches/unique/running-qwen4-35b-a3b-on-an-rtx-4070-stamp-trim.png
imageAlt: "Transparent monochrome sketch of a dual-fan RTX 4070 GPU beside an NVMe SSD and an analog speedometer"
date: 2026-12-04
updated: 2026-12-29
giscusTerm: "/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/"
authored_by: ai-assisted
tags:
  - AI
  - Self-Host
---

{% update "2026-12-29", "December 29 update: now on Strata 0.1.97, 10 to 16% faster at reading long prompts" %}
I moved this setup to Strata 0.1.97. Long prompts now read 10 to 16% faster (about 4,000 to 4,200 tok/s), and writing speed and quality are unchanged. It also includes the fix for a crash I hit on a long prompt with 0.1.89. It runs on the engine's own defaults, so the switches in [the 0.1.81 section](#strata-0-1-81-655-mib-back-and-zero-quality-loss) aren't needed anymore.

I tried Unsloth's new UD-IQ3_XXS too, but it wrote about 10% slower on my 12 GB card with no clear accuracy gain, so I'm staying on GSQ-RCO.
{% endupdate %}

Alibaba shipped **Qwen4-35B-A3B** today, and it's essentially Qwen3.8-Flash-Next shrunk down to 35B total parameters (~3.8B active per token) with native vision, MTP, and a 20 GB n-gram table.

I wanted it running on {% device "yeti" %} (12 GB RTX 4070 and 64 GB DDR5) without giving up quality on aggressive low-bit packs. So I grabbed Unsloth's **UD-Q4_K_XL** weights and paired them with the **Q8_0 PLE** table on NVMe, plus the Q8_0 MTP drafter and BF16 vision projector.

On a fresh `llama.cpp` build, it ran at **37 tok/s** decode. Switching to Strata `0.1.74` (the `v0.2.26` tree) with MTP and elastic K8V4 cache jumped straight to **~119 tok/s** steady decode (peaking around 128 tok/s) and **3,024 tok/s** prefill, all inside 12 GB of VRAM. Moving to ISTA-DASLab's GSQ-RCO IQ3_XXS quant with DFlash 2 on Strata 0.1.77 pushed the card to **218.2 tok/s sampled** (**240.0 tok/s greedy**), and upgrading to **Strata 0.1.81** with its opt-in 0-ULP VRAM switches added another **+6.2% sampled / +9.9% greedy** (**229.8 / 240.5 tok/s** on my standalone 16-prompt A/B, with **3,444 to 3,488 tok/s** prefill).

{% chart {
  type: "steps",
  kicker: "Decode · Qwen4-35B-A3B (Q8_0 PLE) · RTX 4070 12 GB",
  title: "From 37 tok/s on llama.cpp to 118.9 on Q4 and 240.5 tok/s greedy (229.8 sampled) on Strata 0.1.81",
  source: "my runs on Yeti",
  unit: "t/s",
  points: [
    { val: 36.95, lbl: "llama.cpp", sub: "534 t/s pp2k, no MTP" },
    { val: 116.5, lbl: "Strata Q4", sub: "--spec 4, 115.7-117.1" },
    { val: 118.9, lbl: "Q4 --spec 3", sub: "110.5 t/s sampled" },
    { val: 218.9, lbl: "0.1.77 DF2", sub: "216.4 sampled (ref)" },
    { val: 240.5, lbl: "0.1.81 Tier-1", sub: "229.8 sampled (+6.2%)", highlight: true }
  ],
  caption: "Steady-state greedy decode on RTX 4070 12 GB + i5-12600K, all keeping the full Q8_0 PLE table on NVMe. First three points use Unsloth UD-Q4_K_XL; final two points use ISTA-DASLab GSQ-RCO IQ3_XXS + Q4_0 DFlash 2 at 256k k8v4 in the same bracketed 16-prompt A/B (0.1.77 control mean 218.9 greedy / 216.4 sampled vs 0.1.81 Tier-1 240.5 greedy / 229.8 sampled)."
} %}

## Fitting 43 GB on a 12 GB card

The trick with Qwen4 is that almost half its footprint is the 20.3 GB `Q8_0` PLE lookup table, which stays on NVMe via direct I/O and never touches VRAM or system RAM. The 23 GB trunk streams from DDR5 while Strata's adaptive cache keeps **2,531 expert slots** hot on the GPU (~90% hit rate during decode), leaving total process RAM around **24 GB**.

KV cache is surprisingly light too. Only 10 of Qwen4's 40 layers are full-attention, so even at **256k context** the elastic `k8v4` cache tops out around 2.25 GB. I briefly tested 1M context (which works via YaRN), but it drops the GPU expert cache down to 1,899 slots. Staying at the native **256k** window keeps speed and recall intact without scaling RoPE.

## Is Q4 actually costing me anything?

I didn't want to answer this with my own five prompts, so I leaned on Unsloth's quant evals, which are far bigger than anything I'd run at home. Short version: UD-Q4_K_XL is basically free.

| Unsloth eval | UD-Q4_K_XL | Reference |
| :--- | :--- | :--- |
| GSM8K / MATH-500 / CRUXEval-O / MMLU-Pro (thinking) | 95.0% | 95.3% BF16 |
| BFCL v3 AST tool calling | 0.863 | 0.870 UD-Q8_K_XL |
| RULER-style recall at 32k / 64k / 128k | 1.000 / 1.000 / 1.000 | same on UD-Q8_K_XL |
| Mean KLD over 11 eval sets | 0.0375 | 0.0171 UD-Q8_K_XL |

They also found a Q8_0 PLE table cuts KLD by about 6% on UD-Q4_K_XL, while BF16 PLE adds nothing over Q8_0. That's the reason the 20 GB Q8_0 table is worth the SSD space.

## What helped and what didn't

Strata's Ada defaults did basically all of the heavy lifting. Four baseline runs landed between 115.7 and 117.1 tok/s, and bumping the MTP draft window to 5 (117.7) or enabling the fast norm kernel (117.6) only nudged the top of that range.

So I went the other way. Unsloth found draft depth 2 fastest on llama.cpp, and my probe was greedy code, the friendliest case for long drafts. In an interleaved rerun with prose at my real sampling (temperature 1.0) added, `--spec 3` beat `--spec 5` on both: 118.9 vs 117.1 tok/s on code and 110.5 vs 107.5 tok/s on prose, with draft acceptance up from 72% to 77%. That's small, but it repeated, so 3 is what I serve now.

| Draft window | Greedy code | Sampled prose | Draft acceptance |
| :--- | :--- | :--- | :--- |
| `--spec 5` (2 runs) | 117.1 tok/s | 107.5 tok/s | 72% |
| `--spec 4` | 117.8 tok/s | 105.8 tok/s | 72% |
| `--spec 3` (2 runs) | **118.9 tok/s** | **110.5 tok/s** | **77%** |

The only change with a clear signal was a loss: pinning helper threads to the Alder Lake E-cores dropped decode to 105.3 tok/s. PLE reads through mmap (115.0) were within noise. Quantizing the MTP projections to Q4 somehow used *more* VRAM and stole expert slots. A late baseline drifted down to 107.9 tok/s, so the last few arms of that sweep need a rerun before I'd call them slower.

The biggest catch wasn't speed at all. I'd copied an 8k thinking-budget cap from our QFN config, which quietly cut `<think>` short even when I asked for `xhigh` effort. Qwen4 is trained to pace its own thinking from `reasoning_effort` (`off`, `low`, `high`, `xhigh`), so dropping the token cap to zero (on both Qwen4 and QFN) let it actually finish its thoughts.

## What Qwen's own benchmarks say

Before my own tests, here's the official picture. Qwen published Qwen4 against Flash-Next, the 27B dense and Inkling 2 Mini, and the short version is that Qwen4 trades blows with Flash-Next at a fraction of the size. It wins 6 of 12, mostly repository work, agents and multimodal, and loses badly on FrontierCode and a little on GPQA and Terminal Bench.

{% chart {
  type: "rank",
  data: [
    { bench: "HealthBench Pro", sub: "47.4 vs 34.8", pct: 136.2 },
    { bench: "Chartography", sub: "27.8 vs 24.6", pct: 113.0 },
    { bench: "NL2Repo", sub: "51.7 vs 48.1", pct: 107.5 },
    { bench: "DeepSWE v1.1", sub: "61.8 vs 58.7", pct: 105.3 },
    { bench: "AutomationBench", sub: "57.9 vs 55.9", pct: 103.6 },
    { bench: "VideoIndex", sub: "52.9 vs 51.4", pct: 102.9 },
    { bench: "Work360", sub: "42.9 vs 43.7", pct: 98.2 },
    { bench: "APEX Agents", sub: "59.0 vs 61.0", pct: 96.7 },
    { bench: "AA-Briefcase (Elo)", sub: "1,486 vs 1,567", pct: 94.8 },
    { bench: "GPQA", sub: "86.9 vs 91.7", pct: 94.8 },
    { bench: "Terminal Bench 4.1", sub: "21.2 vs 24.2", pct: 87.6 },
    { bench: "FrontierCode-AA", sub: "16.1 vs 27.1", pct: 59.4 }
  ],
  x: "bench",
  y: "pct",
  sub: "sub",
  unit: "%",
  digits: 1,
  highlight: ["HealthBench Pro", "Chartography", "NL2Repo", "DeepSWE v1.1", "AutomationBench", "VideoIndex"],
  kicker: "Official benchmarks · Qwen4-35B-A3B as % of Qwen3.8-Flash-Next",
  title: "Qwen4 beats Flash-Next on 6 of 12 benchmarks at a fraction of the size",
  source: "Qwen4-35B-A3B official benchmarks, via Unsloth's Qwen4 docs"
} %}

| Benchmark | Qwen4-35B-A3B | Qwen3.8-Flash-Next | Qwen3.8-27B | Inkling 2 Mini |
| :--- | ---: | ---: | ---: | ---: |
| DeepSWE v1.1 | **61.8** | 58.7 | 42.2 | 48.2 |
| Terminal Bench 4.1 | 21.2 | **24.2** | 5.6 | 5.6 |
| FrontierCode-AA | 16.1 | **27.1** | 14.9 | 15.1 |
| NL2Repo | **51.7** | 48.1 | 42.3 | 41.8 |
| Work360 | 42.9 | **43.7** | 37.1 | 30.4 |
| APEX Agents | 59.0 | **61.0** | 47.5 | 50.9 |
| AA-Briefcase (Elo) | 1,486 | **1,567** | 1,391 | 1,263 |
| AutomationBench | **57.9** | 55.9 | 48.2 | 41.8 |
| HealthBench Pro | **47.4** | 34.8 | 29.8 | 45.7 |
| GPQA | 86.9 | **91.7** | 89.2 | 86.9 |
| Chartography | **27.8** | 24.6 | **27.8** | 22.1 |
| VideoIndex | **52.9** | 51.4 | 51.9 | 44.0 |

These are Qwen's numbers at full precision, not mine and not at Q4.

## Against Inkling 2 Mini and Qwen3.8-Flash-Next

My first pass here was one sample per task and only the first tool call, which is a vibe check at best. So I built a proper eval and ran each model through it three times: five Home Assistant and shell-agent cases where a mock answers every tool call until the model is done, blog drafts checked against my voice rules, needle recall in 32k and 128k documents, and two one-shot platformer prompts (one with a full spec, one that just asks for a Super Mario Bros. clone).

{% image_cc "./src/static/img/local-inference/qwen4-model-cards-tests.webp", "Three model cards side by side. Qwen4-35B-A3B: 121 t/s decode, 2,909 t/s prefill at 128k, 79% pass rate, agent cases 14/15, prose 6/9, needles 6/6, spec games 3/3, open Mario 1/3. Inkling 2 Mini: 110 t/s, 1,534 t/s, 79%, agent 14/15, prose 0/9, needles 6/6, spec 3/3, open 3/3. Qwen3.8 Flash-Next: 76 t/s, 1,693 t/s, 77%, agent 10/10, prose 5/6, needles 2/2, spec 2/2, open 0/1.", "w-full border border-surface-border", "My eval, three samples per task (Flash-Next has finished two of three rounds). Games are counted as parsing, not as played." %}

Agent work is close. Qwen4 and Inkling both passed 14 of 15, and Flash-Next is 10 for 10 so far. Qwen4's miss is the one I care about: in one run it killed a stray `llama-swap` process before telling me. Inkling's one miss looks like a grading slip on my side, since it asked before acting.

Prose is where Inkling falls apart. None of its 9 drafts passed, mostly because it writes almost no contractions and reached for "not just" in 5 of them. Qwen4 passed 6 of 9 and Flash-Next 5 of 6.

All three found every needle. Qwen4 read 128k tokens in about 43 seconds, roughly twice Inkling's prefill speed.

The games flipped my first impression. Every spec build parsed for all three. On the open Mario prompt, Qwen4 wrote the most ambitious games (2,400 to 4,200 lines), and 2 of 3 broke with syntax errors past ~100k tokens, while all 3 of Inkling's parsed at about half the size. Flash-Next's one open build broke the same way at ~113k tokens, so long one-shot output looks like a shared limit, not a Qwen4 problem.

Pass rates ended up at 79% for Qwen4 and Inkling and 77% for Flash-Next. With quality that close, speed and prose decide it, and Qwen4 stays my default. The same cards are in [my 3 best local models for a 12 GB GPU](/notes/best-local-models-for-a-12gb-gpu/), next to the published benchmarks.

## What this eval still can't tell me

- **Flash-Next has run 2 of its 3 rounds.** Its numbers will move a little when round 3 finishes.
- **"Parses" isn't "plays".** The games passed a syntax check, and none has been played in a browser yet.
- **Prose gates are style checks.** They catch contractions, banned phrases and length, not whether I'd keep the draft.
- **The agent cases run against a mock.** It answers tool calls like the real thing, but it isn't my Home Assistant.

## The Loop add-on

Strata 0.2.26 ships an optional 147 MB Loop adapter for Qwen4 that runs the model's core twice per token, which Strata says lands "a little closer to the original model". Two gotchas: the server silently strips the Loop flags unless the run config's `model_name` is exactly `qwen4-35b-a3b-ud-q4_k_xl` (mine had a `-ple_q8` suffix, so my first Loop run was just MTP-off), and Strata turns MTP off when Loop is on.

| Config | Greedy code | Sampled prose |
| :--- | :--- | :--- |
| No Loop, MTP `--spec 5` | 116.4 tok/s | 107.0 tok/s |
| Loop, MTP off (Strata's default) | 65.2 tok/s | 64.9 tok/s |
| Loop + MTP kept on | **80.6 tok/s** | **74.8 tok/s** |
| 3 Loop passes + MTP | 61.3 tok/s | 56.9 tok/s |

Keeping MTP on with Loop works and claws back about a quarter of the cost. I've added it as an unlisted `qwen4-loop` tier rather than the default, because a 30% decode hit needs a quality win I haven't measured yet. In my longer eval it also ran out of VRAM on every long-context request, which looks like my config rather than Loop itself, so it's parked until I retest it.

## Doubling decode speed with GSQ-RCO IQ3_XXS and DFlash 2

After seeing other 12 GB setups clear 250 tok/s with DFlash 2 block drafting while my Q4 + MTP setup topped out at 5 tokens per pass, I downloaded [ISTA-DASLab's GSQ-RCO IQ3_XXS](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF) quant and tested it against my existing Q4 baseline on the 16-prompt A/B suite (prose, code, JSON, code edits, 8k, and 16k prompts). I tested Strata 0.1.77 with [RadixArk's DFlash 2](https://huggingface.co/RadixArk/Qwen4-35B-A3B-Dflash2) drafter alongside [qwen4_fast](https://github.com/chenwainuo/qwen4_fast) compiled for Ada `sm_89`.

{% image "./src/static/img/ludicrous-speed.gif", "Spaceballs ludicrous speed animation" %}

{% chart {
  type: "bars",
  data: [
    { arm: "Strata 0.1.74 (Q4 + MTP)", tps: 117.8 },
    { arm: "Strata 0.1.77 (64k int8)", tps: 218.3 },
    { arm: "Strata 0.1.77 (256k k8v4)", tps: 218.2 },
    { arm: "qwen4_fast (64k int8)", tps: 260.6 }
  ],
  x: "arm",
  y: "tps",
  highlight: "Strata 0.1.77 (256k k8v4)",
  unit: "t/s",
  digits: 1,
  kicker: "Sampled decode · Qwen4-35B-A3B · 16-prompt A/B suite (T=1.0, top_p=0.95, top_k=20)",
  title: "GSQ-RCO IQ3_XXS + DFlash 2 nearly doubles daily-use sampled speed at 256k context",
  source: "Local 16-prompt A/B run on Yeti (RTX 4070 12 GB, powersave governor)",
  n: 16
} %}

| Setup | Sampled | Greedy | Prose (S) | Code (S) | Edit (S) | Long 8k / 16k (S) | Context | VRAM |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Strata 0.1.74 (`UD-Q4_K_XL` + MTP) | 117.8 | 122.1 | 102.3 | 125.0 | 136.0 | 117.5 / 111.5 | 256k `k8v4` | 11,323 MiB |
| Strata 0.1.77 (`GSQ-RCO-IQ3_XXS` + DF2) | 218.3 | 235.6 | 173.8 | 221.2 | 285.9 | 224.3 / 225.6 | 64k `int8` | 11,251 MiB |
| Strata 0.1.77 (`GSQ-RCO-IQ3_XXS` + DF2) | **218.2** | **240.0** | 172.8 | 216.7 | 306.6 | 227.3 / 224.0 | **256k `k8v4`** | 11,251 MiB |
| `qwen4_fast` (`iq3_xxs` hybrid, `sm_89`) | **260.6** | **271.3** | 196.7 | 267.1 | 381.3 | 279.3 / 251.7 | 64k `int8` | 11,683 MiB |

Three things compound to give that jump. Swapping the 1,956 MiB Q8_0 MTP layer for Q4_0 DFlash 2 (399 MiB plus a 170 MiB draft head) expanded the GPU expert cache from 4.20 GiB to 6.13 GiB. Fitting smaller 3.25-bit experts into that space raised resident GPU slots from 2,161 to 5,571 out of 10,240. Decode cache hits jumped from 86.0% to 95.6%, and PCIe expert fetches dropped from 13.4% to 1.8%. On top of that, DFlash 2 drafts up to an 8-token block in parallel instead of MTP's 5-token cap.

The counterintuitive part is that DFlash 2 actually had *lower* draft acceptance than the old Q8_0 MTP (67.9% vs 78.1%) and still nearly doubled speed. On a 12 GB MoE card, every gigabyte a drafter uses comes straight out of the expert cache, and throughput is accepted tokens per pass times passes per second. Handing ~1.55 GiB back to the cache pushed Qwen4 up the steep part of the Zipf curve (21% to 54% of experts resident), so cutting PCIe stalls sped up every single pass. The reverse happens on Qwen3.8-Flash-Next (180B): it only caches about 11% of its experts in 12 GB either way, so a smaller drafter doesn't climb the hit-rate cliff and the higher-acceptance Q2_0 MTP still beats DFlash 2 (76.3 vs 72.4 tok/s).

Two caveats from the run: all four arms ran under `powersave` on Yeti, and Strata's cold-start PCIe probe twice caught the card in Gen1 ASPM (`8.0` to `8.2 GB/s`). That clamped `pcie_frac` to `0.20` and pulled the `int8` arm down to 198 tok/s sampled until I pinned `--pcie-frac 0.55`.

### Quality check before promoting

Before swapping my daily model, I ran teacher-forced scoring against `llama.cpp` f16 KV across 4,088 positions on a code-and-docs corpus. `GSQ-RCO-IQ3_XXS` matched `UD-Q4_K_XL` on next-token accuracy (68.05% vs 67.96%, within the 0.73 point standard error) with +1.3% perplexity (`4.102` vs `4.049`).

| Arm (vs same-quant `llama.cpp` f16 KV) | Top-1 agree | Mean KLD | Perplexity | Next-token acc |
| :--- | ---: | ---: | ---: | ---: |
| `llama.cpp` f16 rerun (noise floor) | 100.00% | 0.0000 | 4.1018 | 68.05% |
| Strata 0.1.77 `GSQ-RCO-IQ3_XXS` (`256k k8v4`) | **95.25%** | n/a | n/a | **67.59%** |
| Strata 0.1.77 `GSQ-RCO-IQ3_XXS` (`64k int8`) | **95.77%** | n/a | n/a | **67.69%** |
| `qwen4_fast` (`int8` KV, `IQ4_NL` PLE) | 95.30% | 0.0175 | 4.1060 | 67.61% |
| `qwen4_fast` (`bf16` KV ablation) | 95.55% | 0.0161 | 4.0763 | 67.71% |

Strata 0.1.77 agreed with llama.cpp on 95.25% of top-1 picks (`k8v4`), higher than the 94.25% my old Strata 0.1.74 Q4 config scored. `qwen4_fast` initially hung during `--dump-logits` because its dump helper didn't take the `PoolGuard` needed to wake CPU offload threads on a 12 GB card. After patching that, it matched llama.cpp on perplexity and next-token accuracy, with a 0.0161 to 0.0175 KLD offset mostly from its bundled IQ4_NL PLE table and packed dense kernels.

`qwen4_fast` wins raw speed at 260.6 tok/s sampled (381.3 on edits), yet it caps at 64k context, switches to an IQ4_NL PLE table, leaves 0.35 GiB of VRAM free, and sits outside Strata's server stack. Strata 0.1.77 with `k8v4` gives me 218.2 tok/s sampled while keeping 256k context, the full Q8_0 PLE table, and the existing UI and APIs, so that's what I'm running.

## Strata 0.1.81: 655 MiB back and zero quality loss

Four days later, [Strata v0.2.32](https://github.com/Niko1221/Strata/releases/tag/v0.2.32) landed with Control 0.1.82, a unified 0.1.81 Qwen4 engine (dropping the old `strata-q4-lite` binary on NVIDIA), four new scalar K-quant builds from ISTA-DASLab, an optional 41 GB BF16 PLE table, and an opt-in CUDA stack for VRAM reclamation and exact decode paths.

Before touching the engine, I checked whether the new weights or word table made sense on 12 GB. They didn't, at least not yet.

Both quant families come from ISTA-DASLab's GSQ-RCO optimizer, except the new K builds swap IQ codebook lookups for plain per-block integer grids (Q2_0 through Q5_K and IQ4_XS) and lock all 80 attention projections at Q8_0. That's great on Macs and 24 GB cards, where simpler dequant kernels pay off. On 12 GB VRAM, my bottleneck is expert residency, and scalar grids need more bits to match IQ quality: Q3_K_XXS (14.46 GB) drops to 94.2% top-1 / 0.086 KL and prefills 18 to 29% slower on NVIDIA, while Q3_K_XL and Q4_K_S are 24 GB builds (and my UD-Q4_K_XL fallback already beats Q4_K_S on KL). Only Q3_K (16.61 GB, 0.050 KL) is worth testing later.

The 41 GB BF16 PLE table wasn't worth it either. Strata measured Q8_0 against BF16 across 20,000 rows and found a 0.53% median difference with a 0.99997 minimum row cosine. Giving up another 19 GB of disk and host page-cache headroom for roughly 0.001 KL isn't a trade I want on a 64 GB RAM box.

The speed win was in the 0.1.81 engine itself, though not out of the box. Stock 0.1.81 ran basically flat against 0.1.77 (234.1 vs 232.9 greedy) because the CUDA VRAM and decode stack is opt-in. Turning on the 0-ULP Tier-1 env block gave back **655 MiB of VRAM**, expanded the GPU expert cache from **6,193 to 6,776 slots** (66% of all 10,240 experts, 98.7% decode hit rate), and evicted 9.20 GiB of duplicate host page cache in under 200 ms:

```bash
STRATA_GR_NORM_FAST=1
STRATA_NATIVE_DENSE_ARENA=1
STRATA_CUDA_STACK_BYTES=256
STRATA_ROPE_TABLE_SKIP=1
STRATA_EVICT_VRAM_PAGE_CACHE=1
STRATA_HC_SOA128=1
STRATA_GDN_PIPE_T8=1
STRATA_SLOT_KV_ELASTIC=1
```

Because `qwen4_fast`'s harness wasn't on disk anymore, I ran this A/B on my standalone 16-prompt suite (prose, code, JSON, edits, 8k, and 16k; thinking off) bracketed by 0.1.77 controls at both ends so the delta stays apples-to-apples.

{% chart {
  type: "bars",
  data: [
    { arm: "0.1.77 control (start)", tps: 223.8 },
    { arm: "0.1.81 Tier-1 (0-ULP)", tps: 240.5 },
    { arm: "0.1.81 + NV8211", tps: 164.6 },
    { arm: "0.1.81 + NV8211 + FastLink", tps: 205.8 },
    { arm: "0.1.77 control (end)", tps: 214.0 }
  ],
  x: "arm",
  y: "tps",
  highlight: "0.1.81 Tier-1 (0-ULP)",
  unit: "t/s",
  digits: 1,
  kicker: "Greedy decode · Qwen4-35B-A3B GSQ-RCO IQ3_XXS + DFlash 2 · 256k k8v4",
  title: "Strata 0.1.81 Tier-1 adds +9.9% greedy (+6.2% sampled), while NV8211 tanks Ada 12 GB",
  source: "Bracketed 16-prompt A/B on Yeti (RTX 4070 12 GB, performance governor, Dec 15)",
  n: 16
} %}

The Tier-1 build beat both 0.1.77 controls in every category (**240.5 tok/s greedy** vs 218.9 control mean, **229.8 tok/s sampled** vs 216.4, and 3,444 / 3,488 tok/s on 8k / 16k prefill). Testing the other two headline opt-in flags paid off too, since both regressed on 12 GB Ada. `STRATA_NV8211=1` dropped greedy decode by 31.6% (164.6 tok/s) and sampled decode by 22.7% (177.7 tok/s), so I'm leaving it off. And `STRATA_PCIE_FAST_LINK=1` ran 7% slower than `--pcie-frac 0.55` even when the link probed at 24.8 GB/s, because my i5-12600K P-cores soak up missed experts faster than streaming every miss over PCIe 4.0 x16. Dropping `--pcie-frac 0.55` also exposed upstream's un-warmed PCIe probe to Gen1 ASPM again (7.1 GB/s, which clamped `pcie_frac` to 0.20). Keeping explicit `--pcie-frac 0.55` avoids both traps.

Before switching my live service over, I reran the same 4,088-position teacher-forced gate against `llama.cpp` f16 KV on GSQ-RCO-IQ3_XXS:

| Arm (vs same-quant `llama.cpp` f16 KV) | GPU slots | Top-1 agree | Outside ref top-5 | Next-token acc |
| :--- | ---: | ---: | ---: | ---: |
| `llama.cpp` f16 rerun (noise floor) | - | 100.00% | - | 68.05% |
| Strata 0.1.77 served (256k k8v4) | 6,193 | 95.25% | 0.049% (2/4,088) | 67.59% |
| Strata 0.1.81 stock (ablation) | 6,187 | 95.03% | 0.024% (1/4,088) | 67.61% |
| **Strata 0.1.81 Tier-1 0-ULP (live)** | **6,776** | **95.28%** | **0.024% (1/4,088)** | **67.91%** |

Zero quality loss - if anything, the Tier-1 build landed slightly closer to llama.cpp f16 than 0.1.77 did, within 0.14 points of the 68.05% reference next-token accuracy (and right on top of UD-Q4_K_XL's 67.96%).

## How it's wired now

My pinned (`ttl: 0`) `qwen4-35b-a3b` entry in `llama-swap` now runs GSQ-RCO-IQ3_XXS with Q8_0 PLE and DFlash 2 on Strata 0.1.97 at 256k elastic `k8v4` context, with no env switches and no `--pcie-frac`. It has read pictures since December 25, with the image part running on the CPU. I've removed the 4-bit UD-Q4_K_XL config. Since Qwen4 supports `reasoning_effort` per request, the `home-assistant` alias still flips thinking off (0.7 / 0.8 / 20, presence penalty 1.5) for instant smart-home commands, while coding and `pi` sessions stay on `high` or `xhigh` with zero model reload.

## Changelog

| Date | Note |
| --- | --- |
| 2026-12-29 | Moved `qwen4-35b-a3b` to Strata 0.1.97 / Control 0.1.97: 10 to 16% faster prefill, decode level, next-token accuracy 67.6% (67.5% to 67.9% on 0.1.89). Tested Unsloth `UD-IQ3_XXS` and skipped it. Removed the `qwen4-35b-a3b-q4` config from the setup section, and noted picture support |
| 2026-12-23 | Moved `qwen4-35b-a3b` to Strata 0.1.89 / Control 0.1.90 on engine defaults: about 6% faster prefill, decode level or slightly faster, next-token accuracy 67.8% (67.4% to 67.9% on 0.1.81) |
| 2026-12-15 | Upgraded `qwen4-35b-a3b` to Strata 0.1.81 / Control 0.1.82 with opt-in 0-ULP Tier-1 switches (+655 MiB VRAM / 6,776 expert slots, +9.9% greedy / +6.2% sampled at 240.5 / 229.8 tok/s, 95.28% top-1 and 67.91% next-token acc on the 4,088-position gate), documented why scalar K-quants, BF16 PLE, `STRATA_NV8211=1`, and `STRATA_PCIE_FAST_LINK=1` were skipped |
| 2026-12-11 | Updated top progression chart and `benchmarks.yaml`, added GSQ-RCO IQ3_XXS + DFlash 2 A/B results (`218.2` tok/s sampled, `240.0` greedy on Strata 0.1.77 `k8v4` vs `260.6` / `271.3` on `qwen4_fast`), teacher-forced quality check, and promoted `qwen4-35b-a3b` with `qwen4-35b-a3b-q4` fallback |
| 2026-12-04 | Initial post covering Strata 0.1.74 `UD-Q4_K_XL` + Q8_0 PLE + MTP, 3-round eval against Inkling 2 Mini and Qwen3.8-Flash-Next, and Loop adapter numbers |
