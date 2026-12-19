---
title: SSD Wear Audit (Harnesses & Apps)
description: Compare drive writes with per-process I/O on macOS and Linux. Check SQLite free pages, large caches and recent preference changes.
date: 2026-12-14
updated: 2026-12-19
sourceName: skillrex
fileUrl: https://github.com/carteakey/skillrex/blob/main/skills/ssd-wear-audit/SKILL.md
tags:
  - Agents
  - Tooling
---

For a quick check, compare the same drive's SMART Data Units Written today and tomorrow. [The walkthrough](/blog/auditing-my-fleet-for-ssd-wear/) covers the commands, units and how to interpret Percentage Used.

To find a busy process, download [audit_ssd_wear.py](https://github.com/carteakey/skillrex/blob/main/skills/ssd-wear-audit/scripts/audit_ssd_wear.py) and run it from the download directory. It uses Python's standard library. You can run it directly without an agent.

```bash
python3 audit_ssd_wear.py
python3 audit_ssd_wear.py --sample-secs 10
python3 audit_ssd_wear.py --hosts local linux-workstation mac-server
```

- On Apple Silicon, install smartmontools for the internal drive check. On Linux, the unprivileged probe reads writes since boot from `/proc/diskstats`. Use `--scrutiny-url` for Scrutiny data or run `sudo smartctl -a /dev/nvme0` separately for lifetime counters on that device.
- Process totals cover the lifetime of each visible process. A high disk-to-logical ratio is a clue to investigate. OS counters can't measure internal NAND writes.
- SQLite free pages can be reused. A large database or cache alone doesn't tell you how often it's written. Recent preference changes can help identify an app using the shared macOS preferences daemon.
- Use `--json` to save snapshots privately. They can include hostnames, paths and process arguments. Compare similar workloads before and after a change.

To install the optional agent skill, run the following command.

```bash
npx skills add carteakey/skillrex --skill ssd-wear-audit
```
