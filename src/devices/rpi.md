---
title: rpi
aka: Raspberry Pi 4
emoji: 🍓
kind: machine
state: active
role: Always-on monitoring, Wake-on-LAN & utility node
description: Low-power always-on Raspberry Pi 4 running Scrutiny SMART monitoring, dashboards, Wake-on-LAN for Yeti, and small utilities.
specs:
  - label: Model
    value: Raspberry Pi 4 Model B (Rev 1.4)
  - label: Memory
    value: 4 GB LPDDR4
  - label: Storage
    value: 32 GB microSD (root) · USB flash drives
  - label: OS
    value: Debian GNU/Linux 12 (Bookworm)
log:
  - date: "2026-09-19"
    text: Survived an earlier microSD failure and rebuilt with cleaner container separation.
  - date: "2026-12-14"
    text: Moved window-cam HLS ring buffer onto /dev/shm RAM tmpfs (eliminating ~1.24 GiB/day of microSD writes) and enrolled both fx505 and yeti-cachy into its Scrutiny SMART dashboard.
---

The Pi is the quiet control plane of the homelab: it stays up when everything else sleeps, wakes {% device "yeti-cachy" %} over Ethernet LAN on demand, hosts the Scrutiny SMART dashboard for the Linux NVMe drives, and runs small always-on web utilities.

Because it boots off a 32 GB microSD card, keeping continuous writes (like live HLS video segments) in `/dev/shm` tmpfs makes a real difference to how long the card lasts.
