---
title: "From a Heavy Git History to Walls"
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: "How images bloating this site's repo turned into my own image store, and then a wallpaper archive that every machine I own now follows."
date: 2026-12-03
authored_by: ai-assisted
tags:
  - Webdev
  - Meta
---

How a side quest turned into two services, roughly in order:

- **The git history got heavy.** Every meme, vibe, and screenshot on this site lived in the repo. Clones got slow and the history kept growing.
- **So, my own image store.** Images moved to Cloudflare R2 behind a small Worker at `img.carteakey.dev`. The site keeps URLs, not bytes.
- **Then it became a full Imgur alternative for just me.** Drag, drop, or paste to upload. A vision model writes the slug, alt text, and tags, and reads any text in the image so I can search screenshots by what they say. It records dimensions and EXIF, and catches duplicates by hash.
- **And it didn't end there.** My phone's share sheet drops captures into a private inbox. Anything with GPS data stays private until I say otherwise. Private images get expiring share links. Coding agents get an MCP endpoint, so they can find "that Postgres error screenshot" on their own.
- **Then I realized I had wallpapers to curate.** Folders of halftone, dither, and anime plates were scattered across four machines, and then came the posters and album covers.
- **Walls was born.** [walls.carteakey.dev](https://walls.carteakey.dev) is a separate bucket and Worker, set in this site's paper, type, and cobalt. Collections, palette strips, a contact sheet, and a share card for every plate.
- **Every machine follows it now.** [`/today/desktop`](https://walls.carteakey.dev/today/desktop) and [`/today/phone`](https://walls.carteakey.dev/today/phone) return the wallpaper of the day. Every desktop shows the same plate, and the phone gets one from the same collection, so they match. A small `walls` script sets it on my Mac each morning; the Linux boxes and an iPhone Shortcut are next.

The site is lighter, the wallpapers finally have a home, and my desktop changes every morning.
