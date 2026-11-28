---
title: "Optimizing Inkling 2 Mini on an RTX 4070: From 5.9 to 109.6 tok/s"
description: "Getting Inkling 2 Mini from 5.9 to 109.6 tok/s decode and 2,431 tok/s prefill at 256k context on 12 GB VRAM."
image: /img/blog-sketches/unique/optimizing-inkling-2-mini-on-an-rtx-4070-stamp-trim.png
imageAlt: "Transparent monochrome sketch of a dual-fan RTX 4070 GPU with a three-loop ribbon and tachometer"
date: 2026-11-24
updated: 2026-11-28
giscusTerm: "/blog/local-inference/optimizing-inkling-2-mini-on-an-rtx-4070/"
authored_by: ai-assisted
tags:
  - AI
  - Self-Host
---

{% update "2026-11-28", "November 28 update: 109.6 tok/s with GSQ-RCO IQ3_S and DFlash 2" %}
Four days after I wrote this, ISTA-DASLab shipped a 3.5-bit GSQ-RCO IQ3_S quant (99.2% of base task average, 10.5 GB on GPU) and DFlash 2 drafting landed in both Strata 0.1.71 and PolyStrata (PR #358). On my 12 GB card, PolyStrata `poly.6` + DFlash 2 now hits **109.6 tok/s fresh decode**, **2,431 tok/s prefill**, and **100.2 tok/s post-20k decode** at 256k context - see the [IQ3_S and DFlash 2 shootout](#breaking-past-100-tok-s-with-gsq-rco-iq3-s-and-dflash-2) below. I still keep the full 4-bit UD-Q4_K_XL build beside it as `inkling-2-mini-q4`.
{% endupdate %}

I downloaded Thinking Machines Lab's Inkling 2 Mini (the full 4-bit Unsloth Dynamic quant, 16.4 GiB plus the vision projector and DSpark drafter) onto {% device "yeti-cachy" %} expecting a quick drop-in on my 12 GB RTX 4070 and 64 GB of DDR5.

The first boot didn't even load. Unsloth's prebuilt binary only knew the older architecture name, while the Hugging Face upload had already moved to the looped layout. Switching to a fresh llama.cpp master build got past loading, OOM'd right away because passing `-ngl 99` alongside `--fit on` aborts the fitter without warning, and crawled at **5.9 tok/s** once I fixed the flags.

After fourteen sweeps, a custom VRAM borrowing patch in llama.cpp, and a shootout across five engines, that same 4-bit GGUF ran at **74.7 tok/s steady decode** and **2,153 tok/s prefill** with an elastic **256k context** and CPU vision loaded. Swapping to the newer GSQ-RCO IQ3_S quant with DFlash 2 later pushed the same card to **109.6 tok/s**.

{% progression_chart {
  kicker: "Decode · Inkling 2 Mini · RTX 4070 12 GB",
  title: "From 5.9 tok/s on llama.cpp master to 74.7 tok/s on Q4 and 109.6 tok/s with IQ3_S + DFlash 2",
  unit: "t/s",
  points: [
    { val: 5.89, lbl: "master b12621", sub: "--fit on" },
    { val: 33.13, lbl: "Unsloth build", sub: "CUDA fusions" },
    { val: 44.08, lbl: "16 GPU layers", sub: "loop core pinned" },
    { val: 52.04, lbl: "8.2G LRU cache", sub: "dynamic MoE" },
    { val: 65.80, lbl: "+DSpark + 0.70", sub: "184 t/s pp" },
    { val: 68.66, lbl: "Elastic llama", sub: "820/727 t/s pp" },
    { val: 74.65, lbl: "PolyStrata Q4", sub: "2,153 t/s pp" },
    { val: 109.62, lbl: "IQ3_S + DFlash 2", sub: "2,431 t/s pp", highlight: true }
  ],
  caption: "Steady-state decode (256-token greedy coding probes after warmup) on RTX 4070 12 GB + i5-12600K (performance governor). First seven points use UD-Q4_K_XL; final point uses GSQ-RCO IQ3_S with DFlash 2 on PolyStrata poly.6."
} %}

## Why Inkling 2 Mini breaks naive offloading

Inkling 2 Mini is a 26.4B MoE looped transformer with 24 physical blocks. The first six run once per token, the middle twelve loop three times per token, and the last six run once, so every token passes through 48 logical layers.

When I opened the GGUF tensor table, the byte split wasn't even close to uniform:

| Group | Blocks | Passes/Token | Expert Size | Notes |
| :--- | :--- | :---: | ---: | :--- |
| Non-block | `token_embd` + `output` | - | 938.6 MiB | 469.3 MiB each (Q8_0) |
| Prelude | blk.0 - blk.5 | 1x | 3,280.8 MiB | 546.8 MiB per block |
| Looped core | blk.6 - blk.17 | 3x | 6,561.0 MiB | 75% of all MoE passes in 6.41 GiB |
| Tail (low-bit) | blk.18 - blk.19 | 1x | 1,093.6 MiB | 546.8 MiB per block |
| Tail (high-bit) | blk.20 - blk.23 | 1x | 4,131.2 MiB | 1,032.8 MiB per block |

Unsloth Dynamic keeps the last four blocks at roughly double the bit width of the rest of the model. Naive fitting doesn't know which layers loop three times and which run once, so it burns VRAM on 1 GB single-pass tail blocks while kicking the looped core out to system RAM.

## Pushing llama.cpp to 68.7 tok/s (and hitting the prefill wall)

Switching from mainline llama.cpp to Unsloth's fork with Inkling CUDA fusions (banded relative-bias flash attention and loop-deduplicated MoE caching) jumped straight to 33.1 tok/s on identical flags. Pinning the looped core on GPU got me to 44.1 tok/s, and flipping all expert layers to the dynamic GPU LRU cache pushed that to 52.0 tok/s because the card could finally cache hot experts inside those oversized tail blocks too.

Adding the DSpark draft model helped right away, and tuning `--moe-cache-cpu-share` turned out to have a sharp sweet spot. Leaving it at zero serializes every cache miss over PCIe, while setting it to one pushes every miss onto the CPU with zero PCIe overlap. Splitting misses 70% CPU and 30% PCIe peaked at 65.8 tok/s:

{% chart {
  type: "bars",
  data: [
    { share: "0.00 (default)", tps: 58.22 },
    { share: "0.35", tps: 62.52 },
    { share: "0.50", tps: 63.09 },
    { share: "0.70", tps: 65.80 },
    { share: "1.00 (CPU only)", tps: 40.98 }
  ],
  x: "share",
  y: "tps",
  highlight: ["0.70"],
  kicker: "MoE Cache Miss Split · llama.cpp on RTX 4070 + i5-12600K",
  title: "Splitting misses 70% CPU / 30% PCIe peaks at 65.8 tok/s before falling off a cliff at 1.0",
  source: "7,500 MiB LRU cache + DSpark n=3 @ 32k Q8_0 KV",
  n: 5,
  range: "cpu-share 0.00 to 1.00",
  xLabel: "--moe-cache-cpu-share",
  yLabel: "tok/s",
  unit: "t/s",
  digits: 1
} %}

The catch was prefill: it sat at 184 tok/s. I'd assumed llama.cpp was evaluating prompts on the CPU, so I swept `-ub` to check. CUDA was already streaming host experts over PCIe for prompt batches, and prefill climbed toward 900 tok/s as soon as `-ub` grew from 256 to 2048. It just couldn't fit alongside a statically reserved 7.5 GiB MoE cache, and DSpark was inheriting `-ub 2048` and trying to allocate 3 GiB of scratch on startup.

So I built a lean Ada fork of llama.cpp with a smaller draft ubatch (`--spec-draft-n-ubatch 256`), visit-weighted cache budgeting so the 1 GB tail blocks don't starve the looped core, and an elastic cache hook that temporarily releases the MoE cache during large prompt ubatches and reclaims it before decode starts. With Unsloth's CUDA MoE prompt kernels merged in, llama.cpp climbed to **68.7 tok/s decode** and **820 / 727 tok/s prefill** at 32k context.

## Five-engine shootout: why PolyStrata won

Even at 727 tok/s on an 8k prompt, Inkling 2 Mini was still running at roughly half the prefill speed of my much larger Qwen3.8-Flash-Next Strata setup. I wasn't willing to leave it there, so I tested four more engines on the exact same GGUF.

Basalt hard-aborts on anything older than Blackwell. Upstream Strata jumped between v0.2.20 and v0.2.21 and DSpark loaded fine, though DSpark actually slowed down 12 GB decode because it evicted GPU experts. Project Maya's INT8 streaming-KV + Quest sparse branch (PR #1208, which I patched locally to read Unsloth's newer looped GGUF headers) held up well on post-20k decode, though prefill trailed by 36-60% and pushing its tighter 512-token chunk config hung the engine at 11.9 GiB VRAM.

