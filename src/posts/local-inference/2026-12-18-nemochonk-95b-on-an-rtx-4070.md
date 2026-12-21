---
title: "Running NemoChonk 95B-A7B on an RTX 4070: From 19 to 50+ tok/s"
description: "Mistral 5 Nano on an RTX 4070: up to 51.6 tok/s decode, 1,210 tok/s prefill, and 128K text plus GPU vision."
image: /img/blog-sketches/unique/nemochonk-95b-on-an-rtx-4070-stamp-trim.png
imageAlt: "Transparent monochrome sketch of a dotted LeChat cat sitting on two stacked books beside a dual-fan RTX 4070 GPU and a speedometer dial"
date: 2026-12-18
updated: 2026-12-21
giscusTerm: "/blog/local-inference/nemochonk-95b-on-an-rtx-4070/"
authored_by: ai-assisted
tags:
  - AI
  - Self-Host
sources:
  - title: "NemoChonk Nano 95B-A7B Preview"
    author: "Mistral AI"
    url: "https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview"
    contribution: "Released model, architecture and weight precision."
  - title: "Mistral 5 Nano GGUF"
    author: "AtomicChat"
    url: "https://huggingface.co/AtomicChat/NemoChonk-Nano-95B-A7B-GGUF"
    contribution: "The two MXFP4_MOE shards I tested and the alternative quantization recipes."
  - title: "NemoChonk Nano Preview GGUF files"
    author: "ggml-org"
    url: "https://huggingface.co/ggml-org/NemoChonk-Nano-95B-A7B-Preview-GGUF/tree/main"
    contribution: "Single-file MXFP4 tensor directory and separate MTP and vision downloads."
  - title: "Native NemoChonk engine for Strata"
    author: "RubenTorney"
    url: "https://github.com/Niko1221/Strata/pull/10138"
    contribution: "Starting point for my local Strata changes."
  - title: "chonk.cpp"
    author: "V3sr"
    url: "https://github.com/V3sr/chonk.cpp"
    contribution: "The six llama.cpp patches I used for the host memory tests."
  - title: "NemoChonk Preview GGUF"
    author: "Unsloth"
    url: "https://huggingface.co/unsloth/NemoChonk-Nano-95B-A7B-Preview-GGUF"
    contribution: "Q8_0 draft head for the Strata runs."
  - title: "Mistral 5 Nano Benchmark Results for Data Analysis"
    author: "Plotly"
    url: "https://plotly.com/blog/mistral-5-nano-plotly-data-analytics-bench/"
    contribution: "Independent evaluation on 43 data analysis questions."
  - title: "chonk.cpp v1.2.0"
    author: "V3sr"
    url: "https://github.com/V3sr/chonk.cpp/releases/tag/v1.2.0"
    contribution: "Upstream changes released after my local benchmark."
  - title: "ggml-org/llama.cpp PR #35314"
    author: "Oliver King"
    url: "https://github.com/ggml-org/llama.cpp/pull/35314"
    contribution: "CUDA mm-small-k kernel for NemoChonk's K=3 hyper-connection matmuls."
  - title: "ggml-org/llama.cpp PR #35176"
    author: "orangedude27"
    url: "https://github.com/ggml-org/llama.cpp/pull/35176"
    contribution: "Passes indexer_top_k as n_kv_max for NemoChonk so masked MQA layers can use sparse FlashAttention past 2K context."
  - title: "megachonk"
    author: "Kartikey Chauhan"
    url: "https://github.com/carteakey/megachonk"
    contribution: "Ada sm_89 fork rebased onto chonk.cpp v2.0.0 (tag v2.0.0-ada) with sparse attention, partial RAM pinning, GPU on-demand vision, and CUDA cherry-picks."
  - title: "V3sr/chonk.cpp v2.0.0 and PRs #13 to #16"
    author: "V3sr and contributors"
    url: "https://github.com/V3sr/chonk.cpp/releases/tag/v2.0.0"
    contribution: "Upstream v2.0.0 base, on-demand mmproj PR #13, and community GPU benchmarks alongside my upstream PRs #14, #15, and #16."
  - title: "Mistral5-NemoChonk-Preview vLLM fork"
    author: "Mistral AI"
    url: "https://github.com/mistralai/vllm"
    contribution: "Official reference fork audited for Ada sm_89 kernel, MTP sharing, Sparse MQA, and parser opportunities."
---

My first Strata build for [Mistral 5 Nano (NemoChonk 95B-A7B Preview)](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) took 159 seconds to start, wrote 35 GiB of temporary files to my SSD and managed 19 tok/s. That's a long wait every time I switch models on {% device "yeti" %} (RTX 4070 12 GB, i5-12600K, 64 GB DDR5).

