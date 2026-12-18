---
title: "Running NemoChonk 95B-A7B on an RTX 4070: From 19 to 50+ tok/s"
description: "Fitting Mistral's 49.7 GiB NemoChonk 95B-A7B MXFP4 onto 12 GB VRAM and 64 GB DDR5 using parallel Orcherd Vibe workers."
image: /img/blog-sketches/unique/nemochonk-95b-on-an-rtx-4070-stamp-trim.png
imageAlt: "Transparent monochrome sketch of a dual-fan RTX 4070 GPU beside two thick model shards and a speedometer dial"
date: 2026-12-18
giscusTerm: "/blog/local-inference/nemochonk-95b-on-an-rtx-4070/"
authored_by: ai-assisted
hidden: true
tags:
  - AI
  - Self-Host
---

Mistral's NemoChonk Nano 95B-A7B Preview arrived as a 53.38 GB two-shard GGUF, and my first test on {% device "yeti" %} (12 GB RTX 4070 sm_89, i5-12600K, 64 GB DDR5) ran at 5.9 to 9.9 tok/s on llama.cpp CPU offload. Turning on llama.cpp's GPU expert cache lifted it to 15.1 to 19.4 tok/s, while Strata's open PR #10138 started at 19.05 tok/s with a 158.7-second boot and 35.1 GiB written to SSD scratch.

I didn't want to spend days patching kernels by hand, so I spun up six waves of CPU-only Mistral Vibe seats (DeepSeek V4.1 Flash) on Orcherd while Codex and then Antigravity handled builds and serialized GPU A/Bs. Six hours later, those same MXFP4 shards load in 7.0 seconds with zero disk spill, decode at **50.2 tok/s steady mean** (**67.2 tok/s peak** with Unsloth's Q8_0 MTP head), and prefill at **237 tok/s** once I stopped measuring it wrong, which also cost me one wrong conclusion and a correction.

{% mistral_ascii { label: "mistral vibe · orcherd", status: "6 cpu seats / 1 gpu lane" } %}

{% progression_chart {
  kicker: "Decode · NemoChonk Nano 95B-A7B (MXFP4_MOE) · RTX 4070 12 GB",
  title: "From 5.9-9.9 tok/s on llama.cpp CPU to 50.2 tok/s steady mean (67.2 peak) on Strata",
  unit: "t/s",
  points: [
    { val: 9.91, lbl: "llama CPU", sub: "5.9-9.9 t/s, 55s" },
    { val: 19.36, lbl: "llama cache", sub: "15.1-19.4, 5.5G" },
    { val: 19.05, lbl: "Strata PR", sub: "159s, 35G spill" },
    { val: 24.38, lbl: "256x PCIe", sub: "21.7-24.4, warm" },
    { val: 34.87, lbl: "raw+GPUconv", sub: "9.5s, 0 spill" },
    { val: 50.02, lbl: "OMNI-V2 10c", sub: "55.6 peak, 75/512" },
    { val: 50.17, lbl: "V4 10c+CG", sub: "7.0s, 17.7% sprd" },
    { val: 67.25, lbl: "V4 MTP-2", sub: "49.8 mean, 67.2 pk", highlight: true }
  ],
  caption: "Steady-state greedy decode on RTX 4070 12 GB + i5-12600K (performance governor, 2,048 ctx). First four points are 6-prompt medians (<=96 tokens); last four are 384-token steady means/peaks after 2 warmup probes."
} %}

Startup time mattered just as much as decode speed on a machine that swaps models all day:

