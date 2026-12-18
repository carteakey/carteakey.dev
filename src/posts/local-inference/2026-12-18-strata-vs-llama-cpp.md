---
title: "Strata vs llama.cpp: Does It Actually Lose Quality?"
description: "Where the Strata quality rumors came from, which env vars change routing, and what testing against llama.cpp shows."
image: /img/blog-sketches/unique/strata-vs-llama-cpp-stamp-trim.png
imageAlt: "Transparent monochrome sketch of a dual-fan GPU beside a magnifying glass over token blocks, a stopwatch, and a checked notebook"
date: 2026-12-18
giscusTerm: "/blog/local-inference/strata-vs-llama-cpp/"
authored_by: ai-assisted
hidden: false
tags:
  - AI
  - Self-Host
sources:
  - title: "The Rise of Overfit Inference Engines"
    author: "Kartikey Chauhan"
    url: "/blog/local-inference/the-rise-of-overfit-inference-engines/"
    contribution: "Earlier Strata speed measurements and the caveat that no quality A/B had been run yet."
  - title: "Strata on an RTX 4070"
    author: "Kartikey Chauhan"
    url: "/blog/local-inference/strata-on-an-rtx-4070/"
    contribution: "Expert-cache layout, tuning history, and Qwen3.8-Flash-Next benchmarks."
  - title: "Running Qwen4-35B-A3B on an RTX 4070"
    author: "Kartikey Chauhan"
    url: "/blog/local-inference/running-qwen4-35b-a3b-on-an-rtx-4070/"
    contribution: "Qwen4-35B-A3B Strata 0.1.74 through 0.1.81 speed and quality gate results."
  - title: "Strata v0.2.7 release note"
    author: "Niko1221"
    url: "https://github.com/Niko1221/Strata/releases/tag/v0.2.7"
    contribution: "Route Prior default scope, agent-task averages, and the stronger-setting defect report."
  - title: "Strata issue #4402 and v0.2.8 release"
    author: "arianwen27 / Niko1221"
    url: "https://github.com/Niko1221/Strata/issues/4402"
    contribution: "Long-context repetition loop report on 0.2.7 that led upstream to revert STRATA_ROUTE_PRIOR back to opt-in in v0.2.8."
  - title: "Mistral 5 Nano and Flash (Hacker News thread)"
    author: "dotancohen, msandford, and commenters"
    url: "https://news.ycombinator.com/item?id=50940937"
    contribution: "The Strata vs llama.cpp expert-substitution and MoE-cache discussion that prompted this write-up."
  - title: "I tested Strata's routing optimizations with Qwen 3.8FN IQ3_S"
    author: "r/LocalLLaMA"
    url: "https://www.reddit.com/r/LocalLLaMA/comments/1xhtbh5/i_tested_stratas_routing_optimizations_with_qwen/"
    contribution: "Independent community eval of STRATA_ROUTE_PRIOR and STRATA_ROUTE_TAIL_SKIP across coding, math, and instruction following."
  - title: "Does Strata make Qwen4 dumber than llama.cpp?"
    author: "r/LocalLLaMA"
    url: "https://www.reddit.com/r/LocalLLaMA/comments/1ymcmhz/does_strata_make_qwen4_dumber_than_llamacpp_845/"
    contribution: "Independent same-GGUF head-to-head comparison showing engine parity and separating engine behavior from low-bit Compact packs."
---

