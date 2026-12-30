---
title: Science is the History of Compression Progress
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: A late-night thought about fitting a big model on a small graphics card.
date: 2026-09-30
authored_by: ai-assisted
tags:
  - AI
  - Philosophy
---

I was up late testing [Strata](https://github.com/Niko1221/Strata) on my PC, and it had Qwen3.8-Flash-Next writing at 60-90 tok/s on a 12 GB RTX 4070. The model is several times bigger than the card.

It works because about 13% of the experts (3,086 of 24,576) handle roughly three-quarters of the routing. So you keep those on the GPU and leave the rest in RAM. If everyone had a rack of H100s, I doubt anyone would've bothered to look.

It reminded me of this line from Jürgen Schmidhuber:

> "Science is the history of compression progress."

Kepler got pages of planet positions down to three laws, and Newton got those down to one law of gravity. An LLM is sort of the same thing: a huge pile of text squeezed into something that can predict the next word. Ilya Sutskever has made a similar argument, that compression and prediction are the same thing.

Quantizing one so it fits on my graphics card is just another round of that.
