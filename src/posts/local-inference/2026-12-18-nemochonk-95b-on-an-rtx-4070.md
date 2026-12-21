---
title: "Running NemoChonk 95B-A7B on an RTX 4070: From 19 to 50+ tok/s"
description: "Mistral 5 Nano on a 12 GB RTX 4070: 52 tok/s decode and 920 tok/s prefill with chonk.cpp and PR #35314."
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
---

My first Strata build for [Mistral 5 Nano (NemoChonk 95B-A7B Preview)](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) took 159 seconds to start, wrote 35 GiB of temporary files to my SSD and managed 19 tok/s. That's a long wait every time I switch models on {% device "yeti" %} (RTX 4070 12 GB, i5-12600K, 64 GB DDR5).

By that afternoon, Strata loaded the same 53 GB of weights in **7 seconds** with no spill to disk. It averaged **50.17 tok/s** on longer replies. Then I tried [V3sr's chonk.cpp](https://github.com/V3sr/chonk.cpp) and got **49.33 tok/s decode and 854.4 tok/s warm prefill**. At one point I had 1.52 GiB of RAM left.

On December 21, after clearing browser RAM and porting [Oliver King's PR #35314](https://github.com/ggml-org/llama.cpp/pull/35314) into chonk.cpp, pinned decode moved to **51.78 tok/s** and the same 4,325-token prompt finished in about **4.7 seconds** (**919.6 tok/s**).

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

## My current baseline

Strata is still my fastest decode engine when I just want quick model switches. For longer prompts and everyday serving I've promoted chonk.cpp + PR #35314 into `llama-swap` as `nemochonk-95b-a7b`, still using compact GDP3, expert prefetch and no draft head.

```text
-c 6144 -np 1 -b 4096 -ub 4096 -ctk q8_0 -ctv q8_0
--cpu-moe -ot 'token_embd\.weight=CPU'
--moe-cache-mib 4608 --moe-cache-cpu-share 0.00
-t 10 -tb 16 --reasoning-effort low
```

My wrapper checks available RAM before it picks a load mode. When I first tried it through the router I had 48,770 MiB available, just shy of the 50,000 MiB cutoff, so auto mode handled the smoke test.

{% sidenote "How much intelligence can we preserve per gigabyte of VRAM, per dollar of hardware, and per second of inference?" %}I checked both engines against llama.cpp with FP16 KV on the same GGUF.{% endsidenote %} Over 4,088 teacher-forced positions, the earlier auto-mode run with a 5,632 MiB cache agreed on the next token 97.99% of the time (mean KLD 0.003345), while Strata agreed 91.61% of the time. On December 21 I closed the pinned-mode check:

| chonk.cpp (4,088 positions) | Mean KLD | Median KLD | Max KLD | Top-1 |
| :--- | ---: | ---: | ---: | ---: |
| Pinned control (before PR #35314) | 0.002740 | 0.000675 | 0.3038 | 97.75% |
| Pinned + PR #35314 | **0.002763** | **0.000619** | **0.2634** | **98.04%** |
| Auto + PR #35314 | **0.002763** | **0.000619** | **0.2634** | **98.04%** |

Pinned and auto outputs matched to six decimal places. Mean KLD sits well under my 0.013 gate, median and max KLD both fell, and the +0.000023 mean delta against the pinned control is noise. I still want full logits from Strata before comparing its distribution directly.

### Strata follow-up and two dead ends

Reclaiming browser RAM (~55 GiB free) lifted Strata (`NC_DEVICE_ROUTE=1`, `--cuda-graph 1`, `MemorySwapMax=0`) to 54.08 to 54.57 tok/s mean (peak 58.33 tok/s, 7/7 exact short checks). While auditing Strata's cache code, Antigravity also caught a routing bug where evicting an expert cleared the CPU map without clearing GPU `d_slot`, plus elastic VMM and CUDA-graph transition edge cases. Fixing those cleared a new 5-phase GPU regression test, so I'm keeping the patch ready for any Strata build that enables `NC_DEVICE_ROUTE=1`.

Two other ideas stayed unpromoted. AVX2 W2 zero-skipping (`NC_CPU_W2_SPARSE=1`) looked promising in synthetic microbenchmarks at 89% zeros: it cut time by 29.5% at K=768 (187.9 to 132.4 µs) and 18.7% at K=4096 (185.2 to 150.5 µs), though dense inputs slowed down. On live 95B decode inside `MemorySwapMax=0`, it averaged 43.00 tok/s against 42.78 tok/s on the second control (38.04 on the first).

Segmented LRU (`NC_SLRU=1`) cut misses by 38.3% on a synthetic 75-of-512 trace (1,876 down to 1,157). On alternating short 95B decode prompts without interleaved long prefill scans, locking 56 of 75 slots in the protected segment narrowed the probationary pool and ran about 1.4% slower than the flat LRU controls (53.58 vs 54.08 and 54.57 tok/s). I left it default-off for prefill-heavy tests only.

[V3sr released chonk.cpp v1.2.0](https://github.com/V3sr/chonk.cpp/releases/tag/v1.2.0) the day after my first run with prefill lookahead and changes to how the GPU synchronizes work. It targets an older llama.cpp revision and conflicts with my tree, so I haven't benchmarked it yet.

Both engines now beat my speed targets when the box is cleared out. Doing it with 8 GiB of RAM left over and my browser still open is still unsolved.

## Changelog

| Date | Note |
| :--- | :--- |
| 2026-12-21 | Added PR #35314 (`mm-small-k`) A/B/A results (51.78 tok/s decode, 919.6 tok/s prefill), closed the pinned KLD gate (0.002763, 98.04% top-1), added the Strata `d_slot` fix and two unpromoted experiments, and unhid the post. |
| 2026-12-19 | Checked ggml-org's GGUF and chonk.cpp v1.2.0, corrected the prefill token count and tried the auto profile through llama-swap. |
| 2026-12-18 | Ran llama.cpp, Strata and chonk.cpp on the RTX 4070 with AtomicChat's MXFP4_MOE shards. |
