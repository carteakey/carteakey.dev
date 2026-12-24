---
title: "I Thought I Hit 100k Views, Then I Filtered Out Localhost"
description: "GA4 said 100,710 views. Stripping localhost, bots, and checking Cloudflare tells a much more interesting story."
date: 2026-12-24
giscusTerm: "/blog/i-thought-i-hit-100k-views/"
image: /img/blog-sketches/unique/i-thought-i-hit-100k-views-stamp-trim.png
imageAlt: "Monochrome ink stamp sketch of a magnifying glass examining a jagged traffic curve beside a tiny localhost terminal icon"
authored_by: ai-assisted
hidden: true
tags:
  - Data
  - Meta
---

I wired Google Analytics into my coding agents this afternoon and asked a simple question: how many total views does this site have?

It came back with **100,710**.

For a second, that felt pretty good. This is a personal static blog with no recommendation feed pushing it. Then I did what I do for a living and broke it down by country. Canada - where I live - had **23,950 views** across just 2,982 sessions. That's 8 views and 384 seconds a session. I can't possibly be reading my own blog that much.

Turns out I can. My `base.njk` template loads `gtag.js` with no hostname check at all. Every Eleventy live-reload save, Codespace, Tailscale check, and Netlify deploy preview has been firing into production GA4 since 2022.

## What's actually on the production domain

Once I filtered to `carteakey.dev` and `www.carteakey.dev`, the headline dropped by about 16%.

| Hostname | Views | Sessions |
| --- | ---: | ---: |
| `carteakey.dev` | 72,751 | 63,997 |
| `www.carteakey.dev` | 11,853 | 8,412 |
| `localhost` | 15,136 | 917 |
| Other dev (LAN, Tailscale, Codespaces, previews) | 970 | 172+ |

That leaves **84,604 production-domain views** over 51 months (`2022-10` through `2026-12`). Still a number I'm happy with, and most of it showed up in 2026.

{% chart {
  type: "line",
  data: ga4Audit.monthly_prod,
  x: "month",
  y: "views",
  area: true,
  kicker: "GA4 · production domains only (carteakey.dev + www)",
  title: "June 2026 spiked to 16k views, and the floor never went back down",
  highlight: ["2026-06", "2026-12"],
  notes: [{ at: "2026-06", text: "Peak month\nlocal LLM post", dx: -120, dy: 42 }],
  source: "GA4 Data API · properties/339893585",
  n: 84604,
  range: "Oct 2022 – Dec 2026"
} %}

And just for fun, here's the exact same timeline for my own `localhost` and preview pollution. You can literally see when I started rebuilding the site in late 2025 and 2026.

{% chart {
  type: "bars",
  data: ga4Audit.monthly_dev,
  x: "month",
  y: "views",
  highlight: "max",
  xTicks: 6,
  kicker: "GA4 · non-production hostnames (localhost, LAN, previews)",
  title: "Sixteen percent of the raw total was just me reloading the site",
  source: "GA4 Data API · raw minus production hostnames",
  n: 16106,
  range: "Oct 2022 – Dec 2026"
} %}

## The engagement smell test

Even after dropping `localhost`, GA4 still isn't pure human traffic. Country-level engagement makes the crawler share pretty obvious:

| Country | Users | Sessions | Engaged % | Avg duration |
| --- | ---: | ---: | ---: | ---: |
| Singapore | 8,287 | 8,495 | 16.3% | 14.6s |
| China | 5,099 | 5,525 | 12.9% | 31.7s |
| United States | 12,270 | 15,093 | 29.6% | 121s |
| Germany | 2,414 | 3,468 | 37.6% | 196s |
| United Kingdom | 1,362 | 1,920 | 43.7% | 167s |

Same pattern by channel. Direct is noisy because it mixes bookmarks and dark social with bots, while search, social, and AI assistants look like actual people sitting down to read.