By that afternoon, Strata loaded the same 53 GB of weights in **7 seconds** with no spill to disk. It averaged **50.17 tok/s** on longer replies. Then I tried [V3sr's chonk.cpp](https://github.com/V3sr/chonk.cpp) and got **49.33 tok/s decode and 854.4 tok/s warm prefill**. At one point I had 1.52 GiB of RAM left.

On December 21, after clearing browser RAM and porting [Oliver King's PR #35314](https://github.com/ggml-org/llama.cpp/pull/35314) into chonk.cpp, pinned decode moved to **51.78 tok/s** and the same 4,325-token prompt finished in about **4.7 seconds** (**919.6 tok/s**). Later that day I rebased onto chonk.cpp v1.2.2 as [MegaChonk](https://github.com/carteakey/megachonk), added seven upstream llama.cpp cherry-picks and two custom cache patches, and pushed that prompt to **1,209.8 tok/s** (27.8 s boot, 51.59 tok/s steady decode) - or **39.3 to 43.0 tok/s** with **26.5 GiB** of RAM left free. Rebasing again onto `chonk.cpp v2.0.0` (`MegaChonk v2.0`, tag `v2.0.0-ada`) unlocked full **128K context** at `-ub 2048` (**672 to 946 tok/s** `pp4096`, **792 to 1,078 tok/s** `pp16k`, **40.5 to 42.3 tok/s** steady decode) and **GPU on-demand vision** (**2.18 s** per 512x512 PNG instead of ~50 s on CPU), all with zero swap on 64 GB RAM.

## Why I wanted to run NemoChonk

Mistral and NVIDIA's idea of a small model has 95.2 billion parameters, with 6.7 billion active per token. It takes images, supports a million tokens of context and lets you dial the reasoning effort up or down. My fastest chonk.cpp run used text only, low reasoning effort and a much more modest 6,144 tokens of context.

On [Plotly's data analysis benchmark](https://plotly.com/blog/mistral-5-nano-plotly-data-analytics-bench/), Nano passed 38 of 43 questions. It got every data quality check right.

What sold me on running it locally was **native MXFP4**. Mistral already ships the routed experts in 4 bits. [AtomicChat's MXFP4_MOE GGUF](https://huggingface.co/AtomicChat/NemoChonk-Nano-95B-A7B-GGUF) leaves those weights alone. I counted 90.19 billion of them across the two shards, or 94.75% of the model. Most of the remaining matrices use Q8_0. The Q4_K_M download actually takes up another 5.67 GB because it repacks the experts into a mix of Q4_K and Q6_K.

I also checked [ggml-org's single-file MXFP4](https://huggingface.co/ggml-org/NemoChonk-Nano-95B-A7B-Preview-GGUF/tree/main). It uses BF16 for 80 small tensors that AtomicChat stores in Q8_0 or FP16. Its chat template matches the one I already pass to chonk.cpp byte for byte, so I skipped the extra download.

## Fitting a 49.7 GiB model on a 12 GB GPU

I started with llama.cpp. Leaving all the experts on the CPU got me 5.9 to 9.9 tok/s on short replies. Giving the GPU a 5,632 MiB expert cache got me to 19.36. My first build of [RubenTorney's NemoChonk engine for Strata](https://github.com/Niko1221/Strata/pull/10138) landed at 19.05.

Each token only needs 10 of the 512 experts in each of NemoChonk's 28 MoE layers. If I can work out which ones keep coming up, I can leave those in VRAM and let the CPU handle the rest.

First I had to get rid of the scratch files. Strata wanted to unpack and rearrange 44.6 GiB of experts at startup. I had about 35 GiB of RAM available, so my first patch spilled 22 layers to the SSD.

I split the work across Mistral Vibe workers on [Orcherd](https://github.com/carteakey/orcherd). They worked on the CPU kernels, reviewed each other's patches and wrote tests. Codex and Antigravity handled builds and took turns benchmarking on the one GPU.

{% vibe_cat %}

{% remote_image_cc "https://img.carteakey.dev/carteakey/posts/nemochonk-95b-on-an-rtx-4070/orcherd-swarm.webp", "Orcherd seat list showing the NemoChonk kernel, benchmark, audit and documentation tasks", "", "", 326, 398 %}

The new AVX2 code reads packed MXFP4 straight out of the memory-mapped GGUF. When Strata moves a frequently used expert into VRAM, the GPU rearranges the bits on its copy stream. That got rid of the second copy and all 35 GiB of scratch files.

## Getting Strata past 50 tok/s

Trimming the CUDA stack from 1,024 to 256 bytes freed 50 MiB. I also halved Strata's VRAM reserve to 0.375 GiB. That gave me room for **75 experts per layer**, up from 67. For the ones already on the card, I moved routing onto the GPU to save a trip back to the CPU at each layer.

The funniest bug was in my calibration script. I'd spent all this time working out which experts to keep on the GPU and the script had never saved the profile. My benchmark harness stopped the server with `SIGTERM`, so the C++ destructor that wrote the file never ran. Once we fixed shutdown, I had the opposite problem. Every run rewrote the profile the next one started with.

I closed Zen, had Strata tell Linux it could drop 11.6 GiB of file cache after loading, and ran the sweep again with the calibrated profile. Only **14.6% of the experts** fit in VRAM, but the GPU found the expert it needed there **76.7% of the time** during decode.

{% progression_chart {
  kicker: "Short replies · RTX 4070 12 GB · MXFP4_MOE",
  title: "The same six short prompts, from 19 to 42 tok/s on Strata",
  unit: "t/s",
  points: [
    { val: 19.36, lbl: "llama.cpp", sub: "GPU cache" },
    { val: 19.05, lbl: "First Strata", sub: "35 GiB spill" },
    { val: 24.38, lbl: "PCIe warmup", sub: "First control" },
    { val: 21.72, lbl: "Repeat", sub: "Same settings" },
    { val: 42.43, lbl: "Strata V4", sub: "CUDA graphs", highlight: true }
  ],
  caption: "Median decode after one warmup. Strata's PCIe probe read 6.6 GB/s on the first run and 24 to 25 GB/s after a longer warmup."
} %}

For longer replies I ran [four prompts with greedy decoding](https://github.com/carteakey/l3ms/blob/main/logs/results/nemochonk-20261218/sweep/champ-v4/README.md) after two warmups, with a 384-token limit. My best Strata OMNI-V4 run used 10 CPU threads, CUDA graphs and a 2,048-token context. It ranged from 46.44 to 55.32 tok/s and averaged **50.17 tok/s**.

[Unsloth's Q8_0 draft head](https://huggingface.co/unsloth/NemoChonk-Nano-95B-A7B-Preview-GGUF) made for a much better screenshot. With two-token speculation (MTP-2), Strata hit **67.25 tok/s** counting from 1 to 120. On the very next prompt, a list of scientific discoveries, it dropped to 31.79. The mean came out to 49.75 tok/s. I left MTP off.

## My 8.5x prefill mistake

At 50 tok/s, generating 400 tokens takes about eight seconds. In a separate test with an 8,192-token context, Strata took more than twice that long just to read a 4,096-token prompt.

I thought I'd fixed prefill when I changed `--chunk` from 128 to 512 and watched it jump from 22.5 to 190.7 tok/s. I'd started a fresh process for each test and the second one inherited a warm file cache. I left the chunk size at 512 and fed [the same 2,048 tokens](https://github.com/carteakey/l3ms/blob/main/logs/results/nemochonk-20261218/sweep/prefill-ab/README.md) to one process three times.

{% progression_chart {
  kicker: "Strata prefill · 2,048 tokens · RTX 4070",
  title: "The second pass was three times faster with the same settings",
  unit: "t/s",
  points: [
    { val: 82.11, lbl: "First pass", sub: "56% cache hits" },
    { val: 247.43, lbl: "Second pass", sub: "63% cache hits", highlight: true },
    { val: 245.94, lbl: "Third pass", sub: "66% cache hits" }
  ],
  caption: "10 CPU threads, 8,192-token context. Cache hits refer to experts already in VRAM."
} %}

A single token picks 10 experts per layer. A chunk of 512 tokens can touch nearly all 512 experts. On my 4,096-token test, Strata managed 221.91 tok/s with `--chunk 512`. Pushing the chunk all the way to 4,096 left less VRAM for experts and dropped prefill to 135.50 tok/s.

## chonk.cpp reads 4,325 tokens in five seconds

I applied V3sr's six patches to llama.cpp at `e5d71b5`, built for `sm_89` and loaded the same AtomicChat shards. Even in auto mode it read a 4,325-token prompt in about **6.6 seconds** once warm. With the experts pinned in system RAM, that fell to **5.1 seconds**.

| chonk.cpp | Auto | Pinned | Pinned |
| :--- | ---: | ---: | ---: |
| Microbatch | 4,096 | 2,048 | 4,096 |
| GPU expert cache | 4,608 MiB | 5,376 MiB | 4,608 MiB |
| Load time | 18.5 s | 59.3 s | 57.4 s |
| Decode, tok/s | 29.50 | **49.50** | 49.33 |
| Warm prefill, tok/s | 656.4 | 660.6 | **854.4** |
| Lowest available RAM | 46.8 GiB | 1.37 GiB | 1.52 GiB |

I averaged four long replies for decode and passes two and three for prefill. The two engines used different prompts. I'd called the chonk.cpp test `pp4096` but cut the text by character count, which is how I ended up with 4,325 tokens.

I'd take the 4,096 microbatch. The difference in decode is tiny and prefill came in at 850.44, 854.77 and 853.96 tok/s across all three passes. Giving the CPU a quarter of the expert work in auto mode slowed decode to 27.04 tok/s. Trying a smaller MTP-2 draft on the pinned build got me 47.90 tok/s.

The confusingly named `--load-mode none` pins all 44.6 GiB of routed experts in host RAM on this build. The GPU can pull missing weights over PCIe and fill its cache inside the CUDA graph during decode. The log showed a 79.62% hit rate for batches of up to eight tokens and just 18.87% for larger batches. I still need to compare auto and pinned with graph lookup and prefetch switched off to see how much of the gain comes from pinning alone.

### Adding PR #35314 (mm-small-k)

On December 21, I ported [Oliver King's CUDA mm-small-k kernel](https://github.com/ggml-org/llama.cpp/pull/35314) onto the same `e5d71b5` chonk.cpp build and kept its MoE cache (78.4% hit rate on the patched run vs 79.6% on the controls). It targets NemoChonk's tiny hyper-connection matmuls (`K=3, M=1`, `K=3, M=3`, and `K=1, M=3` showed up in my dispatch logs).

I ran a controlled three-arm A/B/A (`off / on / off`) using a single binary toggle inside a `MemorySwapMax=0` scope with swap at zero and roughly 56 GiB of RAM free before loading. The two control arms stayed within 0.18% of each other on decode and 0.02% on `pp4096`.

| Pinned chonk.cpp | Off (A / B) | With PR #35314 | Change |
| :--- | ---: | ---: | ---: |
| Steady decode (4x384), tok/s | 49.55 / 49.46 | **51.78** | +4.6% |
| Peak steady probe, tok/s | 51.53 / 51.61 | **54.40** | +5.5% |
| `pp512` median, tok/s | 315.4 / 315.2 | **324.6** | +3.0% |
| `pp2048` median, tok/s | 769.9 / 769.9 | **825.5** | +7.2% |
| `pp4096` median (4,325 tok), tok/s | 850.8 / 850.9 | **919.6** | +8.1% |
| Peak VRAM, MiB | 11,455 / 11,455 | **11,441** | -14 MiB |

{% progression_chart {
  kicker: "chonk.cpp warm prefill · 4,325 tokens · RTX 4070",
  title: "Pinning RAM and PR #35314 cut 4,325-token prefill from 6.6 to 4.7 seconds",
  unit: "t/s",
  points: [
    { val: 656.4, lbl: "Auto", sub: "ub 4,096" },
    { val: 660.6, lbl: "Pinned", sub: "ub 2,048" },
    { val: 850.8, lbl: "Pinned", sub: "ub 4,096" },
    { val: 919.6, lbl: "PR #35314", sub: "mm-small-k", highlight: true }
  ],
  caption: "Same 4,325-token prompt and MXFP4_MOE shards. The final two bars are from the MemorySwapMax=0 A/B/A (off control mean vs mm-small-k)."
} %}

Short decode probes jumped 6 to 10% too (49.9 to 54.1 tok/s, 6 of 6 scored exact after warmup). The patched run also used 14 MiB less VRAM and read zero bytes from disk after loading, compared to 20.0 MiB and 10.1 MiB on the controls. I promoted this build into `vendor/llama.cpp-chonk`.

## MegaChonk: partial pinning and 1,210 tok/s prefill

Rebasing onto `V3sr/chonk.cpp v1.2.2` as [MegaChonk](https://github.com/carteakey/megachonk) (`megachonk-ada` branch, `fc700c9`) gave me a clean Ada `sm_89` tree where I could stack seven `ggml-org/llama.cpp` cherry-picks (`#35314`, `#34768`, `#33995`, `#34667`, `#35206`, `#35356`, and `#35301`) with two fixes of my own.

The first patch solves the 50 GB RAM cliff. Previously, pinning was binary: stay above the cutoff and you got ~50 tok/s, drop below it and `O_DIRECT` crawled at 8.3 tok/s. Adding RAM-safe partial `CUDA_Host` layer pinning with a split-group in-graph cache (`LLAMA_MOE_PIN_RESERVE_MIB=6144`) separates pinned layers from mmap layers. Pinned layers keep full GPU in-graph lookup and fill, while the unpinned layers degrade over the OS page cache (`LLAMA_MOE_CACHE_DIRECT_IO=0`). At 16 of 28 layers pinned, I still had 26.5 GiB of RAM free and got 39.3 to 43.0 tok/s decode with 827.3 tok/s `pp4096`.

The second patch enables compute-buffer borrowing alongside streaming prefill (`LLAMA_MOE_CACHE_BORROW=1` and `LLAMA_MOE_PREFILL_STREAM=1`) on split `--cpu-moe` graphs. Upstream `v1.2.2` skipped borrowing whenever `n_splits_pp > 1` (mine is 58), and `sched_graph_realloc()` called a spurious `borrow_invalidate()` that wiped all 612 to 631 borrowed slots 62 times instead of 15 on routine KV-pad relayouts. Letting `borrow_prepare()`'s `(buffer, data, buf_size)` guard handle invalidation restored the `19+9` layer split and `2,075` total GPU slots.

Both runs below used the same clean-RAM setup (`MemAvailable >= 54 GiB`, `ardia=0`, `MemorySwapMax=0`, `swap_peak=0`):

| Metric | Prior live (`chonk + #35314`) | MegaChonk full-pin (`19+9`) | MegaChonk partial-pin (`16/28`) |
| :--- | ---: | ---: | ---: |
| Startup time | 39.2 s | **27.8 s** (-29%) | **19.3 s** |
| MoE cache slots (`ub<=8` hit %) | 2,076 (78.42%) | 2,075 (77.77%, 15 fills) | 2,035 (75.87%) |
| Short decode (`q0..q6`, 6/6 exact), tok/s | 48.9-54.0 | **49.6-54.3** | 15.8-36.2 (cold to warm) |
| Steady decode (`4x384`), tok/s | 51.83 (peak 54.49) | **51.59** (peak 54.41) | **39.28** (peak 43.03) |
| `pp512` median, tok/s | 325.0 | **328.3** (+1.0%) | 278.6 |
| `pp2048` median, tok/s | 826.1 | **1,029.4** (+24.6%) | 731.8 |
| `pp4096` median (4,325 tok), tok/s | 918.2 | **1,209.8** (+31.8%) | 827.3 |
| Peak VRAM, MiB | 11,703 | 11,777 | 11,655 |
| Min free RAM, MiB | 7,914 | 5,594 | **26,495** |

Full-pin `pp4096` landed 31.8% above my prior live build (918.2 tok/s) and 41.5% above original chonk.cpp (854.4 tok/s), while boot time dropped from 39.2 s to 27.8 s. Steady decode stayed flat at 51.59 tok/s (peak 54.41), which is expected since borrowing mainly helps batched prefill.

{% chart {
  type: "rank",
  data: [
    { setup: "MegaChonk full-pin (19+9)", sub: "borrow + stream · 5.6 GiB min free RAM", tps: 1209.8 },
    { setup: "chonk.cpp + PR #35314 (prior live)", sub: "mm-small-k · 7.9 GiB min free RAM", tps: 918.2 },
    { setup: "chonk.cpp pinned (ub 4,096)", sub: "original run · 1.5 GiB min free RAM", tps: 854.4 },
    { setup: "MegaChonk partial-pin (16/28)", sub: "split-group cache · 26.5 GiB min free RAM", tps: 827.3 },
    { setup: "chonk.cpp auto (ub 4,096)", sub: "unpinned · 46.8 GiB min free RAM", tps: 656.4 }
  ],
  x: "setup",
  y: "tps",
  sub: "sub",
  highlight: [0],
  unit: "tok/s",
  digits: 1,
  kicker: "Warm prefill · 4,325 tokens · RTX 4070 12 GB",
  title: "MegaChonk hits 1,210 tok/s prefill, 41.5% above original chonk.cpp",
  source: "l3ms NemoChonk MegaChonk receipt (2026-12-21)",
  n: 5,
  range: "656.4 to 1,209.8 tok/s"
} %}

## Pushing MegaChonk to 128K (text + vision)

Cherry-picking [orangedude27's PR #35176](https://github.com/ggml-org/llama.cpp/pull/35176) onto MegaChonk (`76a8362`) passes `indexer_top_k` as `n_kv_max` into FlashAttention for NemoChonk's masked MQA layers. That lets sparse top-k 2048 FlashAttention run past 2K context instead of falling back to dense attention.

For serving at 131,072 tokens on 12 GB VRAM and 64 GB RAM, I switched the live `nemochonk-95b-a7b` profile to `-ub 512`, `--cache-ram 0`, direct I/O off, and forced `24/28` partial `CUDA_Host` pinning with a `6,144 MiB` RAM reserve. That `-ub 512` setting trades away the 6K burst profile's 1,210 tok/s `pp4096` (and some steady decode speed) in exchange for full 128K reach and over 10 GiB of free RAM headroom. Full pinning passed retrieval at 130K tokens too, but dropped free RAM to 3,155 MiB, so I kept it off the live config.

For the multimodal peer (`nemochonk-95b-a7b-vision`), I kept AtomicChat's `mmproj-NemoChonk-Nano-95B-A7B-Preview-BF16.gguf` (3.14 GiB) on CPU with `--no-mmproj-offload`. That follows the Basalt 64 GB lesson directly: keeping the encoder off the GPU leaves every VRAM expert slot intact. My wrapper automatically adds 3,300 MiB to the reserve when `--mmproj` is active (9,444 MiB total) so the 24/28 pinned host budget still leaves comfortable RAM headroom.

| Qualified 128K run | Prompt (needle depth) | Startup | Prefill | Decode | Peak VRAM | Min free RAM | Result |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| Text 22K | 21,999 (50.34%) | 27.8 s | 307.5 t/s | 42.0 t/s | 11,365 MiB | 12,642 MiB | Exact `ZEBRA-7241` |
| Text 130K | 129,999 (98.05%) | **25.1 s** | **323.7 t/s** | **39.5 t/s** | 11,377 MiB | **10,266 MiB** | Exact `ZEBRA-7241` |
| Vision 22K | 21,999 (50.34%) | 29.5 s | 302.3 t/s | 37.0 t/s | 11,369 MiB | 10,508 MiB | Exact `ZEBRA-7241` on red + `ORBIT-5529` |
| Vision 130K | 129,992 (98.06%) | 27.8 s | **314.3 t/s** | **36.1 t/s** | 11,357 MiB | **9,210 MiB** | Exact `ZEBRA-7241` on red + `ORBIT-5529` |

Every run above hit zero swap inside a `MemorySwapMax=0` scope. Both deployed router endpoints also passed live checks under `llama-swap` (HTTP 200, exact needle retrieval, and exact red-image verification on vision, with the main text profile restored afterward). On the clean-vendor 4,094-position KLD gate (`n_ctx=4096`, `batch=4096`, `ubatch=512`, `q8_0` KV against `llama.cpp` f16; receipt `logs/results/nemochonk-kld-20261221-megachonk-128k/`), MegaChonk `76a8362` matched the unpatched control exactly at **0.002889** mean KLD (`98.290%` top-1, `99.93%` correlation).

I also tested bumping partial pinning from 24 to 26 layers (`logs/results/nemochonk-pin26-20261221/`). Candidate 26 cleared the 6 GiB RAM floor and matched the 4K KLD diagnostic identically, but it didn't beat the resident 24-layer control by enough to clear my 3% bar (+2.28% vs control B, with heavy page-cache drift), and it repeatably produced a different greedy output hash on the essay prompt (`a7cefba52837` vs `b3e829c4c64a` on both 24 controls). Contexts at 256K and above aren't qualified yet.

## MegaChonk v2.0: 3x faster 128K prefill and 2.2s GPU vision

The `-ub 512` ceiling didn't last long. Once `V3sr/chonk.cpp v2.0.0` (`2f2ac13`, on `ggml-org/llama.cpp 80ca635e`) landed, I rebased cleanly onto it as MegaChonk v2.0 (`carteakey/megachonk @ megachonk-v20-ada`, tag `v2.0.0-ada`, commit `b6a31fc`). That branch carries the `#35176` sparse-attention backport, my B1-fixed RAM-safe partial `CUDA_Host` MoE pinning with mixed-group streaming prefill (`PREFILL_STREAM=1`), on-demand vision from `V3sr/chonk.cpp#13`, and the five CUDA cherry-picks (`#35314`, `#33995`, `#34667`, `#35356`, `#35301`).

Switching 128K serving to `-b 4096 -ub 2048 --moe-cache-fit -fitt 512` with `BORROW=0` broke the `-ub 512` prefill wall (`324 to 333 tok/s`) without giving up RAM headroom. On 128K text inside `MemorySwapMax=0`, `pp4096` jumped to **672 to 946 tok/s** and `pp16k` hit **792 to 1,078 tok/s** (2.4x to 3.2x faster prefill), while steady decode held **40.5 to 42.3 tok/s** (**44.25 tok/s** peak). Peak VRAM stayed at `11,591 to 11,605 MiB`, minimum free RAM stayed at `7,155 MiB`, and swap stayed at zero.

For 128K vision, running the 3.14 GiB BF16 `mmproj` on CPU kept every VRAM slot free, but a single 512x512 PNG took around 50 seconds to encode. Pulling in `--mmproj-on-demand` from [V3sr/chonk.cpp#13](https://github.com/V3sr/chonk.cpp/pull/13) looked like the obvious fix, until it collided with `#35356`'s VRAM-fit estimator and left only `171` MoE cache slots on the card. A one-line `!params_base.mmproj_on_demand` guard in `server-context.cpp` (`18bb55f`) recovered `3,219 MiB` of VRAM and restored `1,101` MoE slots.

| MegaChonk 128K setup (`MemorySwapMax=0`) | Prefill (`pp4k` / `pp16k`) | Decode | Vision encode (512px PNG) | Peak VRAM | Min free RAM |
| :--- | ---: | ---: | ---: | ---: | ---: |
| v1.2.2 text (`-ub 512`, `24/28` pin) | 324 t/s / - | 39.5 t/s | - | 11,377 MiB | 10,266 MiB |
| v1.2.2 vision (CPU BF16 `mmproj`) | 314 t/s / - | 36.1 t/s | ~50 s | 11,357 MiB | 9,210 MiB |
| **v2.0 text (`-ub 2048`, `-fitt 512`)** | **672-946 / 792-1,078 t/s** | **40.5-42.3 t/s** | - | 11,591-11,605 MiB | 7,155 MiB |
| **v2.0 vision (`--mmproj-on-demand`, `-ub 2048`)** | - | **39.55 t/s** | **2.18 s (GPU)** | 11,383 MiB | 7,522 MiB |

With `--mmproj-on-demand` and `-fitt 768`, encoding a 512x512 PNG dropped from ~50 seconds on CPU to **2.18 seconds** on GPU, then freed VRAM right after encoding so warm decode still ran at **39.55 tok/s** (`11,383 MiB` peak VRAM, `7,522 MiB` min free RAM, zero swap). The live router smoke check returned an exact `'Blue'` at `35.75 tok/s`.

Instead of keeping those patches in a private fork, I opened upstream PRs on `V3sr/chonk.cpp` and left a [review note on PR #13](https://github.com/V3sr/chonk.cpp/pull/13#issuecomment-7927865752) documenting that `#35356` VRAM-fit interaction:

- [V3sr/chonk.cpp#14](https://github.com/V3sr/chonk.cpp/pull/14): backports `llama.cpp#35176` so NemoChonk's sparse attention caps `n_kv_max`.
- [V3sr/chonk.cpp#15](https://github.com/V3sr/chonk.cpp/pull/15): adds opt-in RAM-safe partial `CUDA_Host` MoE pinning with a unified atomic budget and mixed-group prefill streaming.
- [V3sr/chonk.cpp#16](https://github.com/V3sr/chonk.cpp/pull/16): adds my RTX 4070 12 GB (64 GB RAM) benchmark rows for both stock `v2.0` and the MegaChonk fork.

### Why MTP and CHONK_TURBO still lose on 12 GB

I gave speculative decoding another real shot on MegaChonk v2.0 before writing it off on 12 GB. Loading the 1.80 GiB MTP drafter with `--spec-rs-seq-max 31` (`937 MiB`) crashed immediately at `11,897 MiB` VRAM. Offloading the MTP `token_embd` (`432 MiB`) and `ffn_up/down_exps` (`1,008 MiB`) to CPU (`-otd "token_embd\.weight=CPU,ffn_.*_exps=CPU"`) alongside `LLAMA_CHONK_ROLLBACK_STRIDE=8` cured the OOM completely and delivered `947 / 1,047 tok/s` (`pp4k / pp16k`) with a `4.1 ms` draft step.

Raising the acceptance gate (`LLAMA_SPEC_MTP_KEEP_P=0.85`, `MIN_DEPTH=0`, `n_max=2`) lifted position-0 acceptance to **90.2%** (`mean acc len = 2.23`) and pushed MTP decode from `29.2` up to `35.8 tok/s`. It still lost to no-draft (`40.5 tok/s`). Even with the draft experts on CPU, `381 MiB` of duplicated `output.weight` plus the dense MTP layers evicted `223` target MoE cache slots (`1,181` down to `958`) and dropped the expert cache hit rate from `62.9%` to `54.7%`. On 12 GB, losing those 223 VRAM slots hurts more than a 90% drafter gives back. `CHONK_TURBO=1` hit a similar wall and regressed decode from `41.3` down to `34.8 tok/s`, so both stay off in live serving.

## My current baseline

Strata is still slightly faster for short decode bursts and quick model switches. For everyday serving, I promoted MegaChonk v2.0 (`carteakey/megachonk @ b6a31fc`, tag `v2.0.0-ada`) into `vendor/llama.cpp-chonk` under `llama-swap` as the 128K text profile (`nemochonk-95b-a7b`) and its GPU on-demand vision peer (`nemochonk-95b-a7b-vision`):

```text
# Main 128K text (nemochonk-95b-a7b, MegaChonk v2.0 @ b6a31fc)
LLAMA_MOE_CACHE_BORROW=0          # automatic B1-fixed partial CUDA_Host pin
LLAMA_MOE_PREFILL_STREAM=1        # 6,144 MiB free-RAM reserve, direct I/O off

-c 131072 -np 1 -b 4096 -ub 2048 --cache-ram 0 -ctk q8_0 -ctv q8_0
--cpu-moe -ot 'token_embd\.weight=CPU'
--moe-cache-fit -fitt 512 --moe-cache-cpu-share 0.00
-t 10 -tb 16 --reasoning-effort low

# 128K vision peer (nemochonk-95b-a7b-vision) adds:
#   --mmproj mmproj-NemoChonk-Nano-95B-A7B-Preview-BF16.gguf --mmproj-on-demand
#   --moe-cache-fit -fitt 768  (wrapper auto-bumps RAM reserve to 9,444 MiB)
```

For shorter prompts where RAM is empty, I can still switch back to the 6K `-ub 4096` burst profile (51.6 tok/s steady decode, 1,210 tok/s `pp4096`). Under the promoted v2.0 128K recipe, automatic B1-fixed partial pinning sizes itself against live free RAM so big prompts never squeeze the box into swap.

{% sidenote "How much intelligence can we preserve per gigabyte of VRAM, per dollar of hardware, and per second of inference?" %}I checked both engines against llama.cpp with FP16 KV on the same GGUF.{% endsidenote %} Over 4,088 teacher-forced positions (8 chunks at `n_ctx=1024`), the earlier auto-mode run with a 5,632 MiB cache agreed on the next token 97.99% of the time (mean KLD 0.003345), while Strata agreed 91.61% of the time. Re-running the full 4,088-position gate on MegaChonk v2.0 confirmed that both full-pin and B1-fixed partial-pin (`24/28`) match to six decimal places and edge out stock `chonk.cpp v2.0.0`:

| Build (4,088 positions, vs f16 KV) | Mean KLD | Median KLD | Max KLD | Top-1 | Mean PPL(Q) | Cor |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reference rerun floor (f16 KV) | 0.000000 | 0.000000 | 0.000061 | 99.976% | 4.703160 | 100.00% |
| Stock `V3sr/chonk.cpp v2.0.0` (`q8_0` KV) | 0.002872 | - | - | 97.896% | - | - |
| Prior live (`chonk + #35314`, `none`) | 0.002763 | 0.000619 | 0.263418 | 98.043% | 4.714946 | 99.94% |
| **MegaChonk v2.0 full-pin (`b6a31fc`)** | **0.002763** | **0.000619** | **0.263418** | **98.043%** | **4.714946** | **99.94%** |
| **MegaChonk v2.0 partial-pin (`24/28`)** | **0.002763** | **0.000619** | **0.263418** | **98.043%** | **4.714946** | **99.94%** |

Both MegaChonk v2.0 modes land at `0.002763 ± 0.000109` mean KLD and `98.043 ± 0.217%` top-1. They match the earlier v1.2.2 full-pin and `16/28` partial-pin runs identically and beat stock `v2.0.0` (`0.002872` / `97.896%`). If 98.043% looks suspicious at first glance, it isn't a bug in the cache patches: the reference uses an `f16` KV cache while serving uses `q8_0` KV. Compared against the earlier unpatched pinned control with `q8_0` KV (0.002740 mean KLD), the delta is +0.000023, which is noise, and the overall mean sits 4.7x below my 0.013 yardstick with 99.94% log-PPL correlation. Those remaining ~1.96% flips are near-tie next-token pairs from `q8_0` KV quantization.

### Where the RTX 4070 sits next to nearby GPUs and other engines

Looking across the community numbers in `V3sr/chonk.cpp`'s benchmarks puts the 12 GB RTX 4070 (64 GB RAM) in an interesting spot. It beats an RTX 3060 12 GB (`252 GiB` RAM + MTP) by `2.6x` on decode and `3.2x` on `PP4K`. Against an RTX A4000 16 GB (`2 TB` RAM + MTP), it pulls ahead on `PP4K` (`1,210` vs `1,175 tok/s`) and matches its Diverse-4K decode without using a drafter at all. Compared to 24 GB cards running `-np 1` without a drafter, it reaches `85 to 91%` of RTX 3090 (`56.7 tok/s`) and RTX 4090 (`60.9 tok/s`) decode speed.

Strata still edges out MegaChonk on pure decode when RAM is empty (`54.1 to 54.6 tok/s`, 7 s boot, peak 58.33 tok/s, 7/7 exact short checks) using `NC_DEVICE_ROUTE=1` and `--cuda-graph 1`. While auditing Strata's cache code, Antigravity caught a routing bug where evicting an expert cleared the CPU map without clearing GPU `d_slot`, plus elastic VMM and CUDA-graph transition edge cases. Fixing those cleared a 5-phase GPU regression test (`dslot-evict-fix.patch`), and the patch plus a bitwise-exact AVX2 W2 zero-skipping path (`NC_CPU_W2_SPARSE=1`, ~89% post-`clamped_relu2` sparsity) are ready for upstream. In synthetic microbenchmarks, `NC_CPU_W2_SPARSE=1` cut latency by 29.5% at K=768 (187.9 to 132.4 µs) and 18.7% at K=4096 (185.2 to 150.5 µs), though dense inputs slowed down. Still, Strata trails about 3.5x on prefill (`245 to 348 tok/s`) and hasn't cleared a full-vocab KLD gate (91.61% top-1).

On live 95B decode inside `MemorySwapMax=0`, `NC_CPU_W2_SPARSE=1` averaged 43.00 tok/s against 42.78 tok/s on the second control (38.04 on the first). Segmented LRU (`NC_SLRU=1`) cut misses by 38.3% on a synthetic 75-of-512 trace (1,876 down to 1,157), though on alternating short 95B decode prompts without interleaved long prefill scans, locking 56 of 75 slots narrowed the probationary pool and ran about 1.4% slower than flat LRU controls (53.58 vs 54.08 and 54.57 tok/s). I left it default-off for prefill-heavy tests only.

On newer hardware, Blackwell (`sm_120`) engines like Basalt on an RTX 5070 Ti 16 GB show what native FP4 Tensor Cores and 4 GB of extra VRAM buy: 101.6 tok/s decode and 3,909 tok/s 70K prefill. Their 64 GB RAM notes also reinforced one practical rule for my box: never let the 3.1 GB Mistral vision encoder sit permanently in VRAM if it crowds out MoE expert slots.

## What's next for Ada 12 GB

I audited Mistral's official vLLM fork (`mistral/Mistral5-NemoChonk-Preview`) to see what I was leaving on the table. Their MXFP4 kernels are SM90/SM100-only and skip `clamped_relu2` zero-skipping, so MegaChonk is ahead on Ada today. The audit still turned up clean targets for a `v2.1` cut:

- Share the target model's `tok_embd` and `output` tensors with the MTP drafter (`-762 MiB`) to remove the MoE-slot tax that kept 12 GB MTP behind no-draft.
- Implement direct `topk_indices` Sparse MQA to skip `#35176`'s `128 MiB` dense mask and its 8x prefill union bloat.
- Unlock `mmq-few.cu`'s `wide_mxfp4` gate on `sm_89`.
- Fix the 7 NemoChonk chat, tool-call, and `json_schema` parser bugs sitting in `common/parsers/ministral3.cpp`.

## Changelog

| Date | Note |
| :--- | :--- |
| 2026-12-21 | Rebased to MegaChonk v2.0 (`v2.0.0-ada`, `b6a31fc` on `chonk.cpp v2.0.0`): 128K `-ub 2048` prefill jumped to 672-946 t/s (`pp4096`) and 792-1,078 t/s (`pp16k`) with 40.5-42.3 t/s decode and 0.002763 KLD (`98.043%` top-1); GPU `--mmproj-on-demand` (+ `#35356` fit fix) cut 512px vision encode from ~50 s to 2.18 s. Opened `V3sr/chonk.cpp` PRs #14, #15, #16, logged 12 GB MTP/`CHONK_TURBO` sweeps, GPU comparison, and Mistral vLLM fork audit. |
| 2026-12-21 | Qualified and promoted MegaChonk 128K (`carteakey/megachonk @ 76a8362`, cherry-picking PR #35176): 130K text (323.7 t/s prefill, 39.5 t/s decode, 10.0 GiB min free RAM) and 130K vision with CPU BF16 mmproj (314.3 t/s prefill, 36.1 t/s decode, 9.0 GiB min free RAM), 4,094-pos KLD 0.002889 (`98.290%` top-1). Held pinning at `24/28` after an unexplained greedy essay hash diff at 26. |
| 2026-12-21 | Promoted MegaChonk (`carteakey/megachonk @ fc700c9`): 1,209.8 tok/s `pp4096`, 27.8 s boot, RAM-safe partial pinning (`16/28`, 39.3-43.0 tok/s with 26.5 GiB free), and identical 6-decimal KLD (`0.002763`, `98.043%` top-1). Added Basalt and Strata landscape notes. |
| 2026-12-21 | Added PR #35314 (`mm-small-k`) A/B/A results (51.78 tok/s decode, 919.6 tok/s prefill), closed the pinned KLD gate (0.002763, 98.04% top-1), added the Strata `d_slot` fix and two unpromoted experiments, and unhid the post. |
| 2026-12-19 | Checked ggml-org's GGUF and chonk.cpp v1.2.0, corrected the prefill token count and tried the auto profile through llama-swap. |
| 2026-12-18 | Ran llama.cpp, Strata and chonk.cpp on the RTX 4070 with AtomicChat's MXFP4_MOE shards. |
