---
title: SSD Wear Audit (Harnesses & Apps)
description: Audit macOS and Linux machines for SSD endurance, write amplification, SQLite WAL/freelist bloat, and cfprefsd churn across AI coding harnesses and desktop apps without sudo.
date: 2026-12-14
sourceName: skillrex
fileUrl: https://github.com/carteakey/skillrex/blob/main/skills/ssd-wear-audit/SKILL.md
tags:
  - Agents
  - Tooling
---

The generalized successor to `did-openai-cook-my-drive`. Instead of checking only Codex's `logs_2.sqlite`, this skill sweeps your local Mac or Linux machine (and optionally remote SSH hosts) across every major AI coding harness and desktop app - Antigravity (`agy`), Codex, Claude Code, Claude Desktop, OpenCode, Hermes, Pi, ZCode, Cursor, Windsurf, Zed, Herdr, Orcherd, and `cfprefsd` plist churn.

What it measures without needing `sudo`:

1. **Hardware SSD wear** - Apple Silicon `smartctl` (`percentage_used`, lifetime TBW, powered-on GB/day) and Linux `/proc/diskstats` + optional Scrutiny SMART merge, plus root filesystem fullness warnings above 90%.
2. **Per-process writes and write amplification** - `libproc.dylib` `proc_pid_rusage` on macOS and `/proc/<pid>/io` on Linux, comparing physical vs. logical bytes and sampling live KB/s.
3. **Harness SQLite health** - checks `journal_mode`, WAL size, and empty `freelist_count` % to catch `DELETE`+`FULL` rollback churn and multi-GB unvacuumed databases.
4. **macOS `cfprefsd` proxy writes & stale binaries** - spots large `~/Library/Preferences/*.plist` files rewritten every few seconds and flags old 300-450 MB harness release caches.

Install with:

```bash
npx skills add carteakey/skillrex --skill ssd-wear-audit
```

Run locally or across SSH hosts:

```bash
python3 scripts/audit_ssd_wear.py
python3 scripts/audit_ssd_wear.py --hosts local linux-workstation mac-server
```

See [the write-up](/blog/auditing-my-fleet-for-ssd-wear/) for the real harness and app bugs this audit caught across my own machines.
