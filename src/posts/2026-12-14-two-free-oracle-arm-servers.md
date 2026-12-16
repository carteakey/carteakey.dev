---
title: "Snatching and Hard-Capping Two Free Oracle ARM Servers"
description: "Getting two Always Free 12 GB Oracle ARM servers in Toronto and Mumbai, hard-capping PAYG at $0, and a portable skill."
date: 2026-12-14
hidden: true
giscusTerm: "/blog/two-free-oracle-arm-servers/"
image: /img/blog-sketches/unique/two-free-oracle-arm-servers-stamp-trim.png
imageAlt: "Monochrome ink sketch of two cloud server boxes linked across a small globe beside a Raspberry Pi and padlock"
authored_by: ai-assisted
tags:
  - Self-Host
  - Linux
sources:
  - title: "oracle-snatch"
    author: "lucasforster1108-boop"
    url: "https://github.com/lucasforster1108-boop/oracle-snatch"
    contribution: "Single-file Python OCI SDK polling loop used on the Raspberry Pi to watch for A1.Flex capacity."
  - title: "Oracle Cloud Always Free Resources"
    author: "Oracle Cloud Infrastructure Documentation"
    url: "https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm"
    contribution: "Reference for Always Free A1.Flex limits (2 OCPU / 12 GB RAM, 200 GB block storage, 10 TB monthly egress) and idle reclamation rules."
  - title: "OCI Compartment Quotas"
    author: "Oracle Cloud Infrastructure Documentation"
    url: "https://docs.oracle.com/en-us/iaas/Content/Identity/Concepts/quotaoverview.htm"
    contribution: "Quota policy syntax (`zero` and `set` statements) used to hard-block paid compute, storage, and load balancers on PAYG accounts."
  - title: "Tailscale Exit Nodes"
    author: "Tailscale Documentation"
    url: "https://tailscale.com/kb/1103/exit-nodes"
    contribution: "IP forwarding and UDP GRO tuning for running the Mumbai VM as a WireGuard exit node."
---

My {% device "m1-server" %} only has 8 GB of unified memory, and lately it has been carrying too much of my homelab at once - Forgejo, Tokemon, Cartebase, Actual Budget, Forge, Vault-76, plus a pile of web repos and overnight agent runs. I wanted a couple of always-on Linux boxes with more RAM headroom and a clean Mumbai endpoint for Indian apps without adding another monthly VPS bill.

Oracle Cloud's Always Free tier is still the only cloud provider handing out real, permanent Linux hardware at $0. In June 2026 Oracle cut the Ampere `VM.Standard.A1.Flex` allowance from 4 OCPUs / 24 GB RAM down to 2 OCPUs / 12 GB RAM per tenancy (1,500 OCPU-hours and 9,000 GB-hours a month, which covers a full 31-day month at 1,488 / 8,928). You also get 200 GB of block storage and 10 TB of monthly outbound bandwidth. I had two Oracle tenancies - one in Toronto (`ca-toronto-1`) and one in Mumbai (`ap-mumbai-1`) - and neither had an ARM box yet.

## Polling from the Pi and switching to PAYG

If you've ever tried to click "Create Instance" on an Oracle Always Free ARM VM, you already know the error: `Out of host capacity`. Both Toronto and Mumbai have only a single Availability Domain, which makes free-tier capacity bursts rare.

Before writing anything myself, I checked four existing open-source snatchers:

{% wide %}
| Repo | Stack | Status | Notes |
| :--- | :--- | :--- | :--- |
| [oracle-snatch](https://github.com/lucasforster1108-boop/oracle-snatch) | Python (`oci` SDK) | Active | Single file, config-driven, named OCI profiles, `--dry-run`, 300s backoff on HTTP 429, built-in webhooks |
| [oci-arm-grabber](https://github.com/satoru2727/oci-arm-grabber) | Python (`oci` SDK) | Active | Nice log rotation and jitter, but settings are hardcoded in Python and alerts are Windows/WSL-only |
| [oci-arm-host-capacity](https://github.com/hitrov/oci-arm-host-capacity) | PHP + Composer | Archived (2024) | The classic script, unmaintained and needs a PHP runtime |
| [free-oracle-arm-skill](https://github.com/gokuscraper/free-oracle-arm-skill) | Bash (`oci-cli`) | Active | Spawns a fresh `oci-cli` Python process every 60s; good reminder to take a free full boot-volume backup |
{% endwide %}

`oracle-snatch` was the cleanest fit. I deployed it on {% device "rpi" %} under systemd instead of my laptop or a cloud VM so it runs 24/7 while keeping the OCI API private keys inside my home LAN. Two small touches made the systemd unit safe to leave unattended:

- `ConditionPathExists=!/home/pi/oracle-snatch/snatched.json` so a reboot weeks later never tries to launch a second instance.
- `Restart=on-abnormal` paired with a small wrapper script that exits cleanly on capture (`0`) or stops for good on `LimitExceeded` / `401` / `403` / `404` (`1`), logs through `logrotate`, and fires an urgent alert to my self-hosted `ntfy` server on {% device "rpi" %}.

On my Free Mumbai tenancy, the Pi polled every 120 seconds for 674 consecutive attempts and hit `out of capacity` every single time. On my PAYG Toronto tenancy, `oracle-snatch` captured a 2 OCPU / 12 GB Ubuntu 24.04 ARM64 VM on attempt #1 in about a second.

When I triggered the PAYG upgrade on my Mumbai tenancy the next afternoon, the Pi's already-running systemd service grabbed `oracle-india-arm` automatically within two minutes of the upgrade clearing. PAYG also exempts instances from Oracle's 7-day idle reclamation policy (where Free-tier A1 VMs get stopped if CPU, network, and memory all stay below 20%).

## Hard-capping a PAYG account at $0

The obvious worry with upgrading to PAYG is accidentally getting billed. Oracle Budgets only send email alerts after billing data catches up - there is no hard dollar kill-switch.

The real guardrail is **OCI Compartment Quotas**. Unlike budgets, quotas hard-block resource creation at the API and Console level before anything paid can exist. I applied an 18-statement `always-free-hard-cap` quota to both tenancies via the OCI Python SDK, locking each account to its home region (`ca-toronto-1` or `ap-mumbai-1`):

```text
zero compute-core quotas in tenancy
set compute-core quota standard-a1-core-count to 2 in tenancy where request.region = 'ca-toronto-1'
set compute-core quota standard-a1-core-regional-count to 2 in tenancy where request.region = 'ca-toronto-1'
set compute-core quota standard-e2-micro-core-count to 2 in tenancy where request.region = 'ca-toronto-1'
zero compute-memory quotas in tenancy
set compute-memory quota standard-a1-memory-count to 12 in tenancy where request.region = 'ca-toronto-1'
set compute-memory quota standard-a1-memory-regional-count to 12 in tenancy where request.region = 'ca-toronto-1'
zero block-storage quota total-storage-gb in tenancy where request.region != 'ca-toronto-1'
set block-storage quota total-storage-gb to 200 in tenancy where request.region = 'ca-toronto-1'
zero block-storage quota total-replica-storage-gb in tenancy
set block-storage quota backup-count to 5 in tenancy where request.region = 'ca-toronto-1'
zero load-balancer quota lb-10mbps-count in tenancy
zero load-balancer quota lb-100mbps-count in tenancy
zero load-balancer quota lb-400mbps-count in tenancy
zero load-balancer quota lb-8000mbps-count in tenancy
zero load-balancer quota lb-flexible-count in tenancy where request.region != 'ca-toronto-1'
set load-balancer quota lb-flexible-count to 1 in tenancy where request.region = 'ca-toronto-1'
set load-balancer quota lb-flexible-bandwidth-sum to 10 in tenancy where request.region = 'ca-toronto-1'
```

One easy gotcha caught me before I even started: my Toronto account still had two unattached 47 GB boot volumes sitting around from old terminated Micro VMs (94 GB total). Deleting orphaned boot volumes first kept both accounts at **50 GB / 200 GB** at the default **`10 VPU/GB`** balanced tier.

{% callout "note", "What quotas still can't cap" %}
Compartment quotas block creating paid VMs, extra storage, paid load balancers, and wrong-region resources, but they can't hard-cap metered usage. On PAYG, three things can still trigger a bill: exceeding **10 TB/month** outbound bandwidth, bumping a boot volume above **10 VPU/GB**, or manually creating paid non-compute services like a NAT Gateway or >20 GB Object Storage. Pair the quota with a **$1/month budget alert** and verify `$0.00` in Cost Analysis 48 hours after provisioning.
{% endcallout %}

## Turning both boxes into disposable cattle

With two 12 GB ARM64 servers running, I dropped the old 1 GB `E2.1.Micro` VMs completely - they weren't worth the extra upkeep anymore.

Both servers got the same idempotent bootstrap script: key-only SSH hardening, `fail2ban`, 2 GB swap, Docker CE + Compose v2, `uv`, Node 22 (`pnpm` + `bun`), Go, Rust, `gh`, `zsh`/`tmux`, and AI coding CLIs (Claude Code, Codex, OpenCode). After setup, each box uses 9.5 GB out of 48 GB on disk and sits with 10+ GB of free RAM.

Toronto (`oracle-canada`) joined my dev split as a third primary checkout host alongside {% device "m1-server" %} and {% device "yeti" %}. I moved pure-Linux web repos (`jchauhan.com`, `khushihasija.ca`, `topoi`) off M1's 8 GB RAM onto it while keeping private vaults (`vault-76`, `forge`) and personal files (`resume`) strictly on the home LAN, enforced by my fleet ownership checker.

Mumbai (`oracle-india`) joined Tailscale with `--advertise-exit-node`, IPv4/IPv6 forwarding, and persisted UDP GRO tuning (`ethtool -K enp0s6 rx-udp-gro-forwarding on rx-gro-list off`). Flipping it on from my phone or {% device "m2-air" %} routes traffic through a Mumbai WireGuard endpoint for Indian apps, with 10 TB/month of free egress.

Because cloud free tiers can still disappear without much notice if you trip an Acceptable Use Policy rule (avoid aggressive scraping, port scanning, open proxies, or torrents on OCI IPs), I set up both VMs as disposable cattle:

1. Never store anything exclusively on OCI - push branches at the end of every session and back up any stateful containers back to {% device "rpi" %} over Tailscale.
2. Run a tiny nightly `systemd` user timer (`oci-repo-watchdog.timer`) on each VM that scans `~/repos/*` for dirty files, unpushed commits, or stashes, staying silent when clean and pinging `ntfy` over Tailscale if I forgot to push something.
3. Keep the bootstrap script and quota policy in Git so a brand-new ARM/Linux box anywhere rebuilds in about three minutes.

## Set up your own with `oci-arm-free-tier`

I stripped out all of my personal OCIDs, hostnames, and Tailnet addresses and published the generalized workflow in [`carteakey/skillrex`](https://github.com/carteakey/skillrex/blob/main/skills/oci-arm-free-tier/SKILL.md) and on [the skills page](/ai/skills/oci-arm-free-tier/). It covers the Pi/always-on snatcher wrapper, PAYG storage audit, live-validated `always-free-hard-cap` Compartment Quota script, Tailscale exit-node tuning, dev-box bootstrap, and the nightly unpushed-git watchdog.

Install it with:

```bash
npx skills add carteakey/skillrex --skill oci-arm-free-tier
```

Or run the quota hard-cap and billing audit script directly against any `~/.oci/config` profile:

```bash
python3 scripts/apply-free-tier-quota.py --profile DEFAULT --region ca-toronto-1 --audit-only
python3 scripts/apply-free-tier-quota.py --profile DEFAULT --region ca-toronto-1 --apply
```