```text
llama.cpp CPU (--cpu-moe)           5.9 -  9.9 t/s   ready in  25.1 - 55.1s
llama.cpp cache (5,632 MiB)        15.1 - 19.4 t/s   ready in  25.6 - 31.6s
Strata PR #10138 + spill patch           19.1 t/s   ready in 158.7s  (35.1 GiB SSD spill)
 + 256-copy PCIe link warmup       21.7 - 24.4 t/s   ready in  64.6 - 94.1s
 + raw-mmap + GPU convert + trim   28.5 - 34.9 t/s   ready in   9.5 - 11.0s  (0 GiB spill)
 + device-route + graphs + 10c     50.0 t/s (55.6 pk) ready in  10.5s
OMNI-V4 (evict fix + idle RAM)     50.2 t/s (55.3 pk) ready in   7.0s   (17.7% probe spread)
OMNI-V4 + MTP depth 2 (16 slots)   49.8 t/s (67.2 pk) ready in   8.0s   (67.5% mean accept)
```

## Fitting 49.7 GiB onto 12 GB VRAM and 64 GB DDR5

AtomicChat's MXFP4_MOE GGUF holds 95.19 billion parameters across 1,048 tensors (49.70 GiB total in memory). I kept the native MXFP4 shards instead of requantizing because they preserve the original expert weights; converting to Q4_K_M adds ~5.7 GB, and IQ2_M shrinks the file at the cost of unmeasured quality loss.

Of the 40 transformer blocks, 28 are MoE layers with 512 routed experts each and top-10 routing per token. At 17 bytes per 32 weights, one expert is 3.1875 MiB (3.34 MB), so the routed tables add up to 44.625 GiB across the 28 layers and every token touches **892.5 MiB** of routed weights. Keeping the 816 MiB input embedding on the host puts **4.56 GiB** of dense core and non-routed weights on my RTX 4070 before expert cache or KV.

That leaves ~6.5 GiB for experts, which only holds 67 to 75 of the 512 experts per layer (around 13 to 15%). From Yeti's measured ceilings (455.8 GB/s VRAM, 25.15 GB/s PCIe 4.0 x16, and ~60 GB/s nominal DDR5), our initial roofline put 10.1 ms on the GPU dense core and 15.6 ms on serialized CPU expert reads, or roughly 39 tok/s without overlap or speculation.

## Climbing from 19 to 50+ tok/s in Strata

| Stage / Arm | Config highlights | Startup | Decode mean (peak) | Resident slots |
| :--- | :--- | ---: | ---: | ---: |
| `llama.cpp` cache (`first/1`) | `--cpu-moe --moe-cache-mib 5632` | 25.6s | 19.36 tok/s | 1,766 / 14,336 |
| Strata PR #10138 (`second/0`) | Converted heap + 35.1 GiB SSD spill | 158.7s | 19.05 tok/s | 1,736 / 14,336 |
| `infinity-v2` `base` (6 thr) | `NC_RAW_MMAP_EXPERTS=1` + `NC_GPU_RAW_CONVERT=1` | 11.0s | 28.53 - 34.15 tok/s | 1,876 (67/512) |
| `infinity-v2` `vram` (6 thr) | `NC_VRAM_TRIM=1`, `--vram-reserve-gb 0.375` | 9.5s | 34.87 (44.07) tok/s | 2,100 (75/512) |
| `infinity-v2` `thr10` | `+ NC_DEVICE_ROUTE=1`, graphs, 10 threads | 10.5s | 50.02 (55.63) tok/s | 2,100 (75/512) |
| `infinity-v2` `mtp5` | `+ --mtp 1 --mtp-depth 5 --lookup 3` | 12.5s | 42.49 (65.49) tok/s | 2,001 (69/512) |
| `OMNI-V4` `base` (6 thr) | Idle RAM + post-load `NC_EVICT_DENSE_CACHE=1` | 10.0s | 47.35 (52.50) tok/s | 1,904 (68/512) |
| `OMNI-V4` `v4_10c_cg` | 10 threads, `--cuda-graph 1`, calibrated `.eprof` | 7.0s | **50.17** (55.32) tok/s | 2,100 (75/512) |
| `OMNI-V4` `v4_mtp2` | `NC_MTP_VRAM_SLOTS=16`, devroute `T<=6`, `--mtp-depth 2` | 8.0s | 49.75 (**67.25**) tok/s | 1,976 / 14,848 |
| `OMNI-V4` `v4_mtp3` | Same stack, `--mtp-depth 3` | 9.5s | 42.74 (58.45) tok/s | 1,976 / 14,848 |
| `OMNI-V4` `v4_mtp5_lk` | `--mtp-depth 5 --lookup 3` | 10.0s | 48.70 (59.41) tok/s | 1,976 / 14,848 |
| `OMNI-V4` `v4_12c` | 12 threads (E-core oversubscription) | 11.0s | 46.05 (54.42) tok/s | 2,100 (75/512) |

