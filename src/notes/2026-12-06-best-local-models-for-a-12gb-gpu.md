---
title: "My 3 Best Local Models for a 12 GB GPU"
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: "Qwen4-35B-A3B, Inkling 2 Mini and Qwen3.8 Flash-Next on an RTX 4070, tested and compared."
date: 2026-12-06
updated: 2026-12-15
authored_by: ai-assisted
tags:
  - AI
  - Self-Host
tweet_url: "https://x.com/_carteakey/status/2129712024007627222"
---

My 3 best local models for a 12 GB GPU (RTX 4070), tested and compared:
- Qwen4-35B-A3B: fastest, best all-rounder (updated Dec 15 to **230 tok/s sampled / 240.5 greedy** and **3,444 to 3,488 tok/s prefill** on Strata 0.1.81 with GSQ-RCO IQ3_XXS + DFlash 2 and 6,776 GPU expert slots at 256k context, see [the Strata 0.1.81 update](/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/#strata-0-1-81-655-mib-back-and-zero-quality-loss))
- Inkling 2 Mini: close second, great for building things
- Qwen3.8 Flash-Next: slower, but the most thorough

{% image_cc "./src/static/img/notes/12gb-model-cards-public.webp", "Three model cards side by side. Qwen4-35B-A3B: 121 t/s decode, 2,909 t/s prefill, AA Intelligence Index 25, best non-hallucination rate. Inkling 2 Mini: 110 t/s, 1,534 t/s, index 20. Qwen3.8 Flash-Next: 76 t/s, 1,693 t/s, index 28, best on Terminal Bench, FrontierCode, HLE-Diamond and Work360.", "w-full border border-surface-border", "Published benchmarks (Qwen's launch chart, model cards, Artificial Analysis) next to the decode and prefill I measured on my RTX 4070." %}

*Note: the model cards image above reflects the original Dec 6 `UD-Q4_K_XL` measurement (121 t/s decode, 2,909 t/s prefill) before the Dec 11 GSQ-RCO IQ3_XXS + DFlash 2 upgrade.*

## Changelog

| Date | Note |
| --- | --- |
| 2026-12-15 | Updated Qwen4-35B-A3B to 230 tok/s sampled (240.5 greedy) on Strata 0.1.81 with 6,776 GPU expert slots |
| 2026-12-11 | Noted the Qwen4-35B-A3B jump to 218 tok/s sampled (240 greedy) with GSQ-RCO IQ3_XXS + DFlash 2 and clarified the Dec 6 graphic baseline |
| 2026-12-06 | Initial note comparing Qwen4-35B-A3B, Inkling 2 Mini, and Qwen3.8 Flash-Next on 12 GB VRAM |