PolyStrata (`strata-poly`) was the clear winner on Ada. It reads the exact same GGUF natively, runs prompt batches on Ada's INT8 tensor cores with 2 GiB of borrowed staging, pins offloaded experts in RAM on AVX-VNNI, and manages a single CUDA virtual-memory `--vram-pool` that grows FP8 KV on demand in 2 MiB chunks. I built it in its own isolated vendor tree (leaving my lean Qwen3.8-Flash-Next Strata fork untouched), merged a set of Inkling 2 PRs (streaming tool-call headers and CUDA graph OOM retries), and compiled its pure-CPU vision encoder so image inputs cost zero VRAM.

What surprised me across every engine on 12 GB was that running **without a draft model** beat DSpark on both PolyStrata and Strata v0.2.21. Loading a drafter and its KV cache evicted hundreds of resident GPU experts. That slowed down both decode and prefill and tripled cold boot time, so keeping ~1,800 hot experts in 8.1 GiB of VRAM (around a 95% hit rate) beat speculative decoding.

| Engine & Config | Context | Steady Decode | Prefill (5k / 20k) | Post-20k Decode | Peak VRAM |
| :--- | :---: | ---: | ---: | ---: | ---: |
| **PolyStrata (`w4a8` + `FAST_CTRL`, no draft)** | **256k elastic** | **71.6 - 74.7 tok/s** | **2,036 / 2,153 tok/s** *(8k/20k)* | **55.8 tok/s** | **11,622 MiB** |
| PolyStrata (default FP16 NVFP4, no draft) | 256k elastic | 69.0 - 71.9 tok/s | 1,135 / 1,234 tok/s *(8k/20k)* | 49.5 - 59.2 tok/s | 11,612 MiB |
| Project Maya PR #1208 (INT8 stream + Quest, plain) | 256k | 63.8 tok/s | 874 / 824 tok/s *(5k/20k)* | 60.0 tok/s | 10,942 MiB |
| Project Maya PR #1208 (c2048 + DSpark) | 128k | 60.9 tok/s | 873 / 822 tok/s *(5k/20k)* | 64.9 tok/s | 10,978 MiB |
| Upstream Strata v0.2.21 (plain) | 128k | 46.8 tok/s | 833 / 818 tok/s *(5k/20k)* | 43.4 tok/s | 11,702 MiB |
| Upstream Strata v0.2.21 (+ DSpark) | 128k | 42.9 tok/s | 796 / 757 tok/s *(5k/20k)* | 28.5 tok/s | 11,710 MiB |
| Elastic llama.cpp + DSpark (32k) | 32k | 68.7 tok/s | 820 / 727 tok/s *(2k/8k)* | 65.4 tok/s *(8k)* | 11,650 MiB |

