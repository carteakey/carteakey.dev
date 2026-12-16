---
title: OCI Always Free ARM VM Setup & Hard Cap
description: Snatch, verify, harden, Tailscale-join, quota-cap to $0 on PAYG, and dev-bootstrap Oracle Cloud Always Free Ampere A1.Flex (2 OCPU / 12 GB) VMs.
date: 2026-12-17
sourceName: skillrex
fileUrl: https://github.com/carteakey/skillrex/blob/main/skills/oci-arm-free-tier/SKILL.md
tags:
  - Self-Host
  - Linux
---

End-to-end runbook and helper scripts for provisioning Oracle Cloud Always Free Ampere `VM.Standard.A1.Flex` (2 OCPU / 12 GB RAM) servers, verifying and hardening them after the snatcher fires, hard-capping PAYG accounts to $0 with OCI Compartment Quotas, configuring Tailscale (with optional WireGuard exit-node UDP GRO tuning), bootstrapping a repeatable Linux ARM64 dev environment, and auditing the tenancy for orphaned boot volumes and dead keys.

What's included:

1. **Unattended capacity snatcher** - systemd unit + logrotate-safe `run-wrapper.sh` around `oracle-snatch` with `ConditionPathExists` reboot guards and optional `ntfy` / webhook alerts.
2. **PAYG $0 hard-cap quota & live audit** - `scripts/apply-free-tier-quota.py` audits existing boot/block volumes (including `VPU/GB`), reserved IPs, load balancers, and buckets, then applies a validated 18-statement `always-free-hard-cap` Compartment Quota locked to your home region.
3. **Post-capture SSH, OS upgrade and Tailscale** - reads the capture, retires the snatcher unit, records the host key, upgrades packages with a DPkg lock timeout to dodge the first-boot `apt-daily` race, and joins the tailnet with optional exit-node forwarding (IPv4/IPv6 plus persisted `ethtool` UDP GRO).
4. **Disposable dev-box bootstrap & watchdog** - `scripts/bootstrap-dev.sh` installs hardened SSH, `fail2ban`, 2 GB swap, Docker CE + Compose v2, `uv`, Node 22 (`pnpm`, `bun`), Go, Rust, `gh`, `zsh`/`tmux`, and AI coding CLIs, plus `scripts/check-unpushed-repos.sh` to ping `ntfy` if you leave unpushed git work on the VM.

Install with:

```bash
npx skills add carteakey/skillrex --skill oci-arm-free-tier
```

Audit or hard-cap an OCI profile directly:

```bash
python3 scripts/apply-free-tier-quota.py --profile DEFAULT --region us-ashburn-1 --audit-only
python3 scripts/apply-free-tier-quota.py --profile DEFAULT --region us-ashburn-1 --apply
```

5. **Cleanup** - audits every compartment for boot volumes it can prove are unattached, and removes `.key`/`.pub` files and SSH config entries only for provably terminated instances.

See the write-up for the Toronto + Mumbai rollout and PAYG billing guardrails.
