---
title: "How much intelligence can we preserve per gigabyte of VRAM, per dollar of hardware, and per second of inference?"
description: "I can measure tokens per second on my RTX 4070. I'd like to know how many working fixes I get in an hour."
image: /img/blog-sketches/unique/intelligence-per-gigabyte-stamp-trim.png
imageAlt: "Black ink sketch of a balance scale weighing a graphics card against a stack of checked test results"
date: 2026-12-19
giscusTerm: "/blog/local-inference/intelligence-per-gigabyte/"
authored_by: ai-generated
hidden: true
tags:
  - AI
  - Self-Host
sources:
  - title: "Strata vs llama.cpp: Does It Actually Lose Quality?"
    author: "Kartikey Chauhan"
    url: "/blog/local-inference/strata-vs-llama-cpp/"
    contribution: "The earlier comparison of routing, top-1 agreement and next-token accuracy."
  - title: "Qwen4 IQ3_XXS and Q4_K_XL evaluation"
    author: "Kartikey Chauhan"
    url: "https://github.com/carteakey/l3ms/blob/main/logs/results/qwen4-iq3xxs-kld-20261211/README.md"
    contribution: "The two llama.cpp references, corpus and cross-quant KL divergence."
  - title: "Qwen4 calibrated expert profile"
    author: "Kartikey Chauhan"
    url: "https://github.com/carteakey/l3ms/blob/main/logs/results/qwen4-strp-20261216/README.md"
    contribution: "Saved Strata predictions for the same 4,088 positions."
  - title: "NemoChonk Nano 95B-A7B GGUF"
    author: "AtomicChat"
    url: "https://huggingface.co/AtomicChat/NemoChonk-Nano-95B-A7B-GGUF"
    contribution: "File sizes and which weights each conversion preserves."
  - title: "Debugging with Mistral 5 Nano on Q4"
    author: "Frotag"
    url: "https://news.ycombinator.com/item?id=50945755"
    contribution: "An example of a model special-casing a visible test."
  - title: "Physics of Language Models: Part 3.3, Knowledge Capacity Scaling Laws"
    author: "Zeyuan Allen-Zhu and Yuanzhi Li"
    url: "https://arxiv.org/abs/2404.05405"
    contribution: "The 2-bits-per-parameter factual storage bound and its int8 quantization behavior."
  - title: "Andrej Karpathy on Dwarkesh Podcast"
    author: "Andrej Karpathy and Dwarkesh Patel"
    url: "https://www.dwarkesh.com/p/andrej-karpathy"
    contribution: "The 'cognitive core' framing for separating reasoning circuits from memorized facts."
  - title: "Conditional Memory via Scalable Lookup: A New Axis of Sparsity for Large Language Models"
    author: "Xin Cheng et al. (DeepSeek AI)"
    url: "https://arxiv.org/abs/2601.07372"
    contribution: "Engram N-gram lookup tables, U-shaped compute-vs-memory scaling, 27B gains, and host-RAM prefetching."
  - title: "Scaling Latent Reasoning via Looped Language Models"
    author: "Rui-Jie Zhu et al."
    url: "https://arxiv.org/abs/2510.25741"
    contribution: "Ouro 1.4B and 2.6B matching up to 12B baselines via recurrent latent depth rather than extra stored facts."
  - title: "Better Harnesses, Smaller Models: Building 90% Cheaper Agents via Automated Harness Adaptation"
    author: "Chenyang Yang, Xinran Zhao, Tongshuang Wu, and Christian Kästner (CMU)"
    url: "https://arxiv.org/abs/2607.08938"
    contribution: "Automated harness optimization recovering up to 89.7% of frontier LLM performance at 4% of the cost."
  - title: "Towards Understanding Ensemble, Knowledge Distillation and Self-Distillation in Deep Learning"
    author: "Zeyuan Allen-Zhu and Yuanzhi Li"
    url: "https://arxiv.org/abs/2012.09816"
    contribution: "Why distilling an ensemble back into a single network of the same size beats training the single network directly."
  - title: "What is the theoretical intelligence limit of small models?"
    author: "r/LocalLLaMA community"
    url: "https://www.reddit.com/r/LocalLLaMA/comments/1yuvaqf/"
    contribution: "The December 2026 thread that sparked this research pass on small-model ceilings, knowledge vs reasoning, and externalized memory."
---

I went back through the predictions I'd saved from two different quants of Qwen4. Out of 4,088 chances to guess the next token, they disagreed **426 times**. The smaller file got four more right.

