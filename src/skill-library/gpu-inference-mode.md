---
title: GPU Inference Mode (Linux Headless & RAM Reclaim)
description: Audit RAM and swap, safely clean tmpfs /tmp, close desktop apps politely, and toggle display-manager headless mode on Linux before loading large local LLMs.
date: 2026-12-23
sourceName: skillrex
fileUrl: https://github.com/carteakey/skillrex/blob/main/skills/gpu-inference-mode/SKILL.md
tags:
  - Agents
  - Linux
  - Local AI
---

Before loading a large MoE model that pins experts in system RAM while streaming to VRAM, squeezing out the last few gigabytes of memory is often the difference between staying in RAM and thrashing on disk. This skill replaces ad-hoc `pkill` and `drop_caches` habits with a dry-run-first Linux workflow.

What it covers without touching anything unless `--yes` is passed:

1. **RAM & process ledger** - reports `MemAvailable`, anonymous/shared memory held by reloadable model engines (`llama-`, `strata`, `vllm`, `sglang`, `ollama`, `tabby`), zram compression ratio, `/tmp` tmpfs usage, CPU governor/EPP, `display-manager` state, user lingering, desktop app cgroups, and the largest remaining processes.
2. **Safe `/tmp` cleanup** - checks `/proc/*/fd`, `cwd`, `exe`, and `maps` so open files are never touched, skips anything modified in the last 12 hours, and only auto-removes regenerable leftovers (Python virtualenvs, `CACHEDIR.TAG` caches, CUDA `tmpxft_*` files, and clean pushed git clones) while listing unrecognized directories for manual review.
3. **Polite desktop app closing** - sends `SIGTERM` to named systemd user app cgroups (`app-*.service` / `app-*.scope`) and refuses to close the terminal hosting the current session.
4. **Clean headless mode** - verifies `loginctl enable-linger` so SSH, model routers, and lingering `herdr-core` (`hc`) agent sessions stay alive, then stops `display-manager` (optionally scheduling an automatic `systemd-run --on-active=2h` restore) without isolating targets, dropping page cache, or calling `swapoff` on zram.

Run the standalone zero-dependency scripts ([`inference_mode.py`](https://github.com/carteakey/skillrex/blob/main/skills/gpu-inference-mode/scripts/inference_mode.py) or [`headless-mode.sh`](https://github.com/carteakey/skillrex/blob/main/skills/gpu-inference-mode/scripts/headless-mode.sh)) directly, or install it as an agent skill:

```bash
npx skills add carteakey/skillrex --skill gpu-inference-mode
```

Check whether a machine has enough headroom for a model (e.g. ~51 GiB):

```bash
python3 scripts/inference_mode.py status --need 52340
python3 scripts/inference_mode.py clean-tmp
python3 scripts/inference_mode.py headless --for 2h
```

See [the CachyOS headless mode snippet](/snippets/headless-mode-cachyos.html) for the Fish/Zsh functions, TTY session setup (`hc` / Herdr for coding agents and `zellij` for general splits), and why `stop display-manager` replaces `isolate multi-user.target` and `drop_caches`.
