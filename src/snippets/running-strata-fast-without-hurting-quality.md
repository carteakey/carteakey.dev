---
title: Running Strata Fast Without Losing Quality
description: The Strata defaults that cost output quality, the env lines that turn them off, and the sampling I use.
date: 2026-11-10T00:00:00.000Z
authored_by: ai-assisted
updated: 2026-11-10T00:00:00.000Z
slug: running-strata-fast-without-hurting-quality
tags:
  - AI
  - Linux
---

Strata turns a few speed switches on by default, and three of them change the answer rather than just the timing. This is the env block and the sampling I use when I care about the output.

```json
"env": {
  "STRATA_ROUTE_TAIL_SKIP": "0",
  "STRATA_PREFILL_CPU_SHARE": "0",
  "STRATA_ROUTE_PRIOR": "0"
},
"sampling": {
  "temperature": 1.0,
  "top_p": 0.95,
  "top_k": 20,
  "min_p": 0.05,
  "presence_penalty": 0.0,
  "repetition_penalty": 1.0
}
```

- `STRATA_ROUTE_TAIL_SKIP=0` turns off the rank 7+ expert skip that's on by default on CUDA since 0.1.42. It costs 10-20% decode on a 12-16 GB card, and skipping those misses drifts the output by KL 0.003-0.006.
- `STRATA_PREFILL_CPU_SHARE=0` keeps prefill on the GPU. Since 0.1.41 the engine hands part of a short prompt to the idle CPU pool by default, and CPU AVX2 rounds differently from the tensor cores: mean KL ~0.004, about 0.011 nats at the first token. It's worth 939 to 1,116 t/s at 2k.
- `STRATA_ROUTE_PRIOR=0` matters if you're on 0.2.7, the one build that turned 1.5 on by itself on a discrete NVIDIA card of 13 GiB or less. It biases routing toward cached experts, with KL 0.0126 and agent-task completion at 4.5 of 10 against 5.6. That's 102 t/s against 71 for the same pair, and later 0.2.x builds default it off again.

On the sampling side, `temperature: 1.0` with `top_p: 0.95`, `top_k: 20` and `min_p: 0.05` is Qwen's card, and I don't go greedy. `temperature: 0` is faster and it's the quickest way to make a quantized reasoning model repeat itself. Penalties stay neutral because the server already closes a repeating block inside `<think>` after 48 tokens.

Two switches that look like they belong here but don't: `STRATA_HC_Q8` measures KL 0.0003-0.0010, under the engine's own 0.0012 noise floor, so it isn't a quality loss (it's also off by default on CUDA), and `STRATA_KVA` is opt-in and does nothing unless you set it to 1.

One gotcha: `STRATA_PREFILL_CPU_SHARE_MAX=0` does not disable the CPU share, it clamps the window to 1,024 tokens. Use `STRATA_PREFILL_CPU_SHARE=0`.