### Prefill: why 38 GiB has to cross DDR5 for every chunk

Decode was the solved half. Prefill was not, and my first attempt at measuring it was wrong in a way worth writing down. I compared `--chunk 128` against `--chunk 512` across separate processes and got 22.45 to 190.70 tok/s, an 8.5x "win" from a bigger chunk. Then I ran the same chunk four times with `--bench --repeats 3` inside one process and the picture fell apart:

| pp | pass 1 | pass 2 | pass 3 | VRAM hit rate (1/2/3) |
| ---: | ---: | ---: | ---: | :--- |
| 512 | 54.34 | **236.81** | **227.61** | 55.4 / 68.6 / 72.6 |
| 2048 | 82.11 | **247.43** | **245.94** | 56.0 / 63.1 / 66.3 |

The first prefill of a process runs at a third of the second one, because the VRAM expert LRU is still filling and the 49.7 GiB shard set is cold in page cache. My "8.5x" was really "the second arm inherited a warm page cache from the first arm". The honest steady-state number is **237 to 247 tok/s**, and `--chunk 512` is the best chunk rather than the lever: at pp4096, chunk 512 gives 221.91 tok/s while chunk 1024, 2048 and 4096 give 179.84, 152.27 and 135.50.

So why is even 240 tok/s bad? Because only 73 of 512 experts per layer fit in 12 GB, and a prefill chunk touches essentially all 512 experts per layer. That is 44.625 GiB of routed weights, of which **38.3 GiB is not in VRAM**, re-read from DDR5 for every chunk:

```text
pp512  warm: 38.3 GiB / 2.16 s = 17.7 GiB/s host stream
pp2048 warm: 4 x 38.3 GiB / 8.28 s = 18.5 GiB/s
pp4096     : 8 x 38.3 GiB / 18.46 s = 16.6 GiB/s
```

DDR5-5200 in this box can do roughly 55 to 60 GB/s, so the CPU gather is running at about a third of the memory it already has. Three things keep it there: 10 of the available 16 threads (the 6 E-cores do nothing today), an AVX2 nibble-unpack gather instead of a linear read, and the down-projection tiles (`K=4096`) running 2.6 to 2.9x slower per byte than the up-projection tiles (`K=768`) in my cold-DDR5 microbench. The GPU is not the problem and cannot be the fix: its dense core plus attention is about 10 ms per token, and it sits idle through prefill because the weights it would need live on the host.

That is also why the "cold experts over PCIe into WMMA Tensor Cores" lane, the thing I was about to build a hybrid splitter around, is a regression: 26.81 / 35.94 / 84.24 tok/s against 54.34 / 236.81 / 227.61 for the pure CPU path under the identical protocol. One dispatch thread copies each 3.34 MB expert over the link twice per staging round, while ten AVX2 threads read it once. Auto mode picks that losing lane by itself at 10 threads and 24.7 GB/s (`cold-expert GPU prefill ON`), so the serving recipe is `--chunk 512` plus `STRATA_PCIE_COLD_PREFILL=0`.

At DDR5's practical 55 GB/s the ceiling for this design is about 685 tok/s, three times where I am. Getting there means fixing the CPU gather, not the GPU path. Two gates are still open and I do not promote a Strata switch on speed alone: a same-GGUF `llama.cpp` MTP parity row, and teacher-forced top-1 / KLD against `llama.cpp` f16 KV on identical token ids.

