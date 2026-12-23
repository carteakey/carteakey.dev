---
title: "Fitting a Dense 30B on a 12 GB GPU: An Early Look at Muse Glimmer 1.5"
description: "A 3-bit quant and some budgeting got a dense 30B running at 50 to 80 tok/s on my RTX 4070."
image: /img/blog-sketches/unique/muse-glimmer-30b-on-an-rtx-4070-stamp-trim.png
imageAlt: "Monochrome sketch of an overpacked suitcase strapped shut, with a graphics card sticking out between folded clothes"
date: 2026-12-22
updated: 2026-12-22
giscusTerm: "/blog/local-inference/muse-glimmer-30b-on-an-rtx-4070/"
authored_by: ai-assisted
hidden: true
tags:
  - AI
  - Self-Host
sources:
  - title: "Muse Glimmer 1.5 30B"
    author: "Meta"
    url: "https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B"
    contribution: "The original model and its recommended sampling."
  - title: "Muse Glimmer 1.5 30B GSQ-RCO GGUF"
    author: "ISTA-DASLab"
    url: "https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF"
    contribution: "The IQ3_XXS file I run, and its benchmark scores against the original."
  - title: "Muse Glimmer 1.5 30B DFlash2 Q2_K_S-MIX GGUF"
    author: "prakharprasad"
    url: "https://huggingface.co/prakharprasad/Muse-Glimmer-1.5-30B-DFlash2-Q2_K_S-MIX-GGUF"
    contribution: "The smaller drafter that fits."
  - title: "Muse Glimmer 1.5: Intelligence, Performance & Price Analysis"
    author: "Artificial Analysis"
    url: "https://artificialanalysis.ai/models/muse-glimmer-1-5"
    contribution: "Index score and output tokens per task, read on December 22, 2026."
  - title: "Strata v0.2.38"
    author: "Niko1221"
    url: "https://github.com/Niko1221/Strata/releases/tag/v0.2.38"
    contribution: "The engine I run it on."
---

I never really hoped to run [Muse Glimmer 1.5](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B). It's a dense 30B, and in my experience that's not a great fit for my computer. I have 12 GB of VRAM and 64 GB of RAM, so I've always gone for models that can leave most of themselves in RAM.

Then ISTA-DASLab released [their quants](https://huggingface.co/ISTA-DASLab/Muse-Glimmer-1.5-30B-GSQ-RCO-GGUF) and I realized oh, it's really possible.

I haven't used it for real work yet, so this is an early look at how fast it runs and how to fit it. How good it is comes later.

## Why I got curious

I kept seeing reports that it gets things done in fewer tokens. Artificial Analysis has measured that for the four local models I care about right now:

| Model | Score | Output tokens per task |
| :--- | ---: | ---: |
| [NemoChonk (Mistral 5 Nano)](https://artificialanalysis.ai/models/mistral-5-0-nano) | 33 | 137k |
| [Muse Glimmer 1.5](https://artificialanalysis.ai/models/muse-glimmer-1-5) | 31 | 74.5k |
| [Qwen4 35B-A3B](https://artificialanalysis.ai/models/qwen4-35b-a3b) | 24 | 279k |
| [Inkling 2 Mini](https://artificialanalysis.ai/models/inkling-2-mini) | 19 | 221k |

So it's almost on the level of NemoChonk with about half the tokens. Qwen4 writes at around 230 tok/s on my card, but if it needs nearly four times as many tokens, Glimmer could finish at about the same time.

Those scores are for the full-size models, not the squeezed versions I run, so I still have to see it for myself.

## Dense means it all has to fit

[NemoChonk](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/) is 50 GiB and runs fine here, because each token only uses a few of its experts and the rest can wait in RAM. Glimmer uses all of its weights for every single token. If even a part of it falls out of VRAM, you feel it straight away.

ISTA's 3-bit file, IQ3_XXS, puts 9.94 GB on the GPU. They measured it at 99.7% of the original's average across three benchmarks. That covers what they tested for, and I've [said before](/blog/local-inference/nemochonk-95b-on-an-rtx-4070/) how I feel about that.

On llama.cpp it ran at 37 tok/s. That's usable. But a 12 GB card only has about 3 GB left after those weights, and everything else has to come out of that.

## Spending the last 3 GB

This is the part I find really fun. You have a limited budget, and you've got to find the sweet spot between context, quantization and a drafter.

A drafter is a tiny model that guesses the next few words, and the big one checks them. When it guesses well you get several words for the price of one. ISTA ships one for Glimmer at 1.65 GB, and it didn't fit. Part of the main model got pushed to the CPU and I was down to 5 to 8 tok/s.

My message to Claude at that point was "there must be a way to fit the drafter in xxs". There was. prakharprasad had made [a 0.93 GB version](https://huggingface.co/prakharprasad/Muse-Glimmer-1.5-30B-DFlash2-Q2_K_S-MIX-GGUF) of the same drafter, and with that one everything stayed on the GPU.

Then the context had to pay for it. The model's memory of your conversation also lives in VRAM, and storing it more precisely made long chats slower than plain llama.cpp. Storing it in 4 bits fixed that, and it's what Meta does in its own 4-bit version too.

| | llama.cpp | Strata with the drafter |
| :--- | ---: | ---: |
| Writing prose | 37 tok/s | 51 tok/s |
| Writing code | 37 tok/s | 78 tok/s |
| Writing with 53K tokens loaded | 34 to 35 tok/s | 35 to 45 tok/s |
| Reading those 53K tokens | 48 s | 48 s |

Those are single runs with the randomness turned off. At normal settings I got 49 on a story and 68 on code.

I also tried 128K of context. It works, but it took almost four minutes to read a 122K-token prompt and then wrote at about 20 tok/s. So I'm staying at 64K.

I checked that all this squeezing didn't cost accuracy on top of the quant. Given the same text, it guesses the next word right as often as llama.cpp does with the same file.

## The RAM is free again

NemoChonk can take almost 45 GiB of my RAM when I let it go full speed. Glimmer used roughly 4 GB. So I can give it the GPU and leave the RAM for everything else I have running, which could be a great combination.

The GPU is a different story. At its peak there's only about 430 MiB left, so don't open a game.

## How to run it

You'll need [Strata v0.2.38](https://github.com/Niko1221/Strata/releases/tag/v0.2.38) with its Glimmer engine, plus the IQ3_XXS file and the small drafter linked above. These are my settings for {% device "yeti" %}:

```text
--model Muse-Glimmer-1.5-30B-GSQ-RCO-IQ3_XXS.gguf
--draft dflash-Muse-Glimmer-1.5-30B-Q2_K_S-MIX.gguf
--draft-k 4             # guess 4 words at a time; the default was slower on prose
--ctx 65536
--kv q4_1               # context memory in 4 bits
--prefill-chunk 1024    # reads long prompts about 10% faster than 512

temperature 1.0, top-p 0.95, top-k 64
```

It's text only for now. Glimmer can read images, but I haven't tried to fit that part.

It also thinks a lot before it answers, so give it a generous token limit. One of my short tests ran out before it said anything.

The full config and all the runs are in the [l3ms repo](https://github.com/carteakey/l3ms).

## What's next

NemoChonk is still the most promising model I have. But we now have four great companies making local models that are actually comparable, so I'm setting up a proper benchmark for Qwen4, NemoChonk, Inkling and Glimmer, based on what I've learned from running them. More results to come soon.
