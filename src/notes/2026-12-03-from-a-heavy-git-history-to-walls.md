---
title: "From a Heavy Git History to Walls"
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: "How images bloating this site's repo turned into my own image store, and then a home for my wallpapers."
date: 2026-12-03
authored_by: ai-assisted
tags:
  - Webdev
  - Meta
---

The images on this site were making the repo slow to clone, so I moved them out. That somehow turned into two services.

**`img.carteakey.dev` is my own little Imgur.** Every meme, vibe and screenshot used to live in git. Now they sit in Cloudflare R2 and the site just links to them. I can drag, drop or paste an image, or send one from my phone's share sheet. A vision model names it, tags it and reads any text in it, so I can find a screenshot by what it says. Coding agents can search it too ("that Postgres error screenshot"). Anything with GPS data stays private until I say otherwise.

**[walls.carteakey.dev](https://walls.carteakey.dev) is where my wallpapers live.** I had folders of halftone, dither and anime ones scattered across four machines, and then came the posters and album covers.

It also picks a [wallpaper of the day](https://walls.carteakey.dev/today/desktop), with [one for my phone](https://walls.carteakey.dev/today/phone) from the same collection so they match. A small script sets it on my Mac each morning. The Linux boxes and the iPhone are next.