### Raw-mmap AVX2 and the 7 us GPU converter

Upstream Strata PR #10138 repacked all 44.625 GiB of routed experts into a split scale/weight arena on startup. On a 64 GB host with ~35 GiB free, I had to patch in O_TMPFILE spill files for 22 layers (35.06 GiB on SSD scratch), which pushed startup to 158.7 seconds. Adding raw-GGUF AVX2 kernels (`NC_RAW_MMAP_EXPERTS=1`, verified 672/672 bitwise against the converter) let CPU threads read straight from the mapped shards with zero repack and zero spill. That dropped startup to 7 to 11 seconds.

It also uncovered a promotion stall: converting 3.19 MiB experts on the dispatch thread took **2.50 ms per expert**, which tanked burst decode from 35.6 to 15.3 tok/s. Moving nibble permutation onto the GPU copy stream (`NC_GPU_RAW_CONVERT=1`) dropped conversion cost to ~7 us per expert and pulled baseline steady decode into the 28.5 to 34.9 tok/s range.

### Saving VRAM slots and fixing cold starts

Trivial host overhead was hiding free slots. Trimming CUDA's per-thread stack from 1024 to 256 bytes (`NC_VRAM_TRIM=1`) gave me back 50 MiB, and lowering `--vram-reserve-gb` from 0.75 to 0.375 expanded the GPU cache from 67 to **75 slots per layer** (+224 experts, 2,100 of 14,336 total). Device-side routing (`NC_DEVICE_ROUTE=1`) then took the 28 per-layer host round-trips off resident hits, and in wave 6 we widened it from T=1 to 1 <= T <= 6 so MTP verification hits the same path.

I couldn't figure out why my calibration script never saved a .eprof file until a worker checked signal handling. Harnesses stop servers with SIGTERM, which skips C++ destructors (~NcEngine), so profiles never flushed. Adding a sigaction self-pipe handler (`NC_EPROF_SAVE`) let me calibrate across 6,221 tokens (1,263,175 hits). That lifted cold-start top-67 hit coverage from **13.79% uniform to 52.74% calibrated (+38.95 pp)**, so cold request #1 jumped from 6.3 to 27.1 tok/s in V3 (4.3x) and hit 42.4 tok/s once V4 stacked CUDA graphs on top.

### Host RAM hygiene and Unsloth's MTP head

Host page-cache pressure caused most of my early run-to-run spread: Zen browser alone had pushed 22 GiB into zram, which swung the exact same binary by over 2x between probes. Closing Zen and moving `NC_EVICT_DENSE_CACHE=1` after expert placement (so `posix_fadvise` drops 11.00 to 11.60 GiB of non-routed tensors and VRAM-resident slices while skipping the 56 routed tensors) stabilized everything. Even 6-thread base jumped to 47.35 tok/s, while 10 P-cores with CUDA graphs hit 50.17 tok/s with a tight 17.7% probe spread.

Unsloth's Q8_0 MTP head only cost **0.31 GiB** in Strata (4.56 to 4.87 GiB dense) because Strata shares token embeddings and the LM head. With `NC_MTP_VRAM_SLOTS=16` capping the MTP head at 16 slots per layer and returning 0.09 GiB to the trunk (70/512 slots/MoE), `--mtp-depth 2` peaked at **67.25 tok/s** at 67.5% mean draft acceptance (83.6% on its best probe).

## Dead ends and bugs we caught

Several changes looked promising on paper and still lost on Yeti. Wave 1's grouped W1 hoist shaved 120 static SASS instructions (1392 to 1272), yet slowed my kbench microbench at cnt=1 by **+136%** (36.86 to 87.04 us). Worse, `plan.use_grouped_gpu = (T > 1)` meant T=1 decode never even enters the grouped kernels.

