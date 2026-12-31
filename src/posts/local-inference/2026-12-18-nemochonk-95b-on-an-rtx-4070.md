---
title: "Running NemoChonk 95B on a 12 GB GPU Without Quantizing It Further"
description: "Why Mistral 5 Nano is the perfect size for my RTX 4070 and 64 GB of RAM, and how I got it running well."
image: /img/blog-sketches/unique/nemochonk-95b-on-an-rtx-4070-stamp-trim.png
imageAlt: "A contented cat spills over the sides of a small cardboard box."
date: 2026-12-18
updated: 2026-12-30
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
  - title: "Mistral 5 Nano Benchmark Results for Data Analysis"
    author: "Plotly"
    url: "https://plotly.com/blog/mistral-5-nano-plotly-data-analytics-bench/"
    contribution: "Independent evaluation on 43 data analysis questions."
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
    contribution: "Ada sm_89 fork on chonk.cpp v2.1.0 (branch megachonk-v2.1.0-ada) with sparse attention, partial RAM pinning, GPU on-demand vision, and CUDA cherry-picks."
  - title: "V3sr/chonk.cpp v2.1.0 and PRs #13 to #16"
    author: "V3sr and contributors"
    url: "https://github.com/V3sr/chonk.cpp/releases/tag/v2.1.0"
    contribution: "Upstream v2.1.0 base, on-demand mmproj PR #13, and community GPU benchmarks alongside my upstream PRs #14, #15, and #16."
  - title: "NimbleChonk"
    author: "hamb1y"
    url: "https://github.com/hamb1y/nimblechonk"
    contribution: "Linux C++20/CUDA/io_uring engine forked from Straull/ChonkStream that runs native MXFP4 NemoChonk with a compact RAM arena and built-in MTP."
  - title: "4,088-pos full-vocab KLD check and PRs #11 to #13"
    author: "Kartikey Chauhan"
    url: "https://github.com/hamb1y/nimblechonk/issues/10"
    contribution: "Full-vocabulary KLD ablation showing MXFP8 GDP cuts mean KLD 37% over default NVFP4 GDP, plus PRs for Pi compaction/tool images (#12), CLI/tool_choice/schema (#11), and GPU-borrowed vision (#13)."
---

I wanted to run [Mistral 5 Nano (NemoChonk 95B-A7B Preview)](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) because it's the perfect size for my machine. With 12 GB of VRAM and 64 GB of RAM, I can run it at the precision Mistral released it in, without quantizing it any further.

I think that's huge. It feels like a spiritual successor to the gpt-oss-120b of yesteryear, and it's great to see Mistral finally make such a big jump.

## We don't really know what quantization takes away

Most models I run at home have been squeezed down to 2 or 3 bits to fit. Unsloth and ISTA-DASLab do a great job of it, but I don't think we realize how much lobotomy happens along the way.

You can test a quant and find it's 95% as accurate as the original. But that only covers the things you tested for. The vibes and feel of the model might also go down, and nobody can quite put their finger on what got lost.

NemoChonk is released in MXFP4, a 4-bit format. It was trained in 8-bit, so I can't promise nothing was lost on the way. But Mistral made that call, and [the AtomicChat file I run](https://huggingface.co/AtomicChat/NemoChonk-Nano-95B-A7B-GGUF) doesn't squeeze those weights again. They're about 95% of the model.

## Why this model

I'm hoping it's better at prose than the Qwen models. I haven't compared them properly yet, so that's still a hope.

I'm also a data analyst at a cybersecurity firm, and it looks good at both halves of that:

- **Data analysis:** it passed 38 of 43 questions on [Plotly's benchmark](https://plotly.com/blog/mistral-5-nano-plotly-data-analytics-bench/), level with GLM-5.3-Flash and Qwen 3.8 27B.
- **Defensive security:** it scored 64.4 on Artificial Analysis' Cyber Index against 49.9 for GLM-5.3-Flash, which is more than three times its size. Those scores are preliminary, and they come from [Mistral's model card](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview).

GLM still beats it on the coding agent tests in the same card.

I also like how it was made. Mistral pretrained it together with NVIDIA, through the Nemotron Coalition, and then did the post-training themselves. Hence Nemo and chonk.

## Getting 95 billion parameters onto a 12 GB card

The file is 49.7 GiB, so most of it has to sit in system RAM. What saves it is that NemoChonk is a mixture of experts. Each of its 28 expert layers has 512 small networks (the experts), and each token only uses 10 of them. If the ones that keep coming up stay on the GPU, the rest can wait in RAM until they're needed.

