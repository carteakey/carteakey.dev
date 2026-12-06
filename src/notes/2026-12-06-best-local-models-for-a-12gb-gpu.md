---
title: "My 3 Best Local Models for a 12 GB GPU"
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: "Qwen4-35B-A3B, Inkling 2 Mini and Qwen3.8 Flash-Next on an RTX 4070, tested and compared."
date: 2026-12-06
authored_by: ai-assisted
tags:
  - AI
  - Self-Host
tweet_url: "https://x.com/_carteakey/status/2129712024007627222"
---

My 3 best local models for a 12 GB GPU (RTX 4070), tested and compared:
- Qwen4-35B-A3B: fastest, best all-rounder
- Inkling 2 Mini: close second, great for building things
- Qwen3.8 Flash-Next: slower, but the most thorough

{% remote_image_cc "https://img.carteakey.dev/carteakey/notes/12gb-model-cards-public.webp", "Three model cards side by side. Qwen4-35B-A3B: 121 t/s decode, 2,909 t/s prefill, AA Intelligence Index 25, best non-hallucination rate. Inkling 2 Mini: 110 t/s, 1,534 t/s, index 20. Qwen3.8 Flash-Next: 76 t/s, 1,693 t/s, index 28, best on Terminal Bench, FrontierCode, HLE-Diamond and Work360.", "w-full border border-surface-border", "Published benchmarks (Qwen's launch chart, model cards, Artificial Analysis) next to the decode and prefill I measured on my RTX 4070." %}