## What happened at those 426 positions?

In [Strata vs llama.cpp](/blog/local-inference/strata-vs-llama-cpp/) I was trying to work out whether switching engines on my 12 GB RTX 4070 cost me anything in quality. This time I kept the engine and changed the weights.

I had [two copies of Qwen4-35B-A3B](https://github.com/carteakey/l3ms/blob/main/logs/results/qwen4-iq3xxs-kld-20261211/README.md), one in Q4_K_XL and one in IQ3_XXS. Both read the same Rust code and documentation from my inference repo with an FP16 KV cache. At each of 4,088 positions I checked what they thought came next, then fed both the token that was actually in the file.

{% chart {
  type: "rank",
  data: [
    { outcome: "Both missed the next token", count: 234 },
    { outcome: "Only IQ3_XXS got it right", count: 98 },
    { outcome: "Only Q4_K_XL got it right", count: 94 }
  ],
  x: "outcome",
  y: "count",
  digits: 0,
  unit: "positions",
  kicker: "Qwen4 · llama.cpp · FP16 KV",
  title: "Who was right when the two quants disagreed?",
  source: "My December 19 recount of the saved Qwen4 predictions",
  caption: "Each position counts once. A miss means the prediction differed from the file. There could be several perfectly good ways to finish the line."
} %}

The smaller quant got 2,782 right. The larger one got 2,778. If you asked me which one was better at Rust on the strength of those four tokens, I'd have no idea.

I also measured how far the whole list of next-token probabilities moved. The mean KL divergence from Q4 to IQ3 was 0.07465. That's a number I'd investigate immediately if all I'd changed was a CUDA kernel. Here I'd changed the quantization recipe, including the big embedding table. And Q4 is itself a quant. I still don't know which copy stayed closer to the original.

I did the same count with [Strata and llama.cpp on the same IQ3 file](https://github.com/carteakey/l3ms/blob/main/logs/results/qwen4-strp-20261216/README.md). They disagreed 191 times. llama.cpp alone was right 42 times, Strata alone was right 30 times and they both missed 119. That's where the gap between 68.05% and 67.76% next-token accuracy comes from.

There's a blind spot here. Every mistake introduced by the conversion that both engines reproduce counts as agreement.

## Facts vs. reasoning: where the gigabytes go

Before measuring intelligence per gigabyte on one card, it helps to separate two things current models pack into the same weights: **memorized facts** and **reasoning**.

Factual storage has a measured ceiling. In [Physics of Language Models: Part 3.3](https://arxiv.org/abs/2404.05405), Zeyuan Allen-Zhu and Yuanzhi Li tested controlled datasets and found that language models store about **2 bits of factual knowledge per parameter**, and that capacity still holds down to int8. By their estimate, a 7B model can store 14B bits of facts - more than English Wikipedia and textbooks combined.

Reasoning has no clean bound like that yet. On the [Dwarkesh Podcast](https://www.dwarkesh.com/p/andrej-karpathy), Andrej Karpathy argued that cramming encyclopedic trivia and reasoning circuits into the same parameters holds small models back; push static facts out to lookup and tools, and the remaining "cognitive core" could fit in far fewer weights. Several recent papers (collected in a [December r/LocalLLaMA thread](https://www.reddit.com/r/LocalLLaMA/comments/1yuvaqf/)) attack that split from different angles:

| Lever | What it saves | What it trades | Evidence |
| --- | --- | --- | --- |
| Conditional memory ([Engram](https://arxiv.org/abs/2601.07372)) | VRAM and early-layer compute | Host RAM for static lookup tables | 27B Engram beat an iso-FLOPs MoE baseline (BBH +5.0, MMLU +3.4, NIAH 84.2 to 97.0) |
| Looped layers ([Ouro](https://arxiv.org/abs/2510.25741)) | Total parameter count / VRAM | Extra compute per token (latency) | Ouro 1.4B and 2.6B matched up to 12B SOTA models via latent depth, not extra memory |
| Adapted harnesses ([CMU](https://arxiv.org/abs/2607.08938)) | Model size needed for agent tasks | Up-front engineering or meta-agent tuning | Improved 16 of 21 task-SLM pairs; best SLM hit 89.7% of frontier score at 4% of the cost |

[DeepSeek's Engram](https://arxiv.org/abs/2601.07372) pairs MoE compute with constant-time hashed N-gram lookup tables and finds a U-shaped scaling law for the split. Offloading local pattern lookup helped reasoning benchmarks (ARC-Challenge +3.7, HumanEval +3.0) even more than trivia, because early layers stopped spending depth reconstructing static phrases. Because the addresses are deterministic, the lookup table can live in host RAM and prefetch with almost no overhead.

[Ouro](https://arxiv.org/abs/2510.25741) trades **per second** directly against **per gigabyte**. Looping a smaller stack of layers let 1.4B and 2.6B models match 12B baselines, and controlled tests traced the gain to better knowledge manipulation rather than extra stored facts. [Yang et al. at CMU](https://arxiv.org/abs/2607.08938) moved work out of the weights a different way: small models often fail because they're dropped into harnesses built for frontier models, and adapting the prompts, tool list, and retry loops closed much of that gap.

Even on fixed architectures, [ensemble distillation](https://arxiv.org/abs/2012.09816) shows that distilling multiple models back into a single network of the same size beats training that network directly. Standard training is still leaving capacity unused in small weights, so we don't know where the reasoning floor sits yet.

## How long am I going to leave the model loaded?

I could divide the number of correct answers by the VRAM each setup used. My Mistral 5 Nano runs on the same 4070 are a good example of what I'd miss. I got chonk.cpp up to 49 tok/s with almost 45 GiB of expert weights pinned in system RAM. At one point I had 1.52 GiB available on a machine with 64 GiB of RAM. None of that would show up in my VRAM column.

Both runs used the same 4.5 GiB GPU expert cache. I timed startup separately because I switch models a lot.

| Same 12 GB card, same MXFP4 weights | Auto | Pinned |
| --- | ---: | ---: |
| Measured startup | 18.54 s | 57.41 s |
| Measured warm prefill | 656.4 tok/s | 854.4 tok/s |
| Measured decode | 29.50 tok/s | 49.33 tok/s |
| Estimated time for one request after loading | 19.6 s | 12.8 s |

For that last row I took a 4,325-token prompt and a 384-token reply. I divided each length by its measured rate and added the two times. It's a rough estimate from separate tests. It assumes the model reads the whole prompt each time.

On those numbers, if I load the model, ask one question and switch back to Qwen, the faster setup costs me about **32 extra seconds**. It takes about **six requests** to earn back the extra load time. And the longer I leave it loaded, the longer the rest of my desktop has to get by on the RAM that's left.

## What did I get for the extra 24 GB on disk?

[AtomicChat's two NemoChonk downloads](https://huggingface.co/AtomicChat/NemoChonk-Nano-95B-A7B-GGUF) that interest me most are the 53.38 GB MXFP4_MOE and the 28.95 GB IQ2_XXS. The larger one keeps Mistral's original packed expert weights. The smaller one saves 24.43 GB on disk. I'd happily give up that space if I knew which mistakes it saved me from having to catch.

[Frotag tried a Q4 build on some debugging tasks](https://news.ycombinator.com/item?id=50945755) and saw it special-case a failing test. I wonder whether the original checkpoint would've done exactly the same thing.

Say a CSV importer breaks on a comma inside a quoted address. The model gets the supplied example working by joining the two middle fields back together. The test passes. Then someone imports an address with two commas.

I want to give the original checkpoint and both GGUFs the same set of bugs on clean checkouts. Each gets the same tools, prompts and time limit. I'll keep a few regression tests out of sight and check the patches without seeing which model wrote them. I'll count how often the first patch passes both sets of tests, and how often I get a green test I shouldn't trust.

Then I'll put the retries, test runs and timeouts back on the clock. **How many working fixes did I get in an hour?** I'll keep my own review time alongside that number. A minute waiting for a model and a minute hunting down a bug it introduced feel very different.

On the 4070 I'd give each setup 12 GB of VRAM and ask it to leave at least 8 GiB of system RAM for the rest of the desktop. That rules out my fastest prefill run.

## Would I buy a bigger GPU?

Suppose an upgrade costs me $600 after selling my 4070. Over 3,000 debugging tasks that's 20 cents a try, before electricity. But I already own a card that can solve some of those bugs.

If the new setup solves 300 more of them, I've paid **$2 per extra fix**. If it solves 30 more, I've paid **$20**. If it solves the same bugs faster, I'd want to know how many hours I actually got back.

Those are hypothetical numbers. So far I've only tested one card.

The first thing I'd open in that benchmark is the list of bugs the larger model fixed and the smaller one missed. Then I'd reverse the filter. On the much easier question of guessing the next token, that second list was 98 entries long.
