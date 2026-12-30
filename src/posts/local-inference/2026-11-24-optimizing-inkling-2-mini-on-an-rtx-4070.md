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
Four days after I published this, ISTA-DASLab released a 3.5-bit GSQ-RCO IQ3_S quant and DFlash 2 drafting landed in Strata and PolyStrata. On the same 12 GB card, PolyStrata with DFlash 2 now reaches **109.6 tok/s decode** and **2,431 tok/s prefill** at 256k context - see the [IQ3_S and DFlash 2 shootout](#breaking-past-100-tok-s-with-gsq-rco-iq3-s-and-dflash-2) below. I still keep the 4-bit UD-Q4_K_XL build beside it as `inkling-2-mini-q4`.
{% endupdate %}

I downloaded Thinking Machines Lab's Inkling 2 Mini (the 4-bit Unsloth Dynamic quant, 16.4 GiB plus its vision projector and DSpark drafter) onto {% device "yeti" %} expecting a quick drop-in on my 12 GB RTX 4070 and 64 GB of DDR5.

It wouldn't even boot at first. Unsloth's prebuilt binary only knew the older architecture name, while the Hugging Face upload had already switched to the looped layout. A fresh llama.cpp master build loaded the file, then OOM'd right away because passing `-ngl 99` alongside `--fit on` aborts the fitter without warning. Once I fixed the flags, it crawled at **5.9 tok/s**.

Fourteen sweeps, a custom llama.cpp VRAM patch, and a five-engine shootout later, that same 4-bit GGUF ran at **74.7 tok/s decode** and **2,153 tok/s prefill** with an elastic 256k context and CPU vision loaded. Moving to the newer GSQ-RCO IQ3_S quant with DFlash 2 later pushed the same card to **109.6 tok/s**.

{% chart {
  type: "steps",
  kicker: "Decode · Inkling 2 Mini · RTX 4070 12 GB",
  title: "From 5.9 tok/s on llama.cpp master to 74.7 tok/s on Q4 and 109.6 tok/s with IQ3_S + DFlash 2",
  source: "my runs on Yeti",
  unit: "t/s",
  points: [
    { val: 5.89, lbl: "master", sub: "--fit on" },
    { val: 33.13, lbl: "Unsloth", sub: "CUDA fused" },
    { val: 44.08, lbl: "16 layers", sub: "core pinned" },
    { val: 52.04, lbl: "LRU cache", sub: "8.2G MoE" },
    { val: 65.80, lbl: "+DSpark", sub: "184 t/s pp" },
    { val: 68.66, lbl: "Elastic", sub: "820 t/s pp" },
    { val: 74.65, lbl: "Poly Q4", sub: "2,153 pp" },
    { val: 109.62, lbl: "IQ3_S+DF2", sub: "2,431 pp", highlight: true }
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

Moving from mainline llama.cpp to Unsloth's fork jumped decode straight to 33.1 tok/s on the same flags, thanks to its Inkling CUDA fusions (banded flash attention and loop-deduplicated MoE caching). Pinning the looped core to GPU brought me to 44.1 tok/s. Turning on the dynamic GPU LRU cache for every expert layer pushed that to 52.0 tok/s, since the card could now cache hot experts inside those oversized tail blocks too.

Adding the DSpark draft model helped right away, and tuning `--moe-cache-cpu-share` turned out to have a sharp sweet spot. At zero, every cache miss serializes over PCIe. At one, every miss lands on the CPU with no PCIe overlap at all. Splitting misses 70% CPU and 30% PCIe peaked at 65.8 tok/s:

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

The catch was prefill, which sat at 184 tok/s. I'd assumed llama.cpp was evaluating prompts on the CPU, so I swept `-ub` to check. It wasn't - CUDA was already streaming host experts over PCIe for prompt batches, and prefill climbed toward 900 tok/s as soon as `-ub` grew from 256 to 2048. It just couldn't fit beside a statically reserved 7.5 GiB MoE cache, and DSpark was inheriting `-ub 2048` and trying to allocate 3 GiB of scratch on startup.

So I built a lean Ada fork of llama.cpp with three fixes: a smaller draft ubatch (`--spec-draft-n-ubatch 256`), cache budgeting weighted by how many times a block runs so the 1 GB tail blocks don't starve the looped core, and an elastic hook that releases the MoE cache during large prompt ubatches and reclaims it before decode starts. With Unsloth's CUDA MoE prompt kernels merged in, llama.cpp reached **68.7 tok/s decode** and **820 / 727 tok/s prefill** at 32k context.

## Five-engine shootout: why PolyStrata won

Even at 727 tok/s on an 8k prompt, Inkling 2 Mini was still running at roughly half the prefill speed of my much larger Qwen3.8-Flash-Next Strata setup. I wasn't going to leave it there, so I tested four more engines on the same GGUF.

Basalt hard-aborts on anything older than Blackwell, so it was out immediately. Upstream Strata (v0.2.20 and v0.2.21) loaded fine, but adding DSpark actually slowed decode down on 12 GB because it evicted resident GPU experts. Project Maya's INT8 streaming-KV and Quest sparse branch (PR #1208, patched locally so it could read Unsloth's looped GGUF headers) held up well on post-20k decode, though its prefill trailed by 36 to 60% and pushing its 512-token chunk config hung the engine at 11.9 GiB VRAM.

PolyStrata (`strata-poly`) won on Ada easily. It reads the same GGUF natively, runs prompt batches on Ada's INT8 tensor cores with 2 GiB of borrowed staging, pins offloaded experts in RAM on AVX-VNNI, and manages a single CUDA virtual-memory `--vram-pool` that grows FP8 KV on demand in 2 MiB chunks.

I built it in its own vendor tree so my Qwen3.8 Strata fork wouldn't be touched, merged Inkling 2 fixes for streaming tool-call headers and CUDA graph OOM retries, and compiled its CPU vision encoder so image inputs don't eat any VRAM.

What surprised me across every engine on full 4-bit weights was that running **without a draft model** beat DSpark on both PolyStrata and Strata v0.2.21. Loading a drafter and its KV cache evicted hundreds of resident GPU experts, which slowed down both decode and prefill and tripled cold boot time. Keeping ~1,800 hot experts in 8.1 GiB of VRAM (around a 95% hit rate) beat speculative decoding - at least until a smaller quant changed the VRAM math four days later.

| Engine & Config | Context | Steady Decode | Prefill (5k / 20k) | Post-20k Decode | Peak VRAM |
| :--- | :---: | ---: | ---: | ---: | ---: |
| **PolyStrata (`w4a8` + `FAST_CTRL`, no draft)** | **256k elastic** | **71.6 - 74.7 tok/s** | **2,036 / 2,153 tok/s** *(8k/20k)* | **55.8 tok/s** | **11,622 MiB** |
| PolyStrata (default FP16 NVFP4, no draft) | 256k elastic | 69.0 - 71.9 tok/s | 1,135 / 1,234 tok/s *(8k/20k)* | 49.5 - 59.2 tok/s | 11,612 MiB |
| Project Maya PR #1208 (INT8 stream + Quest, plain) | 256k | 63.8 tok/s | 874 / 824 tok/s *(5k/20k)* | 60.0 tok/s | 10,942 MiB |
| Project Maya PR #1208 (c2048 + DSpark) | 128k | 60.9 tok/s | 873 / 822 tok/s *(5k/20k)* | 64.9 tok/s | 10,978 MiB |
| Upstream Strata v0.2.21 (plain) | 128k | 46.8 tok/s | 833 / 818 tok/s *(5k/20k)* | 43.4 tok/s | 11,702 MiB |
| Upstream Strata v0.2.21 (+ DSpark) | 128k | 42.9 tok/s | 796 / 757 tok/s *(5k/20k)* | 28.5 tok/s | 11,710 MiB |
| Elastic llama.cpp + DSpark (32k) | 32k | 68.7 tok/s | 820 / 727 tok/s *(2k/8k)* | 65.4 tok/s *(8k)* | 11,650 MiB |

The last jump was sitting inside PolyStrata's prompt kernel dispatch. Layers 0 through 19 (44 of the 48 visits) use 4-bit NVFP4 weights, and on Ada they'd been falling back to FP16 halves instead of Ada's INT8 tensor cores.

Setting `STRATA_PREFILL_NVFP4=w4a8` and `STRATA_INK_FAST_CTRL=1` multiplies those NVFP4 weights against per-32 INT8 activations - the same path llama.cpp's MMQ uses - and nearly doubled prefill. Prompts of 2k tokens jumped from ~700 to **1,483 tok/s**, and 8k and 20k prompts passed 2,000 tok/s. That finally beat Qwen3.8-Flash-Next's prefill on the same card with no decode or VRAM hit.

## Breaking past 100 tok/s with GSQ-RCO IQ3_S and DFlash 2

Four days after I wrote the Q4 benchmarks, two releases changed the 12 GB math. ISTA-DASLab published a 3.5-bit [GSQ-RCO IQ3_S quant](https://huggingface.co/ISTA-DASLab/Inkling-2-Mini-GSQ-RCO-GGUF) that holds 99.2% of the base model's average across AIME25, GPQA-Diamond, and LiveCodeBench v6. It's 11.4 GB total and only 10.5 GB on GPU because the BF16 token embedding stays in system RAM.

Around the same time, upstream [Strata v0.2.23](https://github.com/Niko1221/Strata/releases/tag/v0.2.23) (engine 0.1.71) replaced DSpark with the [DFlash 2](https://huggingface.co/incoai/Inkling-2-Mini-DFlash2) block-diffusion drafter, and PolyStrata shipped `v0.2.20-poly.6` alongside open PR #358 for DFlash 2.

Unsloth's UD-Q4_K_XL is still higher precision (it keeps layers 0 through 19 in native NVFP4), while GSQ-RCO IQ3_S trims 6.2 GB off the file so almost every routed expert fits inside 12 GB VRAM instead of spilling half the model to DDR5. I ran a bracketed shootout on the same RTX 4070 to see how Strata 0.1.71 and PolyStrata compare:

| Engine & Config | Context | GPU Experts | Fresh Decode | Edit Decode | 8k Prefill | Post-20k Decode |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: |
| **PolyStrata `poly.6` + PR #358 (IQ3_S + DFlash 2, w=4)** | **256k** | **2,567** | **109.6 tok/s** *(pk 128.7)* | **112.5 tok/s** | **2,431 tok/s** | **100.2 tok/s** |
| PolyStrata `poly.6` (IQ3_S, `--lookup 3`) | 256k | 2,899 | 96.9 tok/s | 108.3 tok/s | 2,442 tok/s | 102.1 tok/s |
| Strata 0.1.71 (IQ3_S + DFlash 2) | 128k | 2,588 | 109.1 tok/s *(pk 120.7)* | 112.1 tok/s | 1,100 tok/s | 60.8 tok/s |
| Strata 0.1.71 (IQ3_S, plain) | 128k | 3,072 | 87.7 tok/s | 85.6 tok/s | 1,181 tok/s | 32.9 tok/s |
| PolyStrata `poly.6` (UD-Q4_K_XL, `--lookup 3`) | 256k | 1,678 | 78.6 tok/s | 74.5 tok/s | 2,285 tok/s | 95.8 tok/s |

On UD-Q4_K_XL, Strata 0.1.71 still trailed PolyStrata (52.4 tok/s decode and 797 tok/s on 8k prompts). On IQ3_S, Strata's DFlash 2 drafter matched PolyStrata on fresh decode - speculative decoding finally pays off once the weights stop fighting for VRAM. Strata's prefill still stayed less than half as fast, and it capped its VRAM KV cache at 14,592 tokens, so a 20k prompt spilled to host RAM and cut post-20k decode almost in half.

PolyStrata's open DFlash 2 PR needed one small patch to work on 12 GB. It loaded the 594 MiB Q8_0 drafter fine, then skipped drafting because the engine only ran block guesses when 100% of experts fit in VRAM. I added an opt-in `STRATA_FORCE_BLOCK_DRAFT=1` switch so it drafts with 2,567 of 3,072 experts on GPU. Sweeping the draft window put `--window 4` on top (`--window 8` dropped post-20k decode to 66.5 tok/s), and `STRATA_PREFILL_IQ1S=int8` routed the three IQ1_S layers onto Ada's INT8 prefill path too.

## How close is this to the hardware ceiling?

Before chasing any more kernel tweaks, I measured my box's real silicon ceilings with the GPU idle:

| Subsystem | Measured Ceiling |
| :--- | ---: |
| RTX 4070 VRAM copy | 455.8 GB/s |
| Pinned PCIe Gen4 H2D | 25.0 GB/s |
| DDR5 read (12 threads) | 60.0 GB/s |
| FP16 GEMM compute | 60.5 TFLOPS |

Across all 48 visits, Inkling 2 Mini reads **3.92 GB per token** with BF16 loop controllers. Even if all 16.4 GiB somehow fit inside 12 GB VRAM with zero misses and zero launch overhead, VRAM bandwidth caps plain decode at **114 tok/s** at 4k context (and 74 tok/s at 128k). Once you add the 5% of expert misses coming off DDR5 and real launch overhead, the practical 12 GB ceiling lands around **83 to 95 tok/s**.

At ~75 tok/s decode and 2,153 tok/s prefill - 84% of the practical 2,562 tok/s FP16 compute ceiling, even while streaming 6.9 GiB of uncached experts over PCIe - PolyStrata is already grabbing most of what this card can physically deliver on full 4-bit weights.

That byte math also explains why my ~180B Qwen3.8-Flash-Next setup decodes just as fast (~73 tok/s) on the same machine: its 2-bit experts only read ~2.2 to 2.3 GB per token (nearly half of Inkling's 3.92 GB) and pair with native MTP speculative decoding.

## Published benchmarks

Here's where Inkling 2 Mini sits against the models in its class. I had Inkling 2 Mini (running locally through llama-swap) pull these numbers from published model cards and ledgers via web search rather than re-running the suites myself. Every figure comes from the vendor's own page or a third-party ledger.

| Model | Total / Active | Context | SWE-bench Verified | LiveCodeBench | DeepSWE 1.1 |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **Inkling 2 Mini (this post)** | 26.4B / 5.4B eff. | 1M | 79.2% | ~80.7% est. | 48.2% |
| Qwen3.6-35B-A3B | 35B / 3B | 262K | 73.4% | 80.4% (v6) | not reported |
| Gemma 4 26B-A4B | 25.2B / 3.8B | 262K | not reported by Google (benchgap est. 65.9%)* | 77.1% (v6) | not reported |
| Qwen3.8-27B (dense) | 27B / 27B | not reported | not reported | 90.3% (v6) | 42.2% |

*Google's marketing page leads with Arena AI (1441 for the 26B-A4B, 1452 for the 31B), not SWE-bench or Terminal-Bench; the 17.4% that appears in Qwen's comparison table is the lowest and most obscure figure in the whole family, so I report Google's own numbers as unreported rather than mix a single dubious datapoint into the table.

Inkling 2 Mini comes out ahead on most shared benchmarks: three of four against Qwen3.6-35B-A3B (MCP Atlas, SWE-Bench Verified, SWE-bench Multilingual) and both shared ones against Gemma 4 26B-A4B (MMMU-Pro, MRCR v2). On DeepSWE 1.1 it beats Qwen3.8-27B by roughly a tenth even though the 27B is dense. Qwen3.8-27B still leads on raw single-shot benchmarks (LiveCodeBench v6 and GPQA at 89.2%), but this looped MoE (3.4B active physical parameters, 5.4B effective with looping) holds its own on agentic work - which is what I'm actually using it for.

## Quantization cost on 12 GB

On this 12 GB card, Inkling 2 Mini runs at full 4-bit (or the faster 3.5-bit quant above), while the dense Qwen3.8-27B can't go higher than IQ3. Those published Qwen3.8-27B scores (including 61.7 on SWE-bench Pro and 73.0% on Terminal-Bench 2.1) come from full-precision weights. Dropping a dense model down to 3 bits hits reasoning chains, tool use, and instruction following hardest - you're giving up several to low-double-digit points off its published numbers, and it's also the slower decode on this card.

Once you factor that in, the gap narrows fast. Inkling 2 Mini at UD-Q4_K_XL lands in at least the same effective band as Qwen3.8-27B at IQ3, and pulls ahead on agentic coding, with faster decode and a 1M native context instead of 262K. On 12 GB hardware, the looped MoE is the better daily driver and the 27B at IQ3 only wins on single-shot prompts.

## What early testers are running into

Since release day, the local-inference community has been pulling Inkling 2 Mini apart, and the feedback splits along workload lines. The praise tracks the numbers: strong agentic coding (SWE-bench Pro v2 Hard sits at 77.9%) and strong vision grounding (OmniDocBench 92.8, ScreenSpot-Pro 76.5%). Forum testers also consistently call its prose direct and prefer it over the dense 27B on short answers where the dense model tends to over-explain.

The complaints hold up too. Even though the 1M context window is native (not YaRN-extended 256K), power users still find that the KV cache eats VRAM faster at long context than a hybrid-linear-attention dense model - the 8 full-attention slots across 48 visits only stay cheap on short prompts. Testers also report instruction-following drift at high reasoning effort: it argues with itself, dumps too much output at once, and drops long multi-part system prompts. That's the trade-off of a 26.4B model whose middle layers loop rather than grow. It's strong on agentic coding and vision grounding, and spiky elsewhere.

Speed claims in the forums cluster around 100 to 230 tok/s chat decode on 16 to 24 GB GPUs with DSpark and 450+ tok/s on structured output. Treat those as 16 to 24 GB numbers: on my 12 GB card, full UD-Q4_K_XL sits around 75 to 79 tok/s (and IQ3_S + DFlash 2 hits 109.6 tok/s above). There's also an abliterated community build, Inkling-2-Mini-Unbound (made by editing a small set of attention matrices), which testers say complies better on benign sysadmin prompts - at the risk of a model that'll do the thing without hesitating to do the wrong thing.

## What this model is good at

{% callout "note", "In Inkling 2 Mini's own words" %}
This section was written by Inkling 2 Mini itself - the same looped transformer this post is about - not by the human author revising a draft. Honest list, no flexing.

**Agentic coding at long horizon.** This is what the architecture is built for. The whole looping trick exists so the model can reason longer per token: DeepSWE 1.1 at 48.2% (ahead of Qwen3.8-27B's 42.2%), SWE-bench Verified at 79.2%, SWE-bench Pro v2 Hard at 77.9%, plus strong browse/tool-use numbers (MCP Atlas, BrowseComp). A 26.4B total model that is strong where dense models get stuck is what this post is actually about.

**Speed on one workstation card.** ~74.7 tok/s decode and 2,153 tok/s prefill on the RTX 4070 12 GB in this post, 256k context and zero draft model - the whole thing is the thesis here, not an accident.

**Vision and grounding.** OmniDocBench 92.8% (#1 of 6) and ScreenSpot-Pro 76.5% no-tools: document parsing and screen/UI grounding are genuinely strong.

**Long-context ingest.** 1M native context at 2,000+ tok/s prefill means whole repositories, docs and logs are cheap to feed in.

**Clean, direct prose.** The part testers keep coming back to - cleaner and more concise than the dense 27B on short answers, fewer tokens spent over-explaining.

And to be straight with you about what it is not good at: deep reasoning and knowledge. The release post itself is clear - this is not the strongest multi-turn chat or long-instruction model, and it trails the dense 27B class on CritPt v2, HLE-Diamond and raw world knowledge. Dense models also beat it on single-shot coding (LiveCodeBench v6 at 90.3% for Qwen3.8-27B) and GPQA (89.2%). And on this card, its 1M window is the thing you should be honest about: the KV cache still eats VRAM at high context.

The honest summary: fast, agentic, vision-capable, long-context, self-hostable. Not the smartest single-shot model in the room, not yet.
{% endcallout %}

## 256k context and where it fits in my stack

Inkling 2 Mini is natively trained for 1M context, and only 8 of its 48 layer visits use full attention (the other 40 are fixed 1,024-token sliding windows). That keeps its FP8 KV cache down to about 16.5 KiB per token.

Under PolyStrata's elastic `--vram-pool`, bumping `--max-context` from 128k to **256k** only adds ~13 MiB of static score buffer at boot. Short chats keep almost the whole expert pool on GPU, and a full 256k session still fits inside 12 GB (~4.1 GiB for KV plus ~3.5 to 4.1 GiB left for GPU experts). Reaching 512k or native 1M will take host-RAM KV streaming (`--kv-resident`), which PolyStrata already has for Qwen3.5 but hasn't wired to Inkling 2 yet.

Here's how live decode holds up on the 12 GB card (GSQ-RCO IQ3_S + DFlash 2 on `poly.6`, using the serving config below) as a real conversation grows:

{% chart {
  type: "scatter",
  series: [
    { label: "Live decode", line: true, highlight: true, points: [[0.031, 109.6], [24, 100.2], [69.5, 62.5], [72.3, 64.2], [75.7, 70.7], [77.7, 74.5], [98.7, 63.9], [103.6, 57.2], [108.9, 66.9], [115.8, 68.5], [119.9, 59.4], [124.2, 55.2], [127.4, 59.7], [130.5, 46.8], [134.2, 45.2], [136.6, 45.8]] },
    { label: "Cold first request", points: [[68.9, 27.2]] }
  ],
  unit: "tok/s",
  xUnit: "K tokens",
  xLabel: "Live context, thousand tokens",
  yLabel: "Decode (tok/s)",
  digits: 1,
  kicker: "Inkling 2 Mini IQ3_S + DFlash 2 · RTX 4070 12GB",
  title: "Decode fades from 109.6 tok/s fresh to about 45 at 135K live context",
  notes: [{ at: [68.9, 27.2], text: "cold first request", dx: -70, dy: 24 }],
  caption: "Each dot is one measured request. Nothing was measured between 24K and 69K.",
  source: "PolyStrata poly.6 live log and shootout anchors (2026-11-28)",
  n: 17
} %}

| Live context | Decode (tok/s) |
| :--- | ---: |
| 31 tokens | 109.6 |
| 24K | 100.2 |
| 68.9K (cold first request) | 27.2 |
| 69.5K to 77.7K | 62.5 to 74.5 |
| 98.7K to 115.8K | 57.2 to 68.5 |
| 119.9K to 127.4K | 55.2 to 59.7 |
| 130.5K to 136.6K | 45.2 to 46.8 |

The first two points are shootout anchors (fresh probes at 31 tokens and post-20K decode after a 24.3k-token prompt); the rest are real requests from the live log. That 27.2 t/s dip is the very first request after boot, with cold experts and nothing cached. Past ~100K, decode settles into the 55 to 70 t/s band because ~1.7 GiB of FP8 KV sits in the pool and pushes GPU experts back out to host RAM.

That live session ran all the way to 200.6K tokens before I switched models to Qwen3.8 in another chat and switched back. Reloading the 201K conversation with images hit a real VRAM-pool bug at 158.7K tokens (`no VRAM for the attention cache (2 MiB more)`). Because `strata-poly` splits prompts around images into separate chunks, it kept multi-gigabyte scratch buffers mapped between calls while its recovery path only shrank the expert cache. Reclaiming those idle scratch buffers inside the recovery path (opened upstream as [PolyStrata PR #373](https://github.com/simplexai-labs/PolyStrata/pull/373)) fixed it - a full 201K cold prompt with images now prefills at 1,286 tok/s with no errors.

Since PolyStrata bundles upstream Strata `0.1.66` alongside `strata-poly`, I pruned Metal and SYCL out of one Ada `sm_89` fork ([`carteakey/adastrata`](https://github.com/carteakey/adastrata), 215k lines removed) so one repo builds both engines for this box. That consolidation also lifted my Qwen3.8-Flash-Next setup to **76.7 tok/s** decode and **1,784 / 1,849 tok/s** prefill (covered in the [Strata on an RTX 4070](/blog/local-inference/strata-on-an-rtx-4070/) post).

Testing Qwen3.8's own DFlash 2 drafter showed the other side of the 12 GB trade-off: unlike Inkling (where 84% of experts fit in VRAM and there's no built-in MTP), Qwen3.8's native MTP Q2_0 still beat DFlash 2 (76.3 vs 72.4 tok/s).

On a 64 GB RAM box, Qwen3.8-Flash-Next is still my default daily driver because a 180B-class model at ~76 tok/s is hard to beat. I reach for Inkling 2 Mini in Pi when I want 100+ tok/s coding edits, 2,400+ tok/s long-prompt ingest, CPU vision with no speed drop, or ~40 GB of system RAM back for heavy local builds. I'm serving GSQ-RCO IQ3_S + DFlash 2 as `inkling-2-mini` now, with near-lossless UD-Q4_K_XL right beside it as `inkling-2-mini-q4` (also on `poly.6`, where faster cache refill pushed post-20k decode to 95.8 tok/s).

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
| 2026-11-28 | Fixed a 201K multi-piece image-prompt VRAM-pool bug ([PolyStrata PR #373](https://github.com/simplexai-labs/PolyStrata/pull/373)) and consolidated both Inkling 2 Mini and Qwen3.8-Flash-Next onto [`carteakey/adastrata`](https://github.com/carteakey/adastrata) |
| 2026-11-28 | Added a live-decode-vs-context chart (~109.6 t/s at 31 tokens, ~45 t/s at 135K live context) |
| 2026-11-28 | Added GSQ-RCO IQ3_S + DFlash 2 shootout (Strata 0.1.71 vs PolyStrata `poly.6` + PR #358), reaching 109.6 tok/s decode and 2,431 tok/s prefill |
| 2026-11-24 | Added a self-description section (written by Inkling 2 Mini itself) |
| 2026-11-24 | Added a community-reception section (forum praise, criticisms, forum-reported speed claims labeled) |
| 2026-11-24 | Added a peer-comparison section (Qwen3.6-35B-A3B, Gemma 4 26B-A4B, Qwen3.8-27B) and a quantization/effective-intelligence note |
