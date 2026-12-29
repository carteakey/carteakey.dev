---
title: "I Thought I Hit 100k Views, Then I Filtered Out Localhost"
description: "GA4 said 100,710 views. After filtering out localhost and checking Cloudflare, the real number is harder to pin down."
date: 2026-12-24
giscusTerm: "/blog/i-thought-i-hit-100k-views/"
image: /img/blog-sketches/unique/i-thought-i-hit-100k-views-stamp-trim.png
imageAlt: "Monochrome ink stamp sketch of a magnifying glass examining a jagged traffic curve beside a tiny localhost terminal icon"
authored_by: ai-assisted
tags:
  - Data
  - Meta
---

I wired Google Analytics into my coding agents this afternoon and asked for total views. It returned **100,710**.

That's a number for a website, not a YouTube video, so my first reaction was pretty good. No recommendation feed pushes this blog. Then I did what I do for a living and broke it down by country (with the agent pulling the numbers). Canada had **23,950 views** across 2,982 sessions. I can't possibly be driving 25,000 views.

I wasn't - at least not by reading the live site. During the period measured here, `base.njk` loaded `gtag.js` with no hostname check at all. Every Eleventy live-reload save, Codespace, Tailscale check, and Netlify deploy preview fired straight into production GA4. (I added a production-only hostname guard on Dec 24 so dev traffic stopped counting after that.)

## Production hostnames only

Filtering to `carteakey.dev` and `www.carteakey.dev` cuts the raw total by about 16%, down to **84,604 views** over 51 months (Oct 2022 through Dec 2026).

| Hostname | Views | Sessions |
| --- | ---: | ---: |
| `carteakey.dev` | 72,751 | 63,997 |
| `www.carteakey.dev` | 11,853 | 8,412 |
| `localhost` | 15,136 | 917 |
| Other dev (LAN, Tailscale, Codespaces, previews) | 970 | 172+ |

{% chart {
  type: "line",
  data: ga4Audit.monthly_prod,
  x: "month",
  y: "views",
  area: true,
  kicker: "GA4 · production domains only (carteakey.dev + www)",
  title: "June 2026 spiked to 16k views, and the floor stayed higher after",
  highlight: ["2026-06", "2026-12"],
  notes: [{ at: "2026-06", text: "Peak month\nlocal LLM post", dx: -120, dy: 42 }],
  source: "GA4 Data API · properties/339893585",
  n: 84604,
  range: "Oct 2022 – Dec 2026"
} %}

The non-production views peak in **December 2022** (2,622 views during the Eleventy migration), with a second wave in late 2025 and early 2026.

{% chart {
  type: "bars",
  data: ga4Audit.monthly_dev,
  x: "month",
  y: "views",
  highlight: "max",
  xTicks: 6,
  kicker: "GA4 · non-production hostnames (localhost, LAN, previews)",
  title: "Sixteen percent of raw views came from dev and preview hosts",
  source: "GA4 Data API · raw minus production hostnames",
  n: 16106,
  range: "Oct 2022 – Dec 2026"
} %}

## Production engagement by country

Even on the production hostnames alone, the traffic is messy. Canada still accounts for **8,636 views** (about 10% of the production total), averaging 256 seconds a session - and some of those are almost certainly me checking the live site.

| Country | Users | Sessions | Engaged % | Avg duration |
| --- | ---: | ---: | ---: | ---: |
| United States | 11,573 | 14,354 | 30.8% | 127s |
| Singapore | 8,287 | 8,495 | 16.3% | 14.6s |
| Russia | 3,481 | 6,325 | 26.5% | 106s |
| China | 5,098 | 5,523 | 12.9% | 31.7s |
| Netherlands | 4,422 | 5,088 | 52.5% | 49.9s |
| Germany | 2,415 | 3,470 | 37.6% | 196s |
| Canada | 1,232 | 2,554 | 51.5% | 256s |

Singapore and China look heavily automated on duration and engagement, while the Netherlands complicates the picture with 52.5% engaged sessions at only 49.9 seconds average duration. By channel on production hosts, Organic Search (50.8% engaged, 195s avg) and Organic Social (38.2%, 180s) look much more like human reading than Direct (22.5%, 68s). AI Assistant referrals are small so far (259 sessions) but read like real visits (37.5% engaged, 157s avg).