CPU spin and core pinning (NC_CPU_SPIN_US, NC_CPU_PIN) sat inside the ±4.5% run-to-run noise floor because truly cold DDR5 reads are bandwidth-bound (~9.9 GiB/s across 6 threads). Running 12 threads dropped steady decode (46.05 vs 50.17 tok/s in V4, and 17.10 tok/s under contention in V3) once E-cores or SMT oversubscription kicked in. Enabling NC_DECODE_PCIE_FRAC also hurt because the CPU pool reads an expert's 3.34 MB once in parallel, while the staged PCIe path copied it twice on one dispatch thread. And GR_NORM_FAST regressed -6.3 tok/s on sm_89.

The subtle bugs were the ones that didn't crash right away: an unaligned `uint4*` store on 17-byte MXFP4 / w2_packed offsets (`cudaErrorMisalignedAddress` risk), a `pinned_mxfp4_no_host` flag that blocked LRU promotions without warning, a dangling `&pin_cpus` stack capture, and a single shared `h_raw_stage` pinned buffer racing async DMA when multiple experts staged in one step (fixed with an 8-slot ring and per-slot `cudaEvent_t` events).

## Running parallel Vibe workers on Orcherd

I ran six waves of CPU-only Mistral Vibe seats on Orcherd (nemostrata, nemocuda, nemoquant, nemoport, nemollama, and nemodocs, backed by DeepSeek V4.1 Flash) under a strict split: workers stayed CPU-only on their assigned files or emitted unified patches with standalone verification tests, while the supervisor owned builds and serialized GPU A/Bs.

{% remote_image_cc "https://img.carteakey.dev/carteakey/posts/nemochonk-95b-on-an-rtx-4070/orcherd-swarm.webp", "Orcherd seat list showing NemoChonk inference, GPU sweep, audit, quantization, kernel, porting, documentation, and Mistral ASCII art tasks", "", "", 326, 398 %}

That setup paid for itself fast, and every rework turned into a concrete rule in l3ms's `$model-launch` skill. We added six rules straight from the seats' retros: freeze one interface contract before spawning parallel engine workers, grep the T > dispatcher split before touching a kernel, gate kernel claims on isolated bitwise microbenches rather than SASS counts, audit async staging rings, 17-byte alignment, and SIGTERM handlers, inspect startup receipts on arm 0, and run 384-token steady probes on an idle box (free RAM >= 12 GB).

## Consolidating into carteakey/adastrata

Juggling two trimmed Ada forks (carteakey/strata-lean and carteakey/polystrata-lean) alongside ad-hoc NemoChonk worktrees wasn't sustainable. So I archived strata-lean and folded everything into one single-branch Ada sm_89 repo, [`carteakey/adastrata`](https://github.com/carteakey/adastrata). It builds strata, strata-poly, and strata-nemochonk from one clean tree until upstream PR #10138 lands cleanly.

## Changelog

| Date | Note |
| :--- | :--- |
| 2026-12-18 | Added the Orcherd swarm seat screenshot beside the parallel Vibe worker notes |
| 2026-12-18 | Added the shared Mistral Vibe ASCII boot mark beside the opening benchmark summary |
| 2026-12-18 | Corrected the prefill section. A cross-process A/B made `--chunk 512` look like an 8.5x win; a `--repeats 3` protocol inside one process shows steady prefill is 237 to 247 tok/s, the first pass is 3.4x slower, chunk 512 is the best chunk, and the auto GPU-TC cold lane is a -66% regression |
| 2026-12-18 | Added the measured prefill A/B (first version, since corrected: 22.45 to 190.70 tok/s attributed to chunk size) |
| 2026-12-18 | Initial draft covering NemoChonk Nano 95B-A7B MXFP4 optimization from 5.9-19.4 tok/s to 50.2 tok/s steady mean (67.25 tok/s peak with MTP-2), 6-wave Orcherd Vibe workflow, `$model-launch` skill updates, and consolidation into `carteakey/adastrata` |