Every time [Strata](https://github.com/Niko1221/Strata) comes up in a local LLM thread - like [this Hacker News discussion](https://news.ycombinator.com/item?id=50940937) on Mistral 5 - the same two objections land almost immediately: that Strata fakes its speed by [substituting whichever MoE experts happen to sit in VRAM](https://news.ycombinator.com/item?id=50942492), and that nobody's checked whether its outputs match llama.cpp.

I get why people are skeptical. An AI-assisted engine claiming 2 to 3x the speed of llama.cpp on the same GPU sounds too good to be true, and Strata's docs can feel like an overwhelming dump of environment variables. To be fair to the critics, Strata *did* briefly ship two defaults that traded routing fidelity for speed.

Still, the idea that Strata's speedup is a routing hack, or that you can't verify its accuracy against llama.cpp, is outdated. Every lossy shortcut sits behind an environment variable, upstream reverted both controversial defaults back to opt-in, and I've spent the past two months turning "no parameter degrades quality" into a hard engineering guardrail across my [l3ms](https://l3ms.carteakey.dev/) stack ([repo](https://github.com/carteakey/l3ms)). With every routing shortcut turned off, Strata still runs **2 to 3x faster** than llama.cpp on my RTX 4070, with no measurable drop in next-token accuracy.

## Where the "cheating" rumor came from

The skepticism didn't come out of thin air. Two upstream defaults burned trust with llama.cpp purists, and people still talk about them as if they're hardcoded into the engine.

The first was `STRATA_ROUTE_TAIL_SKIP`. In [upstream 0.1.42](https://github.com/Niko1221/Strata/commit/b4e3407bd), Strata defaulted it to `7` on CUDA: if an uncached expert ranked seventh or lower for every token in a verify window, the engine skipped computing it instead of fetching it from system RAM. That saved PCIe and CPU work by dropping part of the router's output. I didn't want a default changing model math behind my back, so I [patched `generate.cpp` in my fork](https://github.com/carteakey/strata-lean/commit/3733343d25543e8560e270bf858cd81cd793d413) on November 3 to default it off. Upstream followed in [0.2.17](https://github.com/Niko1221/Strata/commit/f8502827d), making tail skip opt-in everywhere.

The second is the "prefer cached experts over the best experts" switch people bring up on Hacker News. In [v0.2.7](https://github.com/Niko1221/Strata/releases/tag/v0.2.7), upstream turned `STRATA_ROUTE_PRIOR=1.5` on by default for discrete NVIDIA cards with 13 GiB or less VRAM. It adds a logit bonus during top-k selection to experts already sitting in VRAM. When I tested it on Qwen3.8-Flash-Next on my 4070, decode jumped from 71 to **102 tok/s** as cache hits climbed past 90%. Upstream was open about the trade-off in the release notes: agent task completion averaged 4.5 out of 10 against 5.6 with it off (inside a 4 to 6 run-to-run spread), and pushing the bias to `2.0` caused copy and code errors. One release later, in [v0.2.8](https://github.com/Niko1221/Strata/releases/tag/v0.2.8), upstream walked that default back too after [issue #4402](https://github.com/Niko1221/Strata/issues/4402) documented repetition loops in long agent sessions.

Independent community threads hit the same split. Users testing [Strata's routing optimizations on r/LocalLLaMA](https://www.reddit.com/r/LocalLLaMA/comments/1xhtbh5/i_tested_stratas_routing_optimizations_with_qwen/) and reporting [degraded quality](https://www.reddit.com/r/LocalLLM/comments/1xj3fg4/degraded_quality_on_strata/) saw those exact trade-offs when routing shortcuts were on. Meanwhile, a [head-to-head Qwen4 test on r/LocalLLaMA](https://www.reddit.com/r/LocalLLaMA/comments/1ymcmhz/does_strata_make_qwen4_dumber_than_llamacpp_845/) found Strata and llama.cpp statistically tied on the same GGUF - noting that many "Strata feels dumber" complaints actually came from using Strata's ultra-low-bit Compact preset packs rather than standard community quants.

Both routing switches are off by default now, and they're controlled by plain environment variables. If you're on a 12 GB card doing casual chat and you want that extra boost from `STRATA_ROUTE_PRIOR=1.5`, you can turn it on yourself. If you're running coding agents and want strict routing, leave them off. Strata puts the trade-off in the open so you can make that call yourself.

## Why strict routing is still 2 to 3x faster

One fair question from that Hacker News thread: llama.cpp added its own GPU MoE LRU cache (`--moe-cache-mib`) a couple of months ago, so once you turn all of Strata's routing shortcuts off, where's the speedup coming from?

On {% device "yeti" %} (RTX 4070 12 GB, i5-12600K, 64 GB DDR5), the gap is still wide with strict routing. On Qwen3.8-Flash-Next, my [October 7 same-quant ledger](https://github.com/carteakey/l3ms/blob/main/logs/results/qwen38-refresh-ab.jsonl) had Strata at 56 tok/s against 24 tok/s for llama.cpp with its GPU cache, and my current strict-routing UD-IQ2_XS build runs around **76 tok/s** decode and nearly 1,800 tok/s prefill.

On Qwen4-35B-A3B, where none of those routing shortcuts are enabled, Strata still beats llama.cpp's 7 GiB GPU cache on the same Q4 quant while holding four times the context window, and climbs past **3x** once paired with GSQ-RCO-IQ3_XXS and DFlash 2 (all measured on sampled decode, not greedy, which inflates speculative draft acceptance):

{% chart {
  type: "rank",
  data: [
    { setup: "Strata 0.1.81 · GSQ-RCO-IQ3_XXS + DFlash 2 + 0-ULP", sub: "Strict routing · 256k k8v4 · 6,793 GPU experts", tps: 229.8 },
    { setup: "Strata 0.1.74 · UD-Q4_K_XL + MTP", sub: "Strict routing · 256k k8v4 · same quant as llama.cpp", tps: 117.8 },
    { setup: "llama.cpp · UD-Q4_K_XL + 7 GiB GPU MoE cache + MTP", sub: "64k q8_0 KV · --moe-cache-mib 7168", tps: 72.3 },
    { setup: "llama.cpp · UD-Q4_K_XL CPU MoE", sub: "Uncached experts streaming from DDR5", tps: 49.7 }
  ],
  x: "setup",
  y: "tps",
  sub: "sub",
  highlight: [0, 1],
  unit: "tok/s",
  digits: 1,
  kicker: "Sampled decode · Qwen4-35B-A3B (Q8_0 PLE on NVMe) · RTX 4070 12 GB",
  title: "With strict routing, Strata still runs 1.6x to 3.2x faster than GPU-cached llama.cpp",
  source: "Yeti serving benchmarks (Dec 2026); top row uses IQ3_XXS + DFlash 2, lower three use UD-Q4_K_XL",
  n: 4,
  range: "49.7 to 229.8 tok/s"
} %}

None of that requires faking the router. It's mostly memory layout and scheduling work that a general-purpose runtime struggles to pull off across dozens of model families.

First, `--kv-grow` stops locking away gigabytes of VRAM upfront for a 256k context window you haven't filled yet. Strata maps KV pages on demand through CUDA virtual memory and lends the unused VRAM straight to the expert cache. On a 12 GB card, an extra gigabyte of VRAM buys hundreds more resident experts.

Second, the cache itself is smarter about what stays on the GPU. When a missed expert streams over PCIe, `STRATA_ADAPT_FETCH` keeps it in an idle GPU slot instead of throwing it away after the step, and calibrated STRP profiles preload hot experts at boot rather than waiting for the cache to warm up. On Qwen4, that puts roughly two thirds of all experts on the card with a 97 to 99% decode hit rate.

And because Strata only targets a few architectures (starting from standard GGUFs like Unsloth's UD-Q4_K_XL or ISTA-DASLab's GSQ-RCO-IQ3_XXS, then repacking them once), it strips allocator fat, overlaps CPU misses with PCIe transfers and GPU compute, streams the giant n-gram PLE table directly from NVMe without thrashing host RAM, and pairs tightly with native MTP or DFlash 2 so every cache miss pays for several tokens.

## How I enforce a "no quality loss" rule

In my [first Strata post](/blog/local-inference/the-rise-of-overfit-inference-engines/), I led with tok/s and admitted I hadn't run a matched quality A/B yet. Readers were right to push back. Once I started using coding agents to tune my own stack, speed alone became dangerous - an optimizer pointed at tok/s will happily turn on every lossy shortcut it finds.

My first attempt at a guardrail was a seven-prompt greedy identity check (`temperature 0`). It failed immediately on hybrid MoE: even the *same* baseline config diverged against itself on 3 or 4 of 7 prompts between runs. Because only part of the model sits in VRAM, which experts run on GPU tensor cores versus CPU AVX2 threads shifts slightly across passes, changing floating-point accumulation order enough to flip near-ties. Text equality couldn't tell real degradation from hardware noise.

So I rebuilt the workflow around a hard rule in [l3ms](https://l3ms.carteakey.dev/): **no engine refresh, quant swap, KV change, or `STRATA_*` flag reaches serving on speed alone.** I wired that rule into `AGENTS.md`, every tuning and refresh skill, and straight into my Rust workbench's [`src/quality_results.rs`](https://github.com/carteakey/l3ms/blob/main/src/quality_results.rs). Every passing run writes a fingerprinted `kld.jsonl` row hashing the profile config, engine binary, weights, drafter, KV cache, and env vars. Touch a single flag or swap a binary without re-running the gate, and the TUI immediately marks that profile **Stale**; cross llama.cpp's `q8_0`-KV KLD yardstick (0.013) or drop past the top-1 floor, and it flags **Regressed**.

That rule costs real speed when it fires, and I've turned down faster setups because of it:

- `STRATA_ROUTE_PRIOR=1.5` gave **+44% decode** (102 tok/s on Qwen3.8), rejected after reading `route_prior.cu` and upstream's agent-task drop.
- `STRATA_ROUTE_TAIL_SKIP=6` and `=7` gave **+32% decode** on Qwen3.8, rejected when top-1 agreement against llama.cpp FP16 fell nearly two full points (from 93.6% down to 91.6% and 91.9%, well past noise).
- `STRATA_ROUTE_RESIDENT=4` added ~10 tok/s, rejected after failing all 7 greedy probes (against the baseline's 3 to 4/7 noise floor) and making a strict JSON prompt run past its stop token.
- Inkling 2 Mini's `--turbo-max` flag added ~8% on upstream `strata-inkling`, rejected because its KL (0.013 to 0.026) crossed my `q8_0`-KV yardstick.
- Even `qwen4_fast` at **260.6 tok/s sampled** - faster than my served Strata 218 to 230 tok/s - stayed unpromoted because it was coupled to a lossier IQ4_NL PLE table (0.0175 KLD, above my 0.013 ceiling) and capped at 64k context.

I apply the exact same gate to every new model that drops, including Mistral 5 Nano (NemoChonk 95B) today - speed numbers don't ship until the 4,088-position check against llama.cpp FP16 clears.

## What the teacher-forced receipts show

The [quality gate](https://github.com/carteakey/l3ms/blob/main/logs/results/qwen4-kld-20261209/README.md) itself isn't complicated. "Teacher-forced" just means instead of letting each engine generate free-form (where a single differing token sends the rest of the reply down a different path), you feed both engines the exact same ground-truth text token by token and record what each one predicts next at every step. I run both on the same GGUF across eight chunks of Rust source code and technical docs from [l3ms](https://github.com/carteakey/l3ms) (4,088 scored positions): llama.cpp with an FP16 KV cache as the reference, a rerun of llama.cpp for its own noise floor, and Strata forced along the identical token stream (`--spec-follow --window-hashes`).

I track two numbers, and mixing them up causes most of the panic around these tests. **Top-1 agreement** asks whether Strata picked the same #1 token as llama.cpp FP16. **Actual next-token accuracy** asks whether it predicted the real next token in the Rust file.

When people see **95% top-1 agreement**, they read it as a 5% drop in intelligence. It isn't. llama.cpp's *own* q8_0 KV cache (`-ctk q8_0 -ctv q8_0`) only agrees with llama.cpp FP16 **95.3%** of the time (mean KLD 0.0132), and nobody calls q8_0 KV broken. When Strata and llama.cpp FP16 disagree, the reference model was usually sitting on a coin flip anyway, with a median probability gap of just 0.029 between its top two picks - tiny enough to sit under the sampler's own randomness at real `temperature 1.0` decoding.

Looking at the decoded Rust tokens makes this obvious. At one position the real token is `fn`; llama.cpp guesses `pub`, and Strata picks `fn`. A few hundred tokens later the real token is ` let`; llama.cpp gets it right, and Strata guesses ` if`. They trade near-ties in both directions.

Here's how my live Qwen4 GSQ-RCO-IQ3_XXS stack ([0.1.81 gate](https://github.com/carteakey/l3ms/blob/main/logs/results/qwen4-strata0181-20261215/README.md) and [STRP gate](https://github.com/carteakey/l3ms/blob/main/logs/results/qwen4-strp-20261216/README.md)) scores against llama.cpp FP16 on the same GGUF:

| Engine setup (same GSQ-RCO-IQ3_XXS GGUF) | Top-1 vs llama.cpp f16 | Outside ref top-5 | Actual next-token acc |
| --- | ---: | ---: | ---: |
| llama.cpp f16 KV (reference) | 100.00% | - | 68.05% |
| Strata 0.1.81 stock | 95.03% | 1 / 4,088 | 67.61% |
| Strata 0.1.81 + 0-ULP bundle | 95.28% | 1 / 4,088 | 67.91% |
| Strata 0.1.81 + 0-ULP + calibrated STRP | 95.33% | 4 / 4,088 | 67.76% |

With a standard error around 0.73 percentage points, every Strata arm sits right on top of llama.cpp FP16 (and right on top of Q4's 67.96% accuracy). Over 99.9% of Strata's picks land inside llama.cpp's top five.

Plotting top-1 disagreement against llama.cpp FP16 across the 4,088-position Rust corpus makes the boundary between strict Strata and a lossy routing flag obvious:

{% chart {
  type: "bars",
  data: [
    { arm: "llama.cpp q8_0", diff: 4.7 },
    { arm: "Qwen4 Strata", diff: 4.7 },
    { arm: "Qwen4 Q4", diff: 5.7 },
    { arm: "Qwen3.8 strict", diff: 6.4 },
    { arm: "Qwen3.8 tail-skip", diff: 8.4 }
  ],
  x: "arm",
  y: "diff",
  highlight: ["Qwen4 Strata", "Qwen3.8 tail-skip"],
  ref: { value: 4.7, label: "llama.cpp q8_0 KV (4.7%)" },
  yMax: 10,
  unit: "%",
  digits: 1,
  kicker: "Top-1 disagreement vs same-GGUF llama.cpp FP16 · lower is closer",
  title: "Strict Strata matches llama.cpp q8_0 KV; turning tail-skip on jumps past it",
  source: "4,088-position Rust corpus on Yeti (Dec 2026); Qwen4 Strata = 0.1.81 + 0-ULP + STRP, tail-skip = STRATA_ROUTE_TAIL_SKIP=6",
  n: 4088
} %}

Checking individual switches on Q4 told the same story: turning off `STRATA_ADAPT_FETCH`, `STRATA_GR_NORM_FAST`, CPU prefill sharing, or even dropping back to `--kv fp16 --deterministic` didn't move next-token accuracy (67.8% vs 68.0% for llama.cpp). Before making IQ3_XXS my daily driver, I also ran it through end-to-end tasks: Home Assistant tool calls, 32k and 128k needle recall (6/6), and nine voice-checked prose drafts (7/9 passed, and prose is usually where heavy quants break first).

Where an engine exposes full logits, I measure KL divergence directly. On [Inkling 2 Mini](https://github.com/carteakey/l3ms/blob/main/logs/results/inkling-quality-20261210/README.md), my re-sliced build landed at 97.5% top-1 agreement and **0.0048 KLD**, less than half llama.cpp's q8_0 KV yardstick. And one caveat on that Qwen3.8 tail-skip bar above: even though raw next-token accuracy didn't dip on that small corpus when I recomputed the counters later, dropping experts shifts the output distribution by nearly two full points of top-1 agreement, so it stays off.

## Env vars: what stays off and what stays on

The cleanest way to read Strata's config is to split switches that alter **routing or math** from switches that only change **memory layout and caching**. My [tuning matrix](https://github.com/carteakey/l3ms/blob/main/docs/strata-tuning-matrix.md) tracks every flag I've tested on my 4070; the summary below is what I actually run.

### Switches I keep off

| Env var | What it does | Why I leave it off |
| --- | --- | --- |
| `STRATA_ROUTE_PRIOR` | Adds a logit bonus to cached experts during top-k routing (off by default since 0.2.8). | Huge boost (+44% on my 4070), but weaker long agent runs and repetition risk. Fine to opt into for casual chat, not for coding agents. |
| `STRATA_ROUTE_TAIL_SKIP` | Drops uncached experts ranked 7th or lower (off by default since 0.2.17). | +32% decode on Qwen3.8, but drops top-1 agreement by ~2 points against llama.cpp f16. |
| `STRATA_ROUTE_RESIDENT` | Swaps a missed tail expert for one already in VRAM (always opt-in). | Failed all 7 of my greedy identity probes; a strict JSON test ran past its stop token. |
| `STRATA_QSA_SPLIT_ATTN`, `STRATA_HC_REQ8` | Split attention and INT8 hyper-connections (opt-in). | Measurable KL drift (0.0016 to 0.0018 vs 0.0012 floor) for tiny or inconsistent speedups. |

### Switches I keep on

| Setting | Category | What it buys and how it tested |
| --- | --- | --- |
| `STRATA_ADAPT_FETCH` | Pure cache policy | Admits PCIe misses into idle GPU slots. Lifted Qwen3.8 decode by ~15 tok/s and cache hits from 47% to 67%; accuracy-neutral in both upstream parity tests and my ablations. |
| `--kv-grow` + calibrated STRP | Memory & warm-start | Lends unused KV VRAM to the expert cache and preloads hot experts at boot (3.2x fewer cold PCIe misses on Qwen4). Strict routing, zero math change. |
| Qwen4 0-ULP bundle | VRAM reclamation | Reclaims 655 MiB VRAM (+583 GPU experts) and cuts kernel overhead for +6 to 10% decode. Scored 67.91% next-token accuracy vs 68.05% llama.cpp f16. |
| `--kv k8v4`, `STRATA_HC_Q8=1`, `STRATA_PREFILL_CPU_SHARE_MAX=3072` | Bounded trade-offs | Deliberate, small approximations I choose to run: k8v4 fits 128k to 256k context in 12 GB (KL ~0.0008 on Qwen3.8), HC_Q8 frees 390 MiB for 238 more experts (KL 0.0003 to 0.0010, under the 0.0012 noise floor), and CPU prefill sharing adds +19% 2k prefill (~0.1 pt rounding diff; set `=0` if you want bit-exact prefill). |

For Qwen4, I serve this strict-routing 0-ULP env block alongside calibrated STRP, `--kv-grow`, and `--pcie-frac 0.55`:

```bash
STRATA_GR_NORM_FAST=1
STRATA_NATIVE_DENSE_ARENA=1
STRATA_CUDA_STACK_BYTES=256
STRATA_ROPE_TABLE_SKIP=1
STRATA_EVICT_VRAM_PAGE_CACHE=1
STRATA_HC_SOA128=1
STRATA_GDN_PIPE_T8=1
STRATA_SLOT_KV_ELASTIC=1
```

## About the "vibe-coded" backlash

A lot of the hostility toward Strata comes from how the repo feels. Commits land fast, env vars pile up every week, the CLI is rougher than llama.cpp, and the docs often read like coding agents chasing tok/s. When people see that, they assume corners are being cut.

I share some of that caution, so I pin commits, patch out defaults I dislike, and gate every change against llama.cpp before serving it. llama.cpp still has a cleaner CLI, readable docs, and support for almost every model and backend out there. It sits right next to Strata in my llama-swap config as both my reference baseline and my fallback.

Still, AI-assisted code means you should check the flags and test the outputs, not assume the kernels are broken when the measurements say otherwise. One Rust corpus doesn't cover every reasoning or tool-calling benchmark, so I'm not claiming every historical build was spotless. Once you leave the routing shortcuts off, though, the 2 to 3x speedup that's left is real memory engineering, and on a 12 GB card it's hard to go back.