## Top posts (combining moved URLs)

Earlier posts shifted directories over time, so splitting by exact URL undercounts them. Combining the old and new paths for the three moved local-LLM guides puts [Gemma 4 26B A4B](/blog/local-inference/running-gemma-4-26b-a4b-locally/) in second place, behind the [local LLM optimization guide](/blog/local-inference/local-llm-optimization/).

{% chart {
  type: "rank",
  data: ga4Audit.top_posts_prod,
  x: "path",
  y: "views",
  total: 84604,
  limit: 8,
  highlight: [0],
  kicker: "GA4 · top posts on production domains (moved URLs combined)",
  title: "One local LLM post accounts for 26.5% of all production views",
  source: "GA4 Data API · properties/339893585",
  n: 84604,
  range: "Oct 2022 – Dec 2026"
} %}

## Checking against Cloudflare

GA4 only sees visitors who run JavaScript and don't block Google. On a site about Linux, homelabs, and local LLMs, plenty of real readers block `gtag.js`. So I pulled Cloudflare's edge logs (`cf sql`) for the 19-day window it retains (Dec 6 – Dec 24, 2026) and compared them to GA4 production views.

Two caveats on the window: Dec 24 is a partial day, and GA4 groups days in Pacific time while Cloudflare's `toStartOfDay` uses UTC.

| Metric (Dec 6 – Dec 24, 2026) | Total | Per day | vs GA4 prod |
| --- | ---: | ---: | ---: |
| GA4 production views | 3,793 | 200 | 1.0x |
| Cloudflare HTTP 200 trailing-slash paths (unverified UAs) | 79,384 | 4,178 | 20.9x |
| Cloudflare HTTP 200 trailing-slash paths (all UAs) | 104,508 | 5,500 | 27.6x |
| Cloudflare total edge requests (incl. assets) | 674,440 | 35,497 | 177.8x |

Only part of that 27.6x gap is proven: verified bots account for about **24%** of those trailing-slash `200` hits (link previews, search crawlers, AI fetchers). The rest carry ordinary browser User-Agents in roughly even desktop splits (Linux Chrome 16,336, Windows Chrome 15,999, macOS Chrome 15,063) - some mix of unverified scrapers, automated browsers, and real readers blocking GA4. I can't separate those cleanly from the edge logs alone.

{% chart {
  type: "multiples",
  labels: ga4Audit.reconciliation_indexed.labels,
  series: ga4Audit.reconciliation_indexed.series,
  digits: 2,
  unit: "x",
  kicker: "Dec 6 – Dec 24 · indexed to Dec 6 = 1.00x (Dec 24 partial; GA4 PT vs CF UTC)",
  title: "Both spike on Dec 14–15, then diverge on Dec 20",
  source: "GA4 Data API + Cloudflare events.httpRequests",
  range: "Dec 6 – Dec 24, 2026"
} %}

Both GA4 and Cloudflare jumped sharply on Dec 14 and Dec 15, right when the [SSD wear post](/blog/auditing-my-fleet-for-ssd-wear/) went live. They don't always move together, though: on Dec 20, Cloudflare trailing-slash hits jumped from 4,871 to 7,648 while GA4 production views dipped from 190 to 178.

Across all edge requests in that window, Cloudflare tagged **66,571** as verified bots (the 9 largest categories are below; 6 smaller categories add another 315). AI Search (5,947) and AI Assistant (5,462) combined are already more than half as loud as traditional search crawlers (21,200).

{% chart {
  type: "rank",
  data: ga4Audit.cf_verified_bots,
  x: "category",
  y: "requests",
  total: 66571,
  limit: 9,
  highlight: [0, 1],
  kicker: "Cloudflare · top 9 verified bot categories (Dec 6 – Dec 24)",
  title: "Link previews and search crawlers lead verified edge traffic",
  source: "Cloudflare events.httpRequests · verifiedBotCategory != '' (66,571 total)",
  n: 66571,
  range: "Dec 6 – Dec 24, 2026"
} %}

## Where that leaves the count

So the true human total could be lower than 84,604 (because bots and my own production visits are still inside it) or higher (because adblockers hide real readers from GA4). I don't have a clean single number - just a better sense of what I'm looking at.
