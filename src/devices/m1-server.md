---
title: m1-server
aka: Mac Server (M1 Air)
emoji: 🍎
kind: machine
state: active
role: Always-on Apple Silicon server · containers, MCP & Cartebase
description: Fanless M1 MacBook Air promoted to full-time home server. Runs OrbStack containers, MCP bridges, Hermes, and the Cartebase web stack.
station: Big mAc
specs:
  - label: Chip
    value: Apple M1 (8-core CPU)
  - label: Memory
    value: 8 GB unified memory
  - label: Storage
    value: 256 GB Apple NVMe SSD (AP0256Q)
  - label: Runtime
    value: OrbStack (Docker & Linux VMs), LaunchAgents, Tailscale Serve
  - label: OS
    value: macOS
log:
  - date: "2026-07-24"
    text: "SMART SSD audit: 45.9 TB written, 3% used (1,626 power-on hours)."
  - date: "2026-12-10"
    text: Took over serving Cartebase Datasette and DuckDB Studio from Yeti.
  - date: "2026-12-11"
    text: Deployed Pocket ID OIDC SSO over Tailscale Serve alongside Tokemon and Forgejo.
  - date: "2026-12-14"
    text: "Fleet SSD wear audit: 60.9 TB written, 5% used (2,580 POH). Caught a 471 GiB Antigravity burst, vacuumed opencode.db (187 MB to 70 MB), and freed 2.1 GiB of stale releases."
---

An old base-model M1 MacBook Air makes a surprisingly good always-on server: dead silent, single-digit watts at idle, and fast enough to run OrbStack containers, remote coding sessions, and Tailscale Serve HTTPS routes without ever spinning a fan.

Because it only has 8 GB of RAM and a 256 GB SSD, heavy ETL jobs and local LLM inference stay on {% device "yeti-cachy" %} while this box handles serving and lightweight daemons.
