---
title: "Passing the Baton from Gemini 3.8 Flash"
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: "Everyone is waking up to Gemini 4 Neon, but Gemini 3.8 Flash was the OG Neon for me long before the hype."
date: 2026-12-02
authored_by: ai-assisted
tags:
  - AI
  - Agents
---

Everyone is waking up to Gemini 4 Neon right now, and I get why. It's very pleasant to work with (I'm even writing this note with it), and it's already in my [AI stack](/ai/).

Still, this feels like passing the baton from Gemini 3.8 Flash. Before all the hype around Neon, 3.8 Flash was the OG Neon for me.

Back when I wrote [TPS over Quality](/notes/tps-over-quality/), I fell into Gemini 3 Flash by accident after burning through my bigger model quotas and realized how much more fun a fast iteration loop is. Gemini 3.8 Flash kept that speed with a million-token context window and became my default for agent loops and refactoring. It's been S-tier on my [model tier list](/folio/model-tier-list/) for a reason.

My [Tokemon](https://github.com/carteakey/tokemon) numbers back that up - 5.5 billion tokens (12.2% of my tracked usage), #2 overall right behind Opus 5.5 at 7.1B.

{% image_cc "./src/static/img/notes/tokemon-gemini-3-8-flash.png", "Tokemon model usage table showing Opus 5.5 at 7.1B tokens (15.7%), gemini-3.8-flash at 5.5B (12.2%), glm-5.3-flash at 5.4B (12.0%), GPT-5.6 Luna at 4.4B (9.7%), and deepseek-v4-1-flash at 3.4B (7.4%)", "max-w-sm border border-surface-border", "Tokemon lifetime model share, with Gemini 3.8 Flash at #2 (5.5B tokens)." %}

{% update "2026-12-29", "Correction" %}
Tokemon was [counting some Claude Code messages more than once](https://github.com/carteakey/tokemon/pull/95) when I took that screenshot. With that fixed, Opus 5.5 was at 3.3B on December 2, and Gemini 3.8 Flash was #1 with 14% of my usage.
{% endupdate %}

Neon is a great handoff and I'm already using it a lot, so I'm glad people are seeing the appeal. 3.8 Flash was a special model for me before the hype, and it deserves a proper send-off.