I started with llama.cpp. With every expert on the CPU I got 6 to 10 tok/s. Giving the GPU a cache for the popular ones got me to 19.

### Strata: fast at writing, slow at reading

Strata runs my other big models, so I tried [RubenTorney's NemoChonk engine](https://github.com/Niko1221/Strata/pull/10138) for it next. My first build also managed 19 tok/s, but it took 159 seconds to start and wrote 35 GiB of temporary files to my SSD. It was making a second, rearranged copy of the experts, and that didn't fit in RAM.

So we stopped making the copy. Startup dropped to 7 seconds and the temporary files went away.

After that it was mostly about fitting more experts on the card, and picking the right ones. The funniest bug was in my calibration script. I'd spent all this time working out which experts to keep on the GPU, and the script had never saved the list. My benchmark killed the server before it got around to writing the file.

With that fixed, only about 15% of the experts fit on the GPU, but the one it needed was already there 77% of the time.

{% chart {
  type: "steps",
  kicker: "Short replies · RTX 4070 12 GB · MXFP4_MOE",
  title: "Writing the same six short replies, from 19 to 42 tok/s on Strata",
  source: "my runs on Yeti",
  unit: "t/s",
  points: [
    { val: 19.36, lbl: "llama.cpp", sub: "GPU cache" },
    { val: 19.05, lbl: "First Strata", sub: "35 GiB on SSD" },
    { val: 42.43, lbl: "Final Strata", sub: "More experts on GPU", highlight: true }
  ],
  caption: "Median writing speed after one warmup. Longer replies averaged about 50 tok/s on the final build."
} %}

But the model also has to read your prompt before it can answer, and there Strata was slow. A 4,000-token prompt took about 18 seconds. Writing one token needs 10 experts per layer, but reading a big chunk of text can need nearly all 512, and most of those aren't on the GPU.

### chonk.cpp: much faster at reading

[chonk.cpp](https://github.com/V3sr/chonk.cpp) is V3sr's version of llama.cpp, tuned for this model. It wrote at about the same speed as Strata and read a similar prompt in about 5 seconds. Its answers also stayed closer to plain llama.cpp, so it became my preferred engine for NemoChonk at first.

The catch is RAM. To go that fast it locks the experts in place so the GPU can fetch them directly. That's called pinning, it takes 44.6 GiB, and at one point I had 1.52 GiB left. With pinning off I had plenty of RAM, but writing dropped to under 30 tok/s.

My patch pins as many layers as will safely fit and leaves the rest to Linux. With 16 of the 28 layers pinned, I still got 39 tok/s and had about 26 GiB of RAM free. If you have 64 GB, this is the change that matters most.

I keep it in a fork called [MegaChonk](https://github.com/carteakey/megachonk), because at 50 GiB on a 12 GB card, regular chonk didn't quite cover it. I've been sending my changes back to chonk.cpp too, and [this one](https://github.com/V3sr/chonk.cpp/pull/15) is still in review.

{% chart {
  type: "steps",
  kicker: "Reading a 4,325-token prompt · RTX 4070",
  title: "Reading the same prompt went from 6.6 to 3.6 seconds",
  source: "my runs on Yeti",
  unit: "t/s",
  points: [
    { val: 656.4, lbl: "chonk.cpp", sub: "Not pinned" },
    { val: 854.4, lbl: "chonk.cpp", sub: "Pinned" },
    { val: 1209.8, lbl: "MegaChonk", sub: "Pinned", highlight: true }
  ],
  caption: "Same prompt and model files, with a context of about 6K tokens."
} %}

### 128K context, and images

Those speeds were with a small context. Going up to 128K takes room on the GPU away from the experts, and writing dropped from about 51 to 42 tok/s.

I got most of that back by letting the CPU work on some of the experts that aren't on the GPU, instead of copying them all over. Now it's about 49 tok/s.

Images were harder. The part that reads them is 3.14 GiB, and I didn't want it sitting on the GPU all the time. On the CPU, a single 512x512 image took around 50 seconds. chonk.cpp can now load it onto the GPU only while there's an image to look at, and after a one-line fix to get that working in my build, the same image takes about 2 seconds. I later moved MegaChonk vision back to host RAM (`--no-mmproj-offload`, about 5 s on CPU idle) after a 3-image 72K prompt ran out of VRAM.

### The setting that wasn't doing anything

chonk.cpp can also stream experts through the GPU in bulk while it reads a prompt. I turned that on and assumed it was working. When I finally checked the logs, it had been falling back to the slow path every single time, because my card didn't have enough room for it.

There's another mode that does fit, and it made a 14,000-token prompt 26% faster. It had been sitting in the build I was already running. So if you turn this on, check the log.

## Letting a swarm of agents at it

I didn't do most of this by hand. I had a bunch of agents working on it through [Orcherd](https://github.com/carteakey/orcherd), to varying success.

{% vibe_cat %}

{% remote_image_cc "https://img.carteakey.dev/carteakey/posts/nemochonk-95b-on-an-rtx-4070/orcherd-swarm.webp", "Orcherd seat list showing the NemoChonk kernel, benchmark, audit and documentation tasks", "", "", 326, 398 %}

The Mistral Vibe workers were useful for porting patches and checking each other's code, and one of them caught a mistake in a proposed fix. But plenty of clever ideas made no difference once I ran the real model.

One thing I learned is that smaller models can't optimize inference as well as models like Opus or Gemini Neon.

## It thinks like a caveman

Once I started using it in a real coding session, I noticed something funny in its thinking trace. Inside its reasoning block, NemoChonk writes like a caveman. It drops articles and prepositions and thinks in clipped fragments:

> I need respond to user request. Should consider context: coding assistant in repo l3ms...

> I have dirty repo unrelated. Should not touch.

Then it closes the thinking block and writes completely normal English in the actual reply. It feels intentional, like a way to burn fewer tokens while thinking without hurting the final answer, and it's pretty funny to watch scroll by.

## What's left

On MegaChonk, I never got MTP to pay off because it ate VRAM the expert cache needed more: about 34 tok/s against 40 without it. DFlash 2 didn't beat it either.

Then [NimbleChonk](https://github.com/hamb1y/nimblechonk) showed up. It's a Linux fork of Straull's ChonkStream rather than llama.cpp, and it shrinks the dense layers and KV cache enough that built-in MTP actually fits on a 12 GB card alongside ~2,000 hot experts instead of MegaChonk's 1,181. It uses its own `.ncxmodel` bundle instead of GGUF, skips Linux page-cache double buffering with `io_uring` `O_DIRECT`, and drops idle CPU use to zero.

The catch was the quality claim. The README reported 100% top-1 agreement and 0.0027 mean KLD over 256 tokens. When I ran my usual 4,088-position full-vocabulary check against plain llama.cpp f16 KV on the same MXFP4 weights, default `gdp_nvfp4` landed at **0.0123 mean KLD** (95.4% top-1, +0.12% PPL). Still way cleaner than a 3-bit quant (IQ3_S is around 0.042), just not as tight as the 256-token sample made it look. Flipping `gdp_nvfp4` off (keeping GDP in MXFP8) cut KLD 37% to **0.0077** (96.5% top-1, -0.21% PPL) while actually improving warm medians on math, code, and text.

I hit two real bugs in v1.2.5: Pi compaction returning HTTP 400 on consecutive assistant messages, and greedy runs drifting after a cache clear. I filed the [KLD ablation](https://github.com/hamb1y/nimblechonk/issues/10) and sent three PRs upstream: [Pi compaction, tool-result images, and thinking budgets](https://github.com/hamb1y/nimblechonk/pull/12), [`tool_choice`, `json_schema`, and CLI flags](https://github.com/hamb1y/nimblechonk/pull/11), and a [GPU-borrowed Pixtral vision encoder](https://github.com/hamb1y/nimblechonk/pull/13) reusing the engine's own slab-loan hook so non-AVX-512 CPUs don't sit on slow CPU vision.

{# DRAFT NOTE: once /blog/local-inference/nemochonk-95b-engine-shootout/ is un-hidden, add a link here to the 5-engine shootout (Basalt-Ada, Strata ncx, NimbleChonk, MegaChonk, llama.cpp). #}

## How to run it

Here's where both native MXFP4 engines stand on {% device "yeti" %}:

| | MegaChonk v2.1.0 | NimbleChonk (`--gdp-nvfp4 off`) |
| :--- | :--- | :--- |
| Context | 128K | 128K (supports up to 512K) |
| Writing, short prompts | about 49 tok/s | 104.2 tok/s matched daily-sampled (`91.8` earlier 4-prompt mean) |
| 122K prefill / decode | 701 / 43.1 tok/s | 2,109 / 87.1 tok/s |
| 4,088-pos mean KLD (top-1) | 0.0033 (98.1%) | 0.0077 (96.5%) |
| Vault codes at 122K | 8 of 8 | 8 of 8 |
| Idle CPU | 0.01 cores | 0.00 cores |
| Reading a screenshot | about 5 s on CPU (512px) | 5.21 s on GPU for 1288x728 (`0 s` cached, [PR #13](https://github.com/hamb1y/nimblechonk/pull/13)) |
| Starting up | about 30 seconds | 86 seconds (0 SSD experts in 100% RAM mode; `0.43 s` 16K chat switch via `/dev/shm`) |

Check your RAM before you start MegaChonk. It wants about 49 GB free, and with less it keeps rereading parts of the model from disk. Rereading one 40,000-token chat took 199 seconds when RAM was short, and 43 when it wasn't. (NimbleChonk takes about 40 GB and leaves 15 to 17 GiB free.)

I also checked that the engine wasn't doing any lobotomy of its own. Given the same text, it picks the same next word as plain llama.cpp 98% of the time. It also found all 8 codes I hid in a 122,000-token prompt.

You'll need [MegaChonk](https://github.com/carteakey/megachonk), which has build steps for RTX 40-series cards in its README, and AtomicChat's [`MXFP4_MOE` files](https://huggingface.co/AtomicChat/NemoChonk-Nano-95B-A7B-GGUF). Skip their Q4_K_M download, because it's 5.67 GB bigger and squeezes the weights again. These are the main settings for 12 GB of VRAM and 64 GB of RAM. The [README](https://github.com/carteakey/megachonk#run) has the full command:

```text
LLAMA_MOE_CACHE_BORROW=0
LLAMA_MOE_PREFILL_STREAM=1
LLAMA_MOE_PREFILL_STAGE_OVERLAP=1   # the mode that fits on 12 GB
LLAMA_MOE_CACHE_DIRECT_IO=0
LLAMA_MOE_PIN_RESERVE_MIB=6144      # keep 6 GiB of RAM free
LLAMA_NEMOCHONK_PARSER=1            # fixes some tool calls

# let the CPU share the work, text only
LLAMA_CHONK_CPU_COLD_MISS=1
LLAMA_CHONK_CPU_COLD_THREADS=4
LLAMA_CHONK_CPU_COLD_PIN=0
LLAMA_CHONK_CPU_COLD_ALLOW_APPROX=1
LLAMA_CHONK_CPU_COLD_MAX_PER_LAYER=10
LLAMA_CHONK_CPU_COLD_MAX_ROWS=1
LLAMA_CHONK_CPU_COLD_MAX_CRF=1000
CHONK_DUAL_PIPE_CPU_FRAC=0.5

-c 131072 -np 1 -b 4096 -ub 2048 --cache-ram 0 -ctk q8_0 -ctv q8_0
--cpu-moe -ot 'token_embd\.weight=CPU' --load-mode auto
--moe-cache-fit -fitt 512 --moe-cache-cpu-share 0.00
-t 10 -tb 16 --reasoning-effort low

# For images, leave out the CPU lines, add --mmproj MMPROJ_FILE.gguf
# --no-mmproj-offload, and change to LLAMA_MOE_PIN_RESERVE_MIB=9444
```

The full benchmarks and everything that didn't work are in the l3ms repo: [the first runs](https://github.com/carteakey/l3ms/tree/main/logs/results/nemochonk-20261218) and [the current build](https://github.com/carteakey/l3ms/tree/main/logs/results/megachonk-v2.1.0-20261223).

## Changelog

| Date | Note |
| :--- | :--- |
| 2026-12-30 | Tested NimbleChonk v1.2.5 (`--gdp-nvfp4 off`, 100% RAM mode at 91.8 mean / 87.1 tok/s at 122K), ran a 4,088-pos full-vocab KLD check, and opened upstream Issue #10 and PRs #11 to #13. |
| 2026-12-23 | Moved to MegaChonk v2.1.0. Updated the speeds and settings, and added how much free RAM it needs. Added a note on NemoChonk's caveman-style internal thinking. |
| 2026-12-22 | Rewrote the post to be easier to read, starting with why I run this model. Added the faster prompt reading and the latest MTP result. |
| 2026-12-21 | Moved to MegaChonk v2.0 with 128K context and vision on the GPU. |
| 2026-12-18 | First runs on llama.cpp, Strata and chonk.cpp. |
