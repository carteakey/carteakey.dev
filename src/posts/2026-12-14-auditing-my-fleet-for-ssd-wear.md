---
title: "Auditing Coding Harnesses and Desktop Apps for SSD Wear"
description: "Auditing every AI coding harness and app I run for SSD wear after the Antigravity bug, plus a skill to check yours."
date: 2026-12-14
updated: 2026-12-15
giscusTerm: "/blog/auditing-my-fleet-for-ssd-wear/"
image: /img/blog-sketches/unique/auditing-my-fleet-for-ssd-wear-stamp-trim.png
imageAlt: "Monochrome ink sketch of an M.2 NVMe SSD under a magnifying glass beside a dial gauge and stacked machines"
authored_by: ai-assisted
tags:
  - Agents
  - Tooling
sources:
  - title: "Google Antigravity CLI: 287 GB written in ~3.5h for a 25 MB background task log (#1641)"
    author: "FaridSafi"
    url: "https://github.com/google-antigravity/antigravity-cli/issues/1641"
    contribution: "Original bug report documenting quadratic write amplification from truncating and rewriting background task logs."
  - title: "OpenAI Codex CLI SSD wear issue (#28224)"
    author: "OpenAI Codex contributors"
    url: "https://github.com/openai/codex/issues/28224"
    contribution: "Earlier TRACE-to-SQLite SSD wear bug that prompted my first drive audit in July 2026."
  - title: "Scrutiny (Hard Drive S.M.A.R.T Monitoring)"
    author: "Jason Kulatunga (AnalogJ)"
    url: "https://github.com/AnalogJ/scrutiny"
    contribution: "Self-hosted SMART web UI and collector used for NVMe wear reporting on Linux."
---

