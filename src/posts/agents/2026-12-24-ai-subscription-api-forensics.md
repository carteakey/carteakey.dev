---
title: "How Much API Usage Do You Get From a $20 AI Subscription?"
description: "Usage windows are vague, so I put a dollar number on them using my own logs."
date: 2026-12-24
updated: 2026-12-29
tags:
  - AI
  - Agents
authored_by: ai-assisted
giscusTerm: "/blog/agents/ai-subscription-api-forensics/"
image: "/img/blog-sketches/unique/ai-subscription-api-forensics-stamp-trim.png"
imageAlt: "Monochrome ink sketch of a desk balance scale weighing four subscription receipt tickets against a stack of punched token cards and an analog dial meter, with a magnifying glass beside the base."
sources:
  - title: "AI subscription plan subsidies"
    author: "Priors"
    url: "https://mypriors.com/subsidies"
    contribution: "Independent multipliers for the same plans, used to check my numbers, and the Mistral Vibe Pro figure."
  - title: "Anthropic Subscriptions Offer 5x+ More Value Than OpenAI"
    author: "SemiAnalysis"
    url: "https://newsletter.semianalysis.com/p/anthropic-subscriptions-offer-5x"
    contribution: "Limit testing across plans, and the point that a plan's value depends on the model and workload."
  - title: "Holiday 2026 usage promotion"
    author: "Anthropic"
    url: "https://support.claude.com/en/articles/19096155"
    contribution: "Dates and terms of the 2x Claude usage promotion."
---

{% update "2026-12-29", "Correction" %}
The first version of this post said Claude Pro was worth 122x its price. It's about 65x. Tokemon was counting some Claude Code messages more than once, which I [fixed on December 24](https://github.com/carteakey/tokemon/pull/95). I corrected that to 57x, which was too low: Claude Code mostly uses the one-hour cache, and Tokemon was pricing it at the cheaper five-minute rate ([fix](https://github.com/carteakey/tokemon/pull/109)). I've redone every Claude number here. Where I couldn't check the logs, I assumed the one-hour cache. The ChatGPT and Google plan numbers didn't change.
{% endupdate %}

AI companies are very vague about their usage windows. You get a percentage bar for five hours, another one for the week, and no idea what either is worth. So I wanted to put a number on it: if I'd paid API prices for the same usage, what would it have cost?

{% remote_image_cc "https://img.carteakey.dev/carteakey/posts/ai-subscription-api-forensics/tokemon-available-now.webp", "Tokemon Available now panel. Claude Pro has 98% of its five-hour window and 23% of its week left, two Gemini pools have 100% and 85% of the week left, ChatGPT Plus has 84% of five hours and 98% of the week left. Mistral is the only one in dollars: $66.97 of $150 left for Vibe Code and $10.49 of $14.99 for the included API.", "border border-surface-border", "My plans on Dec 29, with account names removed. Mistral is the only one that shows dollars.", 1600, 975 %}

This is sort of a follow-up to [my agent-hopping post](/blog/agents/cost-effective-coding-agents/), where I said you probably don't need a >$100 plan. This time I have logs. All my numbers here come from [Tokemon](https://github.com/carteakey/tokemon), the usage tracker I built and host myself. It collects usage from my agents across my machines, prices every token at API rates and records how far the usage bars moved.

## What a maxed-out plan is worth

These are ceilings. They assume you hit the weekly limit every single week, which I don't. Everything uses the US list price of the plan, and each monthly figure is the weekly cap scaled by 4.33 weeks.

| Plan                    | List price | Multiplier | API value per month |
| :---------------------- | ---------: | ---------: | ------------------: |
| Claude Pro              |        $20 |        65x |             ~$1,310 |
| Google AI Pro           |     $19.99 |        25x |               ~$490 |
| ChatGPT Plus (on Astra) |        $20 |        24x |               ~$475 |
| Google AI Ultra 5x      |     $99.99 |        23x |             ~$2,310 |

{% chart {
  type: "bars",
  labels: ["Claude Pro", "Google AI Pro", "ChatGPT Plus", "Google Ultra 5x"],
  values: [65, 25, 24, 23],
  kicker: "API value per $1 of subscription, at the monthly cap",
  title: "Claude Pro on Opus came out more than twice as high",
  highlight: ["Claude Pro"],
  source: "Tokemon weekly windows (× 4.33), US list prices",
  range: "Nov 16 – Dec 24, 2026"
} %}

The samples are small. ChatGPT Plus is two full weekly windows and Claude is three, and those three were $147, $302 and $345. So Claude is really somewhere between 32x and 75x, and I used the middle one.

