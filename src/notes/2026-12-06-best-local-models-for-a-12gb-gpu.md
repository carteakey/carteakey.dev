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

{% remote_image_cc "https://img.carteakey.dev/carteakey/notes/12gb-model-cards-qwen4-35b-a3b.webp", "Model card for Qwen4-35B-A3B: 121 t/s decode, 2,909 t/s prefill at 128k, 79% qualms pass rate", "max-w-sm border border-surface-border", "Qwen4-35B-A3B on Strata. The full setup is in my Qwen4 post." %}

{% remote_image_cc "https://img.carteakey.dev/carteakey/notes/12gb-model-cards-inkling-2-mini.webp", "Model card for Inkling 2 Mini: 110 t/s decode, 1,534 t/s prefill at 128k, 79% qualms pass rate", "max-w-sm border border-surface-border", "Inkling 2 Mini on PolyStrata." %}

{% remote_image_cc "https://img.carteakey.dev/carteakey/notes/12gb-model-cards-qwen38-flash-next.webp", "Model card for Qwen3.8 Flash-Next: 76 t/s decode, 1,693 t/s prefill at 128k, 77% qualms pass rate", "max-w-sm border border-surface-border", "Qwen3.8 Flash-Next on PolyStrata, 2 of 3 rounds so far. Games were checked for valid code, not played yet." %}
