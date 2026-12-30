---
title: "Burning the Claude Holiday Bonus"
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: "Anthropic doubled Claude usage for the holidays. I burned 1.4B tokens in two days, draining every subscription to 0%."
date: 2026-12-23
authored_by: ai-assisted
tweet_url: "https://x.com/_carteakey/status/2135885220276539731"
tags:
  - AI
  - Self-Host
---

{% update "2026-12-29", "Correction" %}
The token and dollar numbers below are too high. Tokemon was [counting some Claude Code messages more than once](https://github.com/carteakey/tokemon/pull/95). The corrected total for December 22 and 23 is 1.41B tokens: 457M on l3ms, 191M on tokemon and 133M on vanshavali. I've left the original text and screenshots as they were.
{% endupdate %}

Anthropic is running a [holiday promotion](https://support.claude.com/en/articles/19096155-holiday-2026-usage-promotion) - usage counts at half rate until January 3, plus a one-time limit reset up for grabs until December 24. I did the only sensible thing with a doubled allowance: I used it.

The last 24 hours, according to [tokemon](https://github.com/carteakey/tokemon): 2.35B tokens across 74 threads, +209% over the previous window. 99.4% came from cache, which the dashboard informs me "saved" $7,491.83. Window cost at list price: $1,039.86. Peak hour: 391.7M tokens. The average thread is now 31.7M tokens long, which I choose not to think about.

{% image_cc "./src/static/img/notes/tokemon-binge-trend.png", "Tokemon token trend panel showing 2,347,250,002 window tokens across 2 active days (Dec 22 to Dec 23), up 209.1% versus the previous window, 74 threads averaging 31.7M tokens, 99.4% cache hit rate, and a window cost of $1,039.86, with hourly bars peaking at 391.7M", "border border-surface-border", "The 24-hour window, Dec 22 - 23: 2.35B tokens, 74 threads, peak hour 391.7M." %}

Where it went: l3ms took the biggest chunk (764.9M, 32.6%) - my local model-serving stack on the Yeti GPU box, where this round went to serving NemoChonk 95B headless (multi-user.target to free RAM) and debugging why its thinking traces truncated and the effort mapping drifted. Then tokemon itself (515.9M, 22% - very on brand), vanshavali (342.9M), k-squared (226.5M), lytte (129.9M) and llama.cpp-chonk (82.3M).

{% image_cc "./src/static/img/notes/tokemon-binge-projects.png", "Tokemon usage by project table for the window: l3ms 764.9M tokens (32.6% share), tokemon 515.9M (22.0%), vanshavali 342.9M (14.6%), k-squared 226.5M (9.7%), lytte 129.9M, kchauhan 120.9M and llama.cpp-chonk 82.3M", "border border-surface-border", "Where the tokens went. l3ms and tokemon alone are over half." %}

The damage report: Claude Pro, ChatGPT Plus, Gemini and Google AI are all at 0% and recharging. The only survivors are the Mistral Included API ($11.50 of $14.99 left) and Vibe Code ($76.86 of $150 left).

{% image_cc "./src/static/img/notes/tokemon-binge-quotas.png", "Tokemon Available now panel: Mistral Included API with $11.50 of $14.99 left, Vibe Code with $76.86 of $150 left, ChatGPT Plus at 40% left, and a Recharging list of seven subscriptions including Claude Pro, ChatGPT Plus, Gemini models and Google AI Consumer all at 0% left", "border border-surface-border", "The damage report. Everything at 0% except two Mistral plans." %}
