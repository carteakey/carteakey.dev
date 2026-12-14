---
title: m2-air
aka: MacBook Air M2
emoji: 💻
kind: machine
state: active
role: Personal daily laptop · ultrawide desk driver
description: Daily driver on the Dell 34" ultrawide. Handles writing, browsing, coding agents, and local site previews.
station: Big mAc
specs:
  - label: Chip
    value: Apple M2 (8-core CPU)
  - label: Memory
    value: 16 GB unified memory
  - label: Storage
    value: 256 GB Apple NVMe SSD (AP0256Z)
  - label: Display
    value: 13.6" built-in · docked to Dell P3424WEB 34" ultrawide over USB-C
  - label: OS
    value: macOS
log:
  - date: "2026-07-24"
    text: "First SMART SSD wear audit after the Codex TRACE bug: 89.6 TB written, 7% used (3,031 power-on hours)."
  - date: "2026-09"
    text: Mapped into the Big mAc triple-stack desk alongside M1 Air and M3 Pro.
  - date: "2026-12-14"
    text: "Fleet SSD wear audit: 102.7 TB written, 8% used (3,534 POH). Disabled leftover clamshell power monitor LaunchAgent, pruned 2.5 GiB of superseded harness binaries/logs, and spotted Muse.app hammering cfprefsd at 203 KB/s."
---

This is the machine I actually sit in front of for personal work: `carteakey.dev` edits, Obsidian notes, Ghostty terminals, Zed, and multi-agent runs that fan out to the other hosts over Tailscale.

With a 256 GB base SSD, keeping free space above 20% and watching runaway background writers matters more than on the bigger Linux boxes.