[Priors](https://mypriors.com/subsidies) publishes the same kind of multiplier, and it's good to see we land so close: 26x for both Google plans, and 23x for ChatGPT Plus on GPT-6.3 Astra, which is what I was running. I didn't measure Mistral, but Priors has Vibe Pro at 21x for $14.99.

Claude is close now too. Priors has Claude Pro at 118x on Opus 5.5, which *includes* the 2x holiday promotion; without it, theirs would be around 59x. My 65x excludes the promo. Before the first fix mine was double theirs and I couldn't explain why.

## Claude being this high is surprising

I hope they don't take it away. And right now it's even higher, because [Claude usage counts half until January 3](https://support.claude.com/en/articles/19096155). A full five-hour window used to get me around $40. The two I've maxed out since the promotion started were $82 and $88, though I also moved to Opus 5.6 in between. I haven't finished a full week under the promotion yet, but going by my usage so far, I'd put Claude Pro at roughly 95x to 115x while it lasts.

{% chart {
  type: "bars",
  labels: ["GPT-6.3 Astra", "Gemini 4 Neon", "Opus 5.5", "Opus 5.6 (2x promo)"],
  values: [17.6, 29, 39.5, 84.9],
  labelAll: true,
  digits: 0,
  unit: "$",
  kicker: "API value of one full five-hour window, median",
  title: "The promotion doubled what a Claude window gets me",
  highlight: ["Opus 5.6 (2x promo)"],
  caption: "Windows I used at least 95% of. In order: 18, 11, 15 and only 2 windows. Plus, Google AI Pro and Claude Pro.",
  source: "Tokemon rate-limit windows",
  n: 46,
  range: "Nov 14 – Dec 29, 2026"
} %}

SemiAnalysis tested the limits too, and their headline is that [Anthropic's plans offer 5x+ more value than OpenAI's](https://newsletter.semianalysis.com/p/anthropic-subscriptions-offer-5x). Mine say a bit under 3x, but that's Opus against Astra. Against Priors' number for Plus on Sol (9x), it would be about 7x.

Resets used to change this a lot. In July I called [Codex the best value plan](/notes/codex-best-value/), and frequent resets were a big part of why. Now they barely reset. Antigravity had a short period of doing it too, and then stopped.

## I'd rather have a fixed number

All of this is only true for now. The providers can shift usage up or down without telling you, which is very sketchy.

I [posted about this](https://x.com/_carteakey/status/2118485532003168733) in November:

> i would rather take consistent less tokens (300$ worth of API usage) than random and arbitrary tokens like 5x usage, random resets that change your reset days etc.
>
> Also these are the only subscriptions that i know that has a random amount of usage. Imagine arbitrary watch hours on netflix with tiers like 1x watch hours, 5x..
>
> Most of discourse on reddit/twitter is being able to figure out how much usage you got this week (nerfed, quantized)

## API prices are a circular way to measure this

The model provider sets the API price as well. They can quote a supremely high one and make the subscription look like a steal. So here are the API prices, per million tokens:

| Model | Input | Cached input | Output |
| :--- | ---: | ---: | ---: |
| Claude Fable 5.2 | $8 | $0.20 | $40 |
| GPT-6.3 Astra | $8 | $0.40 | $40 |
| Claude Opus 5.5 and 5.6 | $4 | $0.20 | $20 |
| GPT-6.2 Sol | $2 | $0.10 | $10 |
| Gemini 4 Neon | $3 | $0.15 | $15 |
| Gemini 4 Hydrogen | $1.50 | $0.075 | $7.50 |

Astra belongs next to Fable, and Sol next to Opus (even though Opus is much better). Astra and Fable cost the same for input and output, though Fable's cached input is half the price ($0.20 vs $0.40) - and most of my usage is cached. Sol is half the price of Opus, so the same amount of work on Sol shows up as fewer API dollars, and OpenAI's multiplier looks smaller. Priors has ChatGPT Plus at 23x on Astra but only 9x on Sol.

That means my 65x against 24x isn't a like-for-like comparison, because it's Opus against Astra. Fable isn't even included in Claude Pro, it runs on paid usage credits, while Plus does give you Astra.

Caching matters more than any of these. In the 30 days up to December 24 I used 13.2 billion tokens, worth about $3,800 at API prices. Without cache discounts it would have been about $33,000.

{% chart {
  type: "waffle",
  value: 88.4,
  digits: 0,
  label: "of the API bill is gone once cached tokens get their discount",
  kicker: "Cache savings, all providers",
  title: "Without caching, the same tokens would cost about nine times as much",
  source: "Tokemon, API list prices",
  range: "Nov 25 – Dec 24, 2026"
} %}

{% remote_image_cc "https://img.carteakey.dev/carteakey/posts/ai-subscription-api-forensics/tokemon-usage-by-model.webp", "Tokemon usage by model table with tokens, share, cache hit rate, API cost, cost per million tokens and cache savings. Opus 5.5 has 4.5B tokens at a 99.9% cache hit rate, costing $1,592 with $16,851 saved. Gemini 4 Neon leads with 5.8B tokens, $2,211 and $15,525 saved.", "border border-surface-border", "All-time usage by model on Dec 29. The last column is what caching took off. This was before the one-hour cache fix, so the Claude costs are a bit low.", 1600, 797 %}

If your work doesn't reuse context the way coding agents do, you'll get different numbers.

The better measure would be tasks per plan, but that's really hard to measure. A dollar of Opus and a dollar of Neon don't get the same amount of work done.

## Why I still pay for these

I run a lot of [local AI](/notes/best-local-models-for-a-12gb-gpu/), but most of my major work is still done by these cloud providers. My PC is one endpoint running one model at a time. With a few subscriptions I can have several agents going at once, and at these prices it makes sense to keep them.

## Changelog

| Date | Note |
| :--- | :--- |
| 2026-12-29 | Corrected the Claude numbers (122x is now 65x, after a stop at 57x) after fixing double counting and one-hour cache prices in Tokemon. Recalculated the 30-day totals, and added two charts, two screenshots and an estimate for the holiday promotion (95x to 115x). |