| Channel | Sessions | Engaged % | Avg duration |
| --- | ---: | ---: | ---: |
| Direct | 43,522 | 22.6% | 77s |
| Organic Search | 16,182 | 50.8% | 194s |
| Organic Social (Reddit, X, HN) | 7,468 | 38.2% | 180s |
| Referral | 4,418 | 56.2% | 148s |
| AI Assistant (`chatgpt.com`, `claude.ai`) | 259 | 37.5% | 157s |

One detail I liked: the top referrer spam sitting right inside GA4's top 10 sources (`trafficpeak.io` at 629 sessions and `trafficheap.cc` at 500) is almost a 1:1 user-to-session ratio. At least it's easy to spot.

## What actually brought people here

One post carried a quarter of all production views by itself. The rest is a long tail of practical, slightly niche guides that keep getting found months later.

{% chart {
  type: "rank",
  data: ga4Audit.top_posts_prod,
  x: "path",
  y: "views",
  total: 84604,
  limit: 8,
  highlight: [0],
  kicker: "GA4 · top posts on production domains",
  title: "One local LLM post accounts for 26.5% of all production views",
  source: "GA4 Data API · properties/339893585",
  n: 84604,
  range: "Oct 2022 – Dec 2026"
} %}

## Reconciling against Cloudflare

GA4 only sees visitors who run JavaScript and don't block Google. That's a big blind spot on a blog whose readers run Linux, self-host homelabs, and care about local LLMs. So I pulled Cloudflare's edge logs (`cf sql`) for the 19-day window it retains (`Dec 6 – Dec 24, 2026`) and lined them up against GA4 production views.

| Metric (Dec 6 – Dec 24, 2026) | Total | Per day | vs GA4 prod |
| --- | ---: | ---: | ---: |
| GA4 production views | 3,793 | 200 | 1.0x |
| Cloudflare HTTP 200 `/` (unverified UAs) | 79,384 | 4,178 | 20.9x |
| Cloudflare HTTP 200 `/` (all UAs) | 104,508 | 5,500 | 27.6x |
| Cloudflare total edge requests (incl. assets) | 674,440 | 35,497 | 177.8x |

Wait, **27.6x**? Most of that isn't hidden humans. It's a pile of preview fetchers, crawlers, AI search agents, and scrapers pretending to be desktop Chrome (`X11; Linux x86_64` alone fired 16,336 trailing-slash `200`s in 19 days, and `iPhone OS 13_2_3` from 2019 fired 1,143).

{% chart {
  type: "multiples",
  labels: ga4Audit.reconciliation_indexed.labels,
  series: ga4Audit.reconciliation_indexed.series,
  digits: 2,
  unit: "x",
  kicker: "Dec 6 – Dec 24 · indexed to Dec 6 = 1.00x",
  title: "When a real post lands, GA4 and Cloudflare spike together",
  source: "GA4 Data API + Cloudflare events.httpRequests",
  range: "Dec 6 – Dec 24, 2026"
} %}

Even with a 27.6x scale difference, all three series jump in lockstep on Dec 14 and Dec 15 (when the SSD wear post hit). That tells me the *shape* of GA4 is trustworthy even if the raw level is biased low by adblockers.

Here's what Cloudflare itself classified as verified bots across that same 19-day window:

{% chart {
  type: "rank",
  data: ga4Audit.cf_verified_bots,
  x: "category",
  y: "requests",
  total: 66256,
  limit: 9,
  highlight: [0, 1],
  kicker: "Cloudflare · verified bot requests (Dec 6 – Dec 24)",
  title: "Link previews and search crawlers dominate verified edge traffic",
  source: "Cloudflare events.httpRequests · verifiedBotCategory != ''",
  n: 66256,
  range: "Dec 6 – Dec 24, 2026"
} %}

`AI Search` (5,947) and `AI Assistant` (5,462) together are already more than half as loud as traditional search crawlers (21,200) on this site.

## Where that leaves the real number

GA4 says 84,604 views after dropping `localhost`. Some of those are bots; on the flip side, a big chunk of real technical readers block `gtag.js` completely. I'd rather have the honest lower bound than the fake 100k badge, and I still need to add a hostname guard in `base.njk` so `localhost` stops padding the counter.