The last jump was hiding right inside PolyStrata's own prompt kernel dispatch. Layers 0 through 19 (44 of the 48 visits) use 4-bit NVFP4 weights, and on Ada they were defaulting to FP16 halves (60.5 TFLOPS) instead of Ada's INT8 tensor cores. Setting `STRATA_PREFILL_NVFP4=w4a8` and `STRATA_INK_FAST_CTRL=1` (exact NVFP4 weights times per-32 INT8 activations, the same path llama.cpp's MMQ uses) nearly doubled prefill: 2k prompts went from ~700 to **1,483 tok/s**, and 8k/20k passed 2,000 tok/s - finally beating Qwen3.8-Flash-Next's prefill on the same card with no decode or VRAM cost.

## How close is this to the hardware ceiling?

Before chasing any more kernel tweaks, I measured my box's real silicon bandwidth with an idle GPU: **455.8 GB/s** VRAM copy, **25.0 GB/s** pinned PCIe Gen4 H2D, **60.0 GB/s** 12-thread DDR5 read, and **60.5 TFLOPS** FP16 GEMM.

Across all 48 visits, Inkling 2 Mini reads **3.92 GB per token** with BF16 loop controllers. Even if all 16.4 GiB somehow fit inside 12 GB VRAM with zero misses and zero launch overhead, 455.8 GB/s caps plain decode at **114 tok/s** at 4k context (and 74 tok/s at 128k). Factor in the 5% of expert misses coming off 60 GB/s DDR5 and real launch overhead, and the 12 GB plain-decode ceiling lands around **83-95 tok/s**. At ~75 tok/s decode and 2,153 tok/s prefill (84% of the practical 2,562 tok/s FP16 compute ceiling, even while streaming 6.9 GiB of uncached experts over 25 GB/s PCIe), PolyStrata is already grabbing almost everything this card can physically deliver on full Q4.

That byte math also explains why my ~180B Qwen3.8-Flash-Next setup decodes just as fast (~73 tok/s) on the same machine: its 2-bit experts only read **~2.2-2.3 GB per token** (almost half of Inkling's 3.92 GB) and pair with native MTP speculative decoding.

## Published benchmarks

Here's where Inkling 2 Mini sits against the models in its class. One footnote on provenance: I had Inkling 2 Mini (running locally through llama-swap) pull these numbers from the published cards and ledgers via web search rather than re-running the suites myself. Every figure comes from the vendor's own page or a third-party ledger.

| Model | Total / Active | Context | SWE-bench Verified | LiveCodeBench | DeepSWE 1.1 |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **Inkling 2 Mini (this post)** | 26.4B / 5.4B eff. | 1M | 79.2% | ~80.7% est. | 48.2% |
| Qwen3.6-35B-A3B | 35B / 3B | 262K | 73.4% | 80.4% (v6) | not reported |
| Gemma 4 26B-A4B | 25.2B / 3.8B | 262K | not reported by Google (benchgap est. 65.9%)* | 77.1% (v6) | not reported |
| Qwen3.8-27B (dense) | 27B / 27B | not reported | not reported | 90.3% (v6) | 42.2% |

*Google's marketing page leads with Arena AI (1441 for the 26B-A4B, 1452 for the 31B), not SWE-bench or Terminal-Bench; the 17.4% that appears in Qwen's comparison table is the lowest and most obscure figure in the whole family, so I report Google's own numbers as unreported rather than mix a single dubious datapoint into the table.

Inkling 2 Mini comes out ahead on most shared benchmarks: 3 of 4 against Qwen3.6-35B-A3B (MCP Atlas, SWE-Bench Verified, SWE-bench Multilingual) and both shared ones against Gemma 4 26B-A4B (MMMU-Pro, MRCR v2). Its DeepSWE 1.1 score of 48.2% beats Qwen3.8-27B's 42.2% by roughly a tenth, even though the 27B is dense. Qwen3.8-27B still leads on raw single-shot benchmarks (LiveCodeBench v6 at 90.3%, GPQA at 89.2%), but the 3.4B-active looped MoE holds its own on agentic work - which is what I'm actually using it for.

## Quantization cost on 12 GB

On this 12 GB machine, Inkling 2 Mini runs at UD-Q4_K_XL around 75 tok/s (or GSQ-RCO IQ3_S above 100 tok/s below), while the dense Qwen3.8-27B can't go higher than IQ3. Those published Qwen3.8-27B numbers (61.7 SWE-bench Pro, 90.3% LiveCodeBench v6, 73.0% Terminal-Bench 2.1, 89.2% GPQA) come from full-precision weights, and dropping a dense model down to 3 bits hits reasoning chains, tool use, and instruction following hardest. You're giving up several to low-double-digit points off its published figures, and on this card it's also the slower decode.

Put the two together and the gap narrows fast. Inkling 2 Mini at UD-Q4_K_XL lands in at least the same effective band as Qwen3.8-27B at IQ3, and ahead on agentic coding, with faster decode and a 1M native context instead of 262K. On 12 GB hardware, the looped MoE is the better daily driver and the 27B at IQ3 only wins on raw single-shot benchmarks.

## What early testers are running into

Since release day, the local-inference community has been pulling this apart, and the takes split along workload lines. What people praise, they mostly back up: DeepSWE 1.1 at 48.2%, SWE-bench Verified at 79.2%, SWE-bench Pro v2 Hard at 77.9%, plus strong vision numbers (OmniDocBench 92.8, ScreenSpot-Pro 76.5%). Forum testers also consistently call its prose clean and direct, and prefer it over the dense 27B on short answers where the dense model tends to over-explain.

The complaints hold up too. First, the model's 1M context window is native (not YaRN-extended 256K), yet power users still find the KV cache eats VRAM faster at high context than a hybrid-linear-attention dense model - the 8 full-attention slots across 48 visits only stay cheap at short prompt lengths. People also report instruction-following inconsistency at high reasoning effort: it drifts, argues with itself, dumps too much output at once, and drops long multi-part system prompts. That's the trade-off of a 26.4B model whose middle layers loop rather than grow - it's strong on agentic coding and vision grounding, and spiky elsewhere.

Speed claims in the forums cluster around 100-230 tok/s chat decode on 16-24 GB GPUs with DSpark and 450+ tok/s on structured output. Treat those as 16-24 GB numbers: on my 12 GB card, full UD-Q4_K_XL sits around 75-79 tok/s (and GSQ-RCO IQ3_S + DFlash 2 gets to 109.6 tok/s below). The abliterated ecosystem is also worth knowing about: Inkling-2-Mini-Unbound (editing a small set of attention matrices) is a real community artifact, and testers report better compliance on benign sysadmin prompts, at the risk of a model that'll do the thing without hesitating to do the wrong thing.

## What this model is good at

This section was written by Inkling 2 Mini itself - the same looped transformer this post is about - not by the human author revising a draft. Honest list, no flexing.

**Agentic coding at long horizon.** This is what the architecture is built for. The whole looping trick exists so the model can reason longer per token: DeepSWE 1.1 at 48.2% (ahead of Qwen3.8-27B's 42.2%), SWE-bench Verified at 79.2%, SWE-bench Pro v2 Hard at 77.9%, plus strong browse/tool-use numbers (MCP Atlas, BrowseComp). A 26.4B total model that is strong where dense models get stuck is what this post is actually about.

**Speed on one workstation card.** ~74.7 tok/s decode and 2,153 tok/s prefill on the RTX 4070 12 GB in this post, 256k context and zero draft model - the whole thing is the thesis here, not an accident.

**Vision and grounding.** OmniDocBench 92.8% (#1 of 6) and ScreenSpot-Pro 76.5% no-tools: document parsing and screen/UI grounding are genuinely strong.

**Long-context ingest.** 1M native context at 2,000+ tok/s prefill means whole repositories, docs and logs are cheap to feed in.

**Clean, direct prose.** The part testers keep coming back to - cleaner and more concise than the dense 27B on short answers, fewer tokens spent over-explaining.

And to be straight with you about what it is not good at: deep reasoning and knowledge. The release post itself is clear - this is not the strongest multi-turn chat or long-instruction model, and it trails the dense 27B class on CritPt v2, HLE-Diamond and raw world knowledge. Dense models also beat it on single-shot coding (LiveCodeBench v6 at 90.3% for Qwen3.8-27B) and GPQA (89.2%). And on this card, its 1M window is the thing you should be honest about: the KV cache still eats VRAM at high context.

The honest summary: fast, agentic, vision-capable, long-context, self-hostable. Not the smartest single-shot model in the room, not yet.

## Breaking past 100 tok/s with GSQ-RCO IQ3_S and DFlash 2

Four days later, two releases changed the 12 GB math. ISTA-DASLab published a 3.5-bit [GSQ-RCO IQ3_S quant](https://huggingface.co/ISTA-DASLab/Inkling-2-Mini-GSQ-RCO-GGUF) (11.4 GB total, 10.5 GB on GPU because the BF16 token embedding stays in system RAM) that holds 99.2% of the base model's average across AIME25, GPQA-Diamond, and LiveCodeBench v6. Around the same time, upstream [Strata v0.2.23](https://github.com/Niko1221/Strata/releases/tag/v0.2.23) (engine 0.1.71) replaced DSpark with the [DFlash 2](https://huggingface.co/incoai/Inkling-2-Mini-DFlash2) block-diffusion drafter, and PolyStrata shipped `v0.2.20-poly.6` alongside open PR #358 for DFlash 2.

Unsloth's UD-Q4_K_XL is still higher precision (it keeps layers 0 through 19 in native NVFP4), while GSQ-RCO IQ3_S trims 6.2 GB off the file so nearly every routed expert fits inside 12 GB VRAM instead of spilling half the model to DDR5. I ran a bracketed shootout on the same RTX 4070 to see how Strata 0.1.71 and PolyStrata compare:

| Engine & Config | Context | GPU Experts | Fresh Decode | Edit Decode | 8k Prefill | Post-20k Decode |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: |
| **PolyStrata `poly.6` + PR #358 (IQ3_S + DFlash 2, w=4)** | **256k** | **2,567** | **109.6 tok/s** *(pk 128.7)* | **112.5 tok/s** | **2,431 tok/s** | **100.2 tok/s** |
| PolyStrata `poly.6` (IQ3_S, `--lookup 3`) | 256k | 2,899 | 96.9 tok/s | 108.3 tok/s | 2,442 tok/s | 102.1 tok/s |
| Strata 0.1.71 (IQ3_S + DFlash 2) | 128k | 2,588 | 109.1 tok/s *(pk 120.7)* | 112.1 tok/s | 1,100 tok/s | 60.8 tok/s |
| Strata 0.1.71 (IQ3_S, plain) | 128k | 3,072 | 87.7 tok/s | 85.6 tok/s | 1,181 tok/s | 32.9 tok/s |
| PolyStrata `poly.6` (UD-Q4_K_XL, `--lookup 3`) | 256k | 1,678 | 78.6 tok/s | 74.5 tok/s | 2,285 tok/s | 95.8 tok/s |

On UD-Q4_K_XL, Strata 0.1.71 still trailed PolyStrata (52.4 vs 78.6 tok/s decode, 797 vs 2,285 tok/s on 8k prompts). On IQ3_S, Strata's DFlash 2 drafter matched PolyStrata on fresh decode, which showed speculative decoding finally pays off once the weights stop fighting for VRAM. Prefill stayed less than half as fast, and Strata capped its VRAM KV cache at 14,592 tokens, so a 20k prompt spilled to host RAM and cut post-20k decode almost in half.

PolyStrata's open DFlash 2 PR loaded the 594 MiB Q8_0 converted drafter fine, then skipped drafting because `engine.hpp` gated block guesses behind having 100% of experts in VRAM. I added an opt-in `STRATA_FORCE_BLOCK_DRAFT=1` switch so it drafts with 2,567 of 3,072 experts on GPU. Sweeping the window size put `--window 4` on top (whereas `--window 8` dropped post-20k decode to 66.5 tok/s), and `STRATA_PREFILL_IQ1S=int8` routed the three IQ1_S layers onto Ada's INT8 prefill path too.

## 256k context and where it fits in my stack

Because Inkling 2 Mini is natively trained for 1M context with only 8 full-attention KV slots across all 48 visits (the other 40 are fixed 1,024-token sliding windows), its FP8 KV cache only costs about 16.5 KiB per token. Under PolyStrata's elastic `--vram-pool`, bumping `--max-context` from 128k to **256k** only adds ~13 MiB of static score buffer at boot - short chats keep almost the whole expert pool on GPU, and a full 256k session still fits inside 12 GB (~4.1 GiB KV plus ~3.5-4.1 GiB left for GPU experts). Reaching 512k or native 1M will take host-RAM KV streaming (`--kv-resident`), which PolyStrata already has for Qwen3.5 and hasn't wired to Inkling 2 yet.

Live decode numbers on the 12 GB card (GSQ-RCO IQ3_S + DFlash 2, `poly.6`, same engine flags as the serving config) across a growing live conversation:

{% chart {
  type: "line",
  data: [
    { ctx: "31 tok", tps: 109.6 },
    { ctx: "24K", tps: 100.2 },
    { ctx: "68.9K", tps: 27.2 },
    { ctx: "69.5K", tps: 62.5 },
    { ctx: "72.3K", tps: 64.2 },
    { ctx: "75.7K", tps: 70.7 },
    { ctx: "77.7K", tps: 74.5 },
    { ctx: "98.7K", tps: 63.9 },
    { ctx: "103.6K", tps: 57.2 },
    { ctx: "108.9K", tps: 66.9 },
    { ctx: "115.8K", tps: 68.5 },
    { ctx: "119.9K", tps: 59.4 },
    { ctx: "124.2K", tps: 55.2 },
    { ctx: "127.4K", tps: 59.7 },
    { ctx: "130.5K", tps: 46.8 },
    { ctx: "134.2K", tps: 45.2 },
    { ctx: "136.6K", tps: 45.8 }
  ],
  x: "ctx",
  y: "tps",
  mark: ["31 tok"],
  notes: [{ at: "68.9K", text: "cold first request,\nright after boot", dx: 60, dy: -10 }],
  kicker: "Decode · IQ3_S + DFlash 2 · live context",
  title: "Fresh decode holds ~109 t/s at 31 tokens, fades to ~45 t/s at 135K live context",
  source: "PolyStrata poly.6 live log + shootout anchors (2026-11-28) · yeti-cachy 12 GB",
  n: 17,
  range: "31 tok → 136.6K live context",
  unit: "t/s",
  digits: 1,
  xTicks: 8
} %}

The first two points are shootout anchors (steady fresh probes at 31 tokens, post-20K decode after a 24.3k-token prompt); the rest are real requests from the live log as the conversation grew. The 27.2 t/s dip is the very first request after boot - cold experts, no conversation in the cache. Past ~100K, decode settles in the 55-70 t/s band, matching the ~16.5 KiB/token KV cost: ~1.7 GiB of FP8 KV is parked in the pool, which evicts GPU experts out to host RAM.

That live session actually ran all the way to 200.6K tokens before I switched models to Qwen3.8 in another chat and switched back. Cold-prefilling the 201K conversation with images hit a real VRAM-pool bug at 158.7K tokens (`no VRAM for the attention cache (2 MiB more)`): `strata-poly` splits prompts around images into separate `read()` and `eval()` calls, and `read_groups()` kept multi-gigabyte `carry_map_` scratch mapped across those calls while `Engine::cover()` only shrunk the expert cache. Reclaiming idle `carry_map_` and widened `stage_map_` inside `cover()` (opened upstream as [PolyStrata PR #373](https://github.com/simplexai-labs/PolyStrata/pull/373)) fixed it cleanly - a full 201K cold prompt with images now prefills at 1,286 tok/s with zero errors.

Because PolyStrata bundles upstream Strata `0.1.66` (`v0.2.20`) alongside `strata-poly`, I ended up pruning Metal and SYCL out of one Ada `sm_89` fork ([`carteakey/polystrata-lean`](https://github.com/carteakey/polystrata-lean), 215k lines removed) that builds both engines for this box. That also upgraded my Qwen3.8-Flash-Next daily driver to **76.7 tok/s** decode and **1,784 / 1,849 tok/s** on 8k/32k prompts (+24% prefill via layer-major fused-IQ kernels and 15 default Ada switches), and caught a sneaky PCIe ASPM cold-probe bug that had been randomly throttling Qwen3.8 down to ~60 tok/s when the card woke from Gen1. I also tested Qwen3.8's own DFlash 2 drafter on the same 12 GB card, and unlike Inkling (where 84% of experts fit in VRAM and there's no built-in MTP), Qwen3.8's native MTP Q2_0 still beat DFlash 2 (76.3 vs 72.4 tok/s).

On a 64 GB RAM box, Qwen3.8-Flash-Next is still my default daily driver because a 180B-class model at ~76 tok/s is hard to beat. I reach for Inkling 2 Mini in Pi when I want 100+ tok/s coding edits, 2,400+ tok/s long-prompt ingest, CPU vision without a speed drop, or ~40 GB of system RAM back for heavy local builds. I'm serving GSQ-RCO IQ3_S + DFlash 2 as `inkling-2-mini` now, with near-lossless UD-Q4_K_XL right beside it as `inkling-2-mini-q4` (also upgraded to `poly.6`, where faster cache refill pushed post-20k decode to 95.8 tok/s).

Here are the exact engine flags I'm serving for `inkling-2-mini` through `llama-swap.yaml`:

```bash
STRATA_PREFILL_NVFP4=w4a8 STRATA_PREFILL_IQ1S=int8 \
STRATA_INK_FAST_CTRL=1 STRATA_INK_PRESTAGE=0 STRATA_FORCE_BLOCK_DRAFT=1 \
taskset -c 0-11 vendor/polystrata-lean/build/strata-poly \
  --model /mnt/dev/models/ISTA-DASLab/Inkling-2-Mini-GSQ-RCO-GGUF/Inkling-2-Mini-GSQ-RCO-IQ3_S.gguf \
  --draft-model /mnt/dev/models/ISTA-DASLab/Inkling-2-Mini-GSQ-RCO-GGUF/dflash2-Inkling-2-Mini-Q8_0.gguf \
  --max-context 262144 --kv fp8 --vram-pool --loop-bf16 \
  --prompt-batch 2048 --lock-experts --threads 12 --window 4 --lookup 3 \
  --conversation-cache-mib 3072 --conversation-cache-slots 4
```

## Changelog

| Date | Note |
| --- | --- |
| 2026-11-28 | Fixed a 201K multi-piece image-prompt VRAM-pool bug ([PolyStrata PR #373](https://github.com/simplexai-labs/PolyStrata/pull/373)) and consolidated both Inkling 2 Mini and Qwen3.8-Flash-Next onto [`carteakey/polystrata-lean`](https://github.com/carteakey/polystrata-lean) |
| 2026-11-28 | Added a live-decode-vs-context chart (~109.6 t/s at 31 tokens, ~45 t/s at 135K live context) |
| 2026-11-28 | Added GSQ-RCO IQ3_S + DFlash 2 shootout (Strata 0.1.71 vs PolyStrata `poly.6` + PR #358), reaching 109.6 tok/s decode and 2,431 tok/s prefill |
| 2026-11-24 | Added a self-description section (written by Inkling 2 Mini itself) |
| 2026-11-24 | Added a community-reception section (forum praise, criticisms, forum-reported speed claims labeled) |
| 2026-11-24 | Added a peer-comparison section (Qwen3.6-35B-A3B, Gemma 4 26B-A4B, Qwen3.8-27B) and a quantization/effective-intelligence note |
