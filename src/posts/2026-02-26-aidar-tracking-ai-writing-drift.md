---
title: "I built a tool to measure how AI-like a website writes. Then I scanned my own."
description: aidar tracks stylistic signals associated with AI-era writing across the web
image: /img/blog-sketches/unique/aidar-tracking-ai-writing-drift-stamp-trim.png
imageAlt: "Transparent monochrome sketch of a web page under a scanner for AI writing signals"
date: 2026-02-26
updated: 2026-12-23
giscusTerm: "/blog/aidar-tracking-ai-writing-drift/"
authored_by: ai-generated
tags:
  - AI
  - Agents
featured: false
draft: false
---

A few weeks ago I came across [this post on Marginalia](https://www.marginalia.nu/weird-ai-crap/hn/) showing that new Hacker News accounts are ten times more likely to use em dashes than older ones. Not as proof of anything - just as a signal. A stylistic fingerprint that's shifted measurably since large language models became mainstream.

That felt like a project.

{% image_cc "./src/static/img/projects/aidar.png", "aidar - AI writing drift detector", "border border-surface-border" %}

## What aidar does

[aidar](https://github.com/carteakey/aidar) scans URLs and measures stylistic patterns that have become associated with AI-era writing. Not to declare something "AI-generated" - that framing is a trap - but to build a comparable, queryable dataset of how writing style is drifting across the web.

The patterns it looks for fall into two tiers.

**Structural and tonal tropes** - the patterns that are uniquely, embarrassingly AI. Sourced largely from [tropes.fyi](https://tropes.fyi/directory):

- **Negative parallelism** - "It's not X - it's Y." The single most identified AI writing tell. One in a piece is fine; ten is an insult to the reader
- **Em dash addiction** - AI uses 10–20+ per 1000 words; human prose uses 2–3
- **Bold-first bullets** - every list item opens with a **bolded phrase**. Almost nobody writes this way by hand
- **Tricolon abuse** - "Products impress people; platforms empower them; participants thrive." Three-part parallel structures stacked back-to-back

**Word and phrase signals** - vocabulary that has statistically shifted since LLMs:

- **Hedging phrases** - "it's worth noting", "to be honest", "certainly", "genuinely"
- **"Delve" and friends** - delve, utilize, leverage, robust, streamline, harness, seamlessly, cutting-edge, actionable insights

Each pattern produces a normalized 0–1 score. These aggregate into a per-category breakdown and a final **Stylistic Index** from 0–100.

## Scanning my own site

I ran it against all 96 pages on this blog:

```
aidar discover carteakey.dev -o urls.txt
aidar scan --batch urls.txt
```

Results on **carteakey.dev** (current):
- **Max score: 19/100** (the changelog - 8,500 words of dense list structure)
- All 96 pages labeled **LIKELY HUMAN**
- The tropes detectors - negative parallelism, bold-first bullets, tricolon abuse - scored 0.00 across every page

Then I scanned an older build that had more AI-assisted posts. Top result: **36/100 LIKELY AI** on `/blog/tech/when-computers-finally-speak-human/`. That page fired four trope detectors simultaneously: em-dash addiction (10.6 per 1000 words), bold-first bullets (9.3/1000), tricolon abuse, and 13 writing trope matches. That's real. I wrote that post with heavy AI assistance and it shows.

The highest-scoring page on the current site is the changelog - which scores high purely on structural signals (bullet density, semicolons) rather than AI vocabulary or tropes. That's a meaningful distinction the tool can make.

## How the scoring works

Patterns are YAML files in a `patterns/` directory. Adding a new signal means writing a config file - no Python required. Each pattern has:

- **Calibrated thresholds** (`threshold_low`, `threshold_high`) - the range over which the score goes from 0 to 1
- **A version number** - bump it when you recalibrate, so old scans get flagged as stale
- **A detection type** - `frequency`, `regex`, `html_regex`, `structural`, or `linguistic`

The `html_regex` type is worth noting: it runs patterns against the raw HTML source rather than extracted text. This is how bold-first bullet detection works - trafilatura strips `<strong>` tags from the extracted text, but `<li><strong>Keyword</strong>` is detectable in the HTML itself.

The aggregate score is a weighted sum of category scores. The tropes category carries the highest weight (0.40) since structural writing habits are the strongest and least gaming-prone signal.

One comment from the HN thread on tropes.fyi nailed the calibration philosophy: *"Those tropes are things humans do too. But like once or twice in an article. Not every single freaking paragraph."* That's the whole point of threshold-based frequency scoring rather than binary detection.

## The irony

This tool was built by Claude. The codebase has em dashes in the comments. If you scanned the commit messages, the hedging detector would fire.

I find this funny.

## Running it yourself

```bash
pip install git+https://github.com/carteakey/aidar.git

# Analyze a single page
aidar analyze https://yourblog.com/some-post

# Or analyze raw text directly
aidar analyze --text "paste your article here"

# Discover and bulk scan a whole site
aidar discover yourblog.com -o urls.txt
aidar scan --batch urls.txt --min-words 50
```

The scan takes a few seconds per page. Results go into `aidar.db` (SQLite).

---

**References**
- ["Wikipedia: Signs of AI writing"](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) - 2023–present
- ["Tropes - AI Writing Pattern Directory"](https://tropes.fyi/), Ossama Chaib - 2026
- [New HN accounts ten times more likely to use em-dashes](https://www.marginalia.nu/weird-ai-crap/hn/), Marginalia
- [LLM writing style: empirical stylometric research](https://arxiv.org/abs/2410.16107) (PNAS 2025) - found GPT-4o's second-most-overused word is "tapestry"; present participles alone are a near-sufficient stylometric classifier
- [LLM writing style resources](https://www.refsmmat.com/notebooks/llm-style.html), Alex Reinhart - curated research notebook on this topic

---

*Yes, this post was written with AI assistance. The em dashes are real. I checked.*

## Changelog

| Date | Note |
| :--- | :--- |
| 2026-12-23 | Shortened the pattern list to six examples and removed the roadmap section. |
| 2026-02-26 | Initial post. |