A Hacker News thread popped up today about [Google Antigravity CLI writing 287 GB to disk in 3.5 hours](https://github.com/google-antigravity/antigravity-cli/issues/1641) to maintain a 25 MB background task log. I use `agy` across my machines, so my first instinct was to check whether it had already chewed through my drives. My second instinct was to stop assuming `agy` was the only harness doing it.

I run a lot of AI coding harnesses and desktop apps across four machines: {% device "m2-air" %}, {% device "m1-server" %}, {% device "yeti" %}, and {% device "fx505" %} (all tracked on my [devices directory](/devices/)). I had audited them once back in July when the [Codex TRACE-to-SQLite bug](https://github.com/openai/codex/issues/28224) made the rounds, patched Codex, and moved on. This time I audited every harness and desktop app I run - Codex, Claude Code, Claude Desktop, OpenCode, Hermes, Pi, ZCode, Herdr, Orcherd, Unsnooze, Zed, and Muse - then packaged the check into a portable agent skill anyone can run.

{% callout "aside", "Yes, agy hit one of my Macs too" %}
Even while focusing on the other harnesses, the process scan caught an idle `agy` session on {% device "m1-server" %} (up 46 hours) sitting at **471.4 GiB** of physical disk writes. The burst had already finished by the time I looked - the exact same bug from the HN thread had already hit my own Mac.
{% endcallout %}

## Measuring writes without sudo

Checking `df -h` misses most SSD wear bugs because the offending file stays tiny (15 to 65 MB) while getting rewritten thousands of times. A single unprivileged run across macOS and Linux prints this:

```text
$ python3 audit_ssd_wear.py --hosts local linux-box
=== SSD WEAR & DISK SUMMARY ===
  macbook-air  disk0   | wear=8%   | TBW=102.7 TB | root=77% (51.6G free)

=== TOP HARNESS & MONITORED APP WRITERS ===
  macbook-air  cfprefsd  | phys= 10846 MB | log= 12296 MB | amp= 0.88x | up 7d 13h
  linux-box    hermes    | phys=  5170 MB | log=   236 MB | amp=22.40x | up 2d 16h
  macbook-air  opencode  | phys=   230 MB | log=   279 MB | amp= 0.82x | up 7d 11h
  macbook-air  pi        | phys=    14 MB | log=    14 MB | amp= 1.00x | up 1d 22h

=== SQLITE HEALTH ALERTS ===
  [!] linux-box    opencode  opencode.db   | 13.83 GB | mode=wal | freelist=99.2%
  [!] macbook-air  codex     logs_2.sqlite |  63.9 MB | mode=wal | freelist=93.4%
```

It pulls two numbers that disk-space checks hide: lifetime drive wear from SMART, and each running app's physical vs. logical bytes written. Dividing physical writes by logical writes catches write amplification immediately. When a process writes 236 MB logically and the SSD takes 5.17 GB physically (`amp=22.4x`), something is flushing full database pages or rollback journals on tiny updates.

## Hardware wear across six NVMe drives

Before looking at individual harnesses, I pulled SMART telemetry across all six NVMe drives in my machines.

{% chart {
  type: "bars",
  data: [
    { drive: "128G Linux NVMe", wear: 84 },
    { drive: "256G Linux dev", wear: 14 },
    { drive: "1TB Linux root", wear: 13 },
    { drive: "256G MacBook Air 2", wear: 8 },
    { drive: "256G MacBook Air 1", wear: 5 },
    { drive: "500G Linux media", wear: 3 }
  ],
  x: "drive",
  y: "wear",
  unit: "%",
  highlight: "max",
  kicker: "NVMe SMART · percentage_used across six drives",
  title: "One budget 128 GB NVMe was already at 84% rated wear",
  source: "smartctl (macOS) + Scrutiny (Linux)",
  range: "2026-12-14"
} %}

Back in July I had assumed the 128 GB Patriot P300 NVMe in {% device "fx505" %} was healthy because Codex's log DB on it was small. When SMART came in, it already had 70.64 TB written across 10,751 power-on hours (~157 GB/day) - **84%** of its small ~80 TBW rated endurance gone, leaving roughly 10-13 TB of rated writes. That's driven mostly by 35 self-hosted Docker containers running on Btrfs CoW alongside agent daemons on a tiny 128 GB endurance budget (a 1 TB+ drive handles the same workload without blinking, and `available_spare` is still 100% with zero media errors). Meanwhile, {% device "m2-air" %} had climbed from 89.6 TB (7%) to 102.7 TB (8%) and {% device "m1-server" %} had jumped from 45.9 TB (3%) to 60.9 TB (5%). That's +13.1 TB and +15.0 TB in 143 days on two 256 GB laptops.

## Harness and app disk writes

Excluding `agy`'s 471 GiB burst, cumulative physical disk writes across the remaining running harnesses and desktop apps spanned three orders of magnitude.

{% chart {
  type: "rank",
  data: [
    { app: "Muse.app (via cfprefsd)", gib: 10.84, note: "7.5d uptime · 620 KB plist rewritten every ~3s" },
    { app: "Hermes gateway (macOS)", gib: 10.10, note: "6.9d uptime · 18 KB/s physical while idle" },
    { app: "Hermes gateway (Linux)", gib: 5.17, note: "2.7d uptime · 22.4x write amp (synchronous=FULL)" },
    { app: "Codex local daemon", gib: 4.05, note: "1.8d uptime · local Linux build (macOS 0.177.4: 0.08 GiB)" },
    { app: "Unsnooze daemon", gib: 1.89, note: "6.9d uptime · 4.56x write amp on Linux" },
    { app: "Herdr (Linux hold)", gib: 1.34, note: "7.6d uptime · macOS herdr-core was 0.13 GiB" },
    { app: "OpenCode server (macOS)", gib: 1.06, note: "6.9d uptime · older v1.19.6 (v2.4.1 was 0.23 GiB)" },
    { app: "Claude Desktop (macOS)", gib: 0.50, note: "3.4d uptime · Electron DIPS + rotating 10 MB logs" },
    { app: "Pi coding agent", gib: 0.014, note: "1.9d uptime · append-only JSONL" },
    { app: "Orcherd daemon", gib: 0.009, note: "7.4d uptime · WAL SQLite" }
  ],
  x: "app",
  y: "gib",
  sub: "note",
  unit: " GiB",
  highlight: ["Muse.app (via cfprefsd)", "Hermes gateway (Linux)"],
  kicker: "Per-process physical disk writes · non-agy harnesses & desktop apps",
  title: "Measured writes varied by three orders of magnitude across harnesses",
  source: "macOS & Linux per-process I/O counters",
  range: "2026-12-14"
} %}

### Hermes (22.4x write amplification on Linux)

On {% device "fx505" %}'s 84%-worn NVMe, the Hermes gateway process had written 5.17 GiB physically from just 236 MB of logical writes in 2.7 days (~1.9 GiB/day). On {% device "m1-server" %} it was writing 18 KB/s physical even while idle.

Hermes rotates heartbeats and polls `state.db`, `kanban.db`, and `shared-state.db` continuously. On Linux, leaving `database.synchronous` unset in `~/.hermes/config.yaml` fell back to SQLite's compile-time `FULL` default. Adding three lines under `database:` fixed it without touching any code:

```yaml
database:
  journal_mode: "wal"
  synchronous: NORMAL
  wal_autocheckpoint: 2000
  temp_store: 2
```

(On macOS, Hermes's `sqlite_support.py` intentionally refuses to drop below `FULL` because Darwin's `fsync()` doesn't guarantee barrier ordering the same way, so I left the Mac instance on `FULL`.)

### OpenCode's 13.8 GB empty database

On {% device "yeti" %}, `~/.local/share/opencode/opencode.db` was **13.83 GB** on a root partition sitting at 96% full (19 GB free). Checking `PRAGMA page_count` and `PRAGMA freelist_count` showed 3,512,001 out of 3,540,643 pages (99.2%) were empty freelist pages with `auto_vacuum = 0`. OpenCode had previously written ~14 GB into that database and deleted rows without reclaiming space. Running an NVMe at 96% full forces constant garbage collection and multiplies internal flash wear.

Stopping OpenCode and running `PRAGMA wal_checkpoint(TRUNCATE); VACUUM;` shrank the file from 14 GB to 110 MB in seconds. On {% device "m1-server" %}, the same command took `opencode.db` from 187 MB down to 70 MB.

### Muse.app hiding behind `cfprefsd` (203 KB/s)

On {% device "m2-air" %}, `cfprefsd` was sitting near the top of all disk writers at **10.84 GiB** in 7.5 days and actively writing 203 KB/s. Nothing in the app list pointed straight at it until I checked `~/Library/Preferences/` by modification time (`find ~/Library/Preferences -mmin -2 -ls`).

The culprit was `com.meta.endo.plist` - a 620 KB preference file belonging to Meta's `Muse.app`, rewritten through `cfprefsd` every few seconds. Because macOS routes `UserDefaults` writes through `cfprefsd`, the offending app looked quiet in its own process I/O counters while delegating gigabytes a week to the preference daemon.

### The rest of the harnesses

The rest of the field was mostly good news, with a couple of caveats:

- **Codex CLI** (`0.175` to `0.177.4`) is well past the `#28224` TRACE bug. `logs_2.sqlite` stays capped around 64 MB (though 78-93% empty freelist from earlier history), and `m2`'s `0.177.4` daemon wrote only 83.5 MB in 40 hours. One local Linux `app-server-daemon` build did write 4.05 GiB in 44 hours, so it stays on my watch list.
- **Claude Code CLI** is clean: append-only JSONL, no background write daemon, and `telemetry/` was 0 bytes. **Claude Desktop** is heavier (a 14 GB static `claudevm.bundle` image plus ~147 MB/day of normal Electron/Chromium `DIPS-wal` and rotating 10 MB logs), though nothing runaway.
- **Pi** (13.9 MB over 46 hours) and **[Orcherd](https://github.com/carteakey/orcherd)** (my multi-agent coordinator, 8.6 MB over 7.4 days) barely touched the disk. **ZCode** and **Zed** stayed quiet when idle in WAL mode.
- **Herdr** (terminal multiplexer for agent panes) wrote 128 MB and 201 MB over ~6-7 days on macOS, though `herdr-core hold` on Linux reached 1.34 GiB over 7.6 days.
- **Unsnooze** (rate-limit watchdog daemon) wrote 1.89 GiB on macOS and 1.17 GiB on Linux (at 4.56x write amp) from repeatedly rewriting small JSON state files (`state.json`, `usage.json`).

### Multi-version binary bloat

Even clean harnesses eat free space over time, which hurts SSD wear indirectly once a drive crosses 90% full. Claude Code (`~/.local/share/claude/versions/`), Codex (`~/.codex/packages/*/releases/`), and Hermes (`~/.hermes/tools/chromium-*`) all kept multiple superseded 250-450 MB releases around. Pruning old versions while keeping every active binary and symlink target freed over 7 GiB across four machines.

## Four SSD-wear patterns that keep repeating

Across every harness and app I checked, the same four failure modes kept showing up:

{% wide %}
| Pattern | What it looks like | How to spot it | Fix |
| :--- | :--- | :--- | :--- |
| SQLite `DELETE` + `FULL` or temp spills | 4x to 25x write amplification on a small DB | Compare physical vs. logical writes and check `PRAGMA journal_mode` / `synchronous` | Set `journal_mode=WAL`, `synchronous=NORMAL` (Linux), `temp_store=MEMORY`, skip no-op updates |
| Unvacuumed multi-GB freelist | Huge `.db` file with mostly empty pages | `PRAGMA freelist_count` vs `page_count` | Stop the daemon and run `PRAGMA wal_checkpoint(TRUNCATE); VACUUM;` |
| Proxy writes via `cfprefsd` | `cfprefsd` writing 50-200+ KB/s while apps look quiet | `find ~/Library/Preferences -mmin -2 -ls` | Quit the offending app when idle and file an upstream bug |
| Full drives + stale releases | Root FS at 90%+ forcing constant SSD garbage collection | `df -h` + `du -sh` on harness version directories | Keep only active binaries/toolchains; leave 15-20% free space |
{% endwide %}

A few platform-specific rules worth remembering:

- **macOS `/tmp` is still your SSD:** Never symlink noisy SQLite files or logs to `/tmp` or `$TMPDIR`. On APFS, both sit on the physical SSD volume rather than in RAM.
- **macOS Spotlight exclusions (and why it writes):** SSD reads don't wear flash, but Spotlight's indexer *writes* updated index entries back to disk whenever agents churn files. User-space `corespotlightd` and `spotlightknowledged` alone recorded 3.88 GiB of physical writes in 7.6 days on {% device "m2-air" %}, not even counting root-owned `mds_stores` (which unprivileged `proc_pid_rusage` can't read). Exclude your agent state directories (`~/.gemini`, `~/.codex`, `~/.claude`, `~/.local/share/opencode`) in **System Settings > Spotlight > Search Privacy** (press `Cmd+Shift+.` in the file picker to select hidden dot-folders). For scripted CLI exclusions, append paths to `/System/Volumes/Data/.Spotlight-V100/VolumeConfiguration.plist` (`Exclusions`) and restart `mds` (needs `sudo` and Full Disk Access); for scratch or worktree folders you can rename, appending `.noindex` also works. Don't rely on dropping a `.metadata_never_index` file in subdirectories - modern macOS ignores it (verified with `mdls`, which showed Spotlight still indexing `logs_2.sqlite-wal` and `conversation_summaries.db-wal` right through it).
- **Linux `tmpfs` and Btrfs:** Unlike macOS, Linux `/tmp` is usually `tmpfs` in RAM. If you have spare RAM, mounting high-churn scratch dirs (like `~/.gemini/antigravity/brain` or test databases) on `tmpfs` keeps those writes off flash altogether. On Btrfs, `compress=zstd` shrinks repetitive JSON and log churn before it hits NAND, and `chattr +C` (`nodatacow`) on SQLite directories avoids CoW write amplification on new database files.
- **Apple Silicon and Windows SMART checks:** Apple Silicon Macs (including Mac Studio and Mac mini) expose NVMe SMART without `sudo` via `brew install smartmontools && smartctl -a /dev/disk0`. On Windows, CrystalDiskInfo (or `smartctl`) covers SMART wear, and Resource Monitor or Process Explorer ("I/O Write Bytes") covers per-process write attribution.

## Ongoing monitoring

One-off audits decay fast - five months passed between my July Codex check and noticing {% device "fx505" %} at 84% wear. To stop regressions from hiding that long, I hooked my Linux NVMe drives into self-hosted [Scrutiny](https://github.com/AnalogJ/scrutiny) on {% device "rpi" %} and scheduled the probe script's `--json` snapshots into a small local SQLite dashboard that tracks drive wear, top harness writers, write amplification, and SQLite health over time.

{% image_cc "./src/static/img/posts/auditing-my-fleet-for-ssd-wear-dashboard.png",
   "Dark-mode fleet SSD wear dashboard showing 5 monitored hosts, 84% wear alert on fx505, 471 GiB Antigravity alert on m1, and per-drive NVMe SMART cards with TB written, GB/day, and temperature",
   "",
   "Snapshot dashboard combining Apple Silicon smartctl, Linux diskstats + Scrutiny SMART, and per-process harness write alerts." %}

## Audit your own machine with `ssd-wear-audit`

{% image_cc "./src/static/img/posts/auditing-my-fleet-for-ssd-wear-bernie.jpg",
   "Bernie Sanders meme captioned: I am once again asking you to audit your SSD wear",
   "w-1/2 mx-auto" %}

I generalized the audit script and playbook - stripping out all of my personal hostnames and services - and published it in [`carteakey/skillrex`](https://github.com/carteakey/skillrex/blob/main/skills/ssd-wear-audit/SKILL.md) and on [the skills page](/ai/skills/ssd-wear-audit/). `smartctl -a` (or `nvme smart-log` on Linux) tells you lifetime drive wear, not which process caused it. This single-file stdlib Python script adds per-process physical vs. logical writes and write amplification (covering both known harnesses and the top non-harness heavy writers), SQLite WAL/freelist health, hot macOS preference plists, an `mdls` Spotlight indexing check, and large release/brain caches without needing `sudo`.

You don't need to install an agent skill to use it - you can read and run [`audit_ssd_wear.py`](https://github.com/carteakey/skillrex/blob/main/skills/ssd-wear-audit/scripts/audit_ssd_wear.py) directly on your local machine (or across SSH hosts):

```bash
python3 scripts/audit_ssd_wear.py
python3 scripts/audit_ssd_wear.py --hosts local mac-mini linux-box
```

Or install it as an agent skill:

```bash
npx skills add carteakey/skillrex --skill ssd-wear-audit
```

Re-run it 20 or 30 minutes after applying a fix. More than once, fixing the obvious SQLite write path only made the second-order temp-file spill or plist writer show up cleanly in the numbers.

## Changelog

| Date | Note |
| :--- | :--- |
| 2026-12-15 | Corrected macOS Spotlight exclusion guidance (`.metadata_never_index` is ignored in subdirectories on modern macOS), clarified Spotlight index writes vs. reads, added Linux `tmpfs`/Btrfs and Apple Silicon/Windows SMART notes, and linked the standalone Python script directly. |
| 2026-12-14 | Initial post. |
