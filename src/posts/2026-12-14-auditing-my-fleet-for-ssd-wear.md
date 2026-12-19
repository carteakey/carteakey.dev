---
title: "Auditing Coding Harnesses and Desktop Apps for SSD Wear"
description: "One Antigravity session wrote 471 GiB on my Mac. How to check your own drive and find the process doing the writes."
date: 2026-12-14
updated: 2026-12-19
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
    contribution: "Task log rewrite measurements on Linux. In the comments, noobjun retested the fix on macOS with a fresh 1.5.31 process."
  - title: "OpenAI Codex CLI SSD wear issue (#28224)"
    author: "1996fanrui"
    url: "https://github.com/openai/codex/issues/28224"
    contribution: "Earlier TRACE-to-SQLite SSD wear bug that prompted my first drive audit in July 2026."
  - title: "Scrutiny (Hard Drive S.M.A.R.T Monitoring)"
    author: "Jason Kulatunga (AnalogJ)"
    url: "https://github.com/AnalogJ/scrutiny"
    contribution: "Self-hosted SMART web UI and collector used for NVMe wear reporting on Linux."
  - title: "Guys - please check your SSD wear"
    author: "r/LocalLLaMA discussion"
    url: "https://www.reddit.com/r/LocalLLaMA/comments/1ykvws2/guys_please_check_your_ssd_wear/"
    contribution: "suicidaleggroll suggested comparing SMART readings a day apart. sammcj flagged the Spotlight exclusion issue and Fauropitotto suggested scheduled alerts."
  - title: "NVMe SMART log"
    author: "libnvme contributors"
    url: "https://manpages.debian.org/testing/libnvme-dev/nvme_smart_log.2.en.html"
    contribution: "Definitions of Percentage Used and Data Units Written."
  - title: "P300 128 GB specifications"
    author: "Patriot Memory"
    url: "https://assets.website-files.com/62d484e9cff9850c9980eed5/63eb3baea4e164f38d796945_P300P128GM28_sku_sheet.pdf"
    contribution: "Endurance rating for part P300P128GM28."
  - title: "proc_pid_io(5)"
    author: "Linux man-pages project"
    url: "https://man7.org/linux/man-pages/man5/proc_pid_io.5.html"
    contribution: "What write_bytes and wchar count."
  - title: "PRAGMA synchronous"
    author: "SQLite"
    url: "https://www.sqlite.org/pragma.html#pragma_synchronous"
    contribution: "Durability trade-off when using NORMAL in WAL mode."
  - title: "VACUUM"
    author: "SQLite"
    url: "https://sqlite.org/lang_vacuum.html"
    contribution: "How SQLite reuses free pages and how much space a rebuild can require."
  - title: "Spotlight Search Privacy"
    author: "Apple"
    url: "https://support.apple.com/guide/mac-help/prevent-spotlight-searches-specific-folders-mchl1bb43b84/mac"
    contribution: "How to exclude a folder from Spotlight searches."
  - title: "smartctl(8)"
    author: "smartmontools contributors"
    url: "https://manpages.debian.org/testing/smartmontools/smartctl.8.en.html"
    contribution: "Drive discovery and SMART commands."
  - title: "View disk activity in Activity Monitor"
    author: "Apple"
    url: "https://support.apple.com/guide/activity-monitor/view-disk-activity-actmntr1005/mac"
    contribution: "Where to inspect disk activity on macOS."
  - title: "Tmpfs"
    author: "Linux kernel contributors"
    url: "https://docs.kernel.org/filesystems/tmpfs.html"
    contribution: "Swap and persistence limits for temporary filesystems."
---

First it was the [Codex CLI SQLite TRACE bug](https://github.com/openai/codex/issues/28224) back in July, and today it's [Antigravity CLI writing 287 GB in 3.5 hours](https://github.com/google-antigravity/antigravity-cli/issues/1641) for a 25 MB log. Went to check my own machines and sure enough an idle `agy` session on {% device "m1-server" %} had already written **471 GiB**.

That was the total over 46 hours. I missed the burst, so I can't tell how much of it came from rewriting that log. Figured I'd check every other harness and app I run while I was at it.

{% update "2026-12-19" %}
In [the original issue](https://github.com/google-antigravity/antigravity-cli/issues/1641), noobjun reproduced the log rewrites on macOS with 1.5.30 and saw them stop with a fresh 1.5.31 process. The updater had replaced the binary on disk while the old process was still running. Check the version in the running session's log and restart after updating.
{% endupdate %}

## Measuring writes without an agent

`df -h` looks normal while a 20 MB file gets rewritten thousands of times.

If you're wondering whether to move OpenCode to a hard drive, I'd start with [suicidaleggroll's suggestion on r/LocalLLaMA](https://www.reddit.com/r/LocalLLaMA/comments/1ykvws2/guys_please_check_your_ssd_wear/). Check the same drive twice, 24 hours apart, on a normal workday. With [smartmontools](https://manpages.debian.org/testing/smartmontools/smartctl.8.en.html) installed, these are the commands for my machines. Use `smartctl --scan` to find yours.

```bash
# Apple Silicon Mac
smartctl -a /dev/disk0

# Linux NVMe
sudo smartctl -a /dev/nvme0
```

Save both readings of **Data Units Written**. Subtract the first raw count from the second and multiply by 512,000 to get bytes written by the host. A difference of 100,000 units is 51.2 GB. If you're using the converted totals in brackets, just subtract those, though rounding can hide small changes.

My {% device "m1-server" %} went from 45.9 to 60.9 TB in 143 days, about 105 GB/day. For scale, 471 GiB is about 506 GB, nearly five days of writes at that pace. On {% device "m2-air" %} the increase was 13.1 TB over the same period, about 92 GB/day.

If the total jumps, check the Disk tab in [Activity Monitor](https://support.apple.com/guide/activity-monitor/view-disk-activity-actmntr1005/mac) on macOS or `iotop` on Linux while it's happening. On Windows, check Resource Monitor's Disk tab. A process that's already exited won't show up in a live check.

## Hardware wear across six NVMe drives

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
  title: "The 128 GB drive reported 84% used. The next highest was 14%.",
  source: "smartctl (macOS) + Scrutiny (Linux)",
  range: "2026-12-14"
} %}

Back in July I had assumed the 128 GB Patriot P300 NVMe in {% device "fx505" %} was healthy because Codex's log DB on it was small. In December it reported **84% used**, 70.64 TB written over 10,751 power-on hours, 100% available spare and zero media errors.

I originally wrote that I had 10-13 TB left. I got that wrong. [Percentage Used](https://manpages.debian.org/testing/libnvme-dev/nvme_smart_log.2.en.html) is the controller's estimate of endurance consumed. It can go past 100%. [Patriot lists 60 TBW](https://assets.website-files.com/62d484e9cff9850c9980eed5/63eb3baea4e164f38d796945_P300P128GM28_sku_sheet.pdf) for the P300P128GM28. I can't predict a failure date from either number.

That machine also runs 35 Docker containers on Btrfs. I don't have a history of per-process writes going back 10,751 hours, so I can't split those 70.64 TB between the containers, the agents and everything else.

## Harness and app disk writes

I divided each process's cumulative disk writes by its uptime. These are averages over different workloads. I left `agy` out of the chart because its 246 GiB/day would flatten everything else.

{% chart {
  type: "rank",
  data: [
    { app: "Codex daemon (Linux)", rate: 2.21, note: "4.05 GiB in 44 h · local build" },
    { app: "Hermes (Linux)", rate: 1.91, note: "5.17 GiB in 2.7 days" },
    { app: "Hermes (macOS)", rate: 1.46, note: "10.10 GiB in 6.9 days" },
    { app: "cfprefsd (macOS)", rate: 1.45, note: "10.84 GiB in 7.5 days · shared daemon" },
    { app: "Unsnooze (macOS)", rate: 0.274, note: "1.89 GiB in 6.9 days" },
    { app: "Herdr (Linux)", rate: 0.176, note: "1.34 GiB in 7.6 days" },
    { app: "OpenCode (macOS)", rate: 0.154, note: "1.06 GiB in 6.9 days · v1.19.6" },
    { app: "Claude Desktop", rate: 0.147, note: "0.50 GiB in 3.4 days" },
    { app: "Pi", rate: 0.007, note: "0.014 GiB in 46 h" },
    { app: "Orcherd", rate: 0.001, note: "0.009 GiB in 7.4 days" }
  ],
  x: "app",
  y: "rate",
  sub: "note",
  unit: "GiB/day",
  highlight: [0],
  kicker: "OS disk writes per day of process uptime",
  title: "My local Codex build wrote more per day than either Hermes instance",
  source: "macOS and Linux process counters, excluding Antigravity",
  range: "2026-12-14"
} %}

On the Mac, Codex 0.177.4 wrote only 83.5 MiB in 40 hours. Claude Code CLI, ZCode, Zed and [Orcherd](https://github.com/carteakey/orcherd) were quiet when I checked. Unsnooze on Linux wrote 1.17 GiB with a 4.56× ratio. That's a separate process from the Mac one in the chart.

### Hermes on Linux

On {% device "fx505" %}, Hermes showed 5.17 GiB of disk writes against 236 MiB of logical writes. That's a ratio of about 22.4×, but less than 2 GiB/day.

On Linux the script divides [`write_bytes` by `wchar`](https://man7.org/linux/man-pages/man5/proc_pid_io.5.html). The first counts writes attributed to the process at the storage layer. The second includes writes to pipes and sockets. Neither counter measures what the SSD writes internally to NAND. A process can rewrite a whole log every second and still have a ratio close to 1×.

Hermes polls `state.db`, `kanban.db` and `shared-state.db`. I changed these settings in `~/.hermes/config.yaml` on Linux and left the Mac on `FULL`.

```yaml
database:
  journal_mode: "wal"
  synchronous: NORMAL
  wal_autocheckpoint: 2000
  temp_store: 2
```

Without matching before and after readings, I can't say how much that saved or isolate `synchronous` as the cause. With [SQLite in WAL mode](https://www.sqlite.org/pragma.html#pragma_synchronous), `NORMAL` can lose recent commits after a power failure or system crash. Check the app's own settings. Running `PRAGMA synchronous` in a separate shell shows that connection's setting.

### OpenCode's 13.8 GB empty database

On {% device "yeti" %}, `~/.local/share/opencode/opencode.db` was 13.83 GB on a root partition with 19 GB free. I checked how many pages SQLite could reuse.

```bash
sqlite3 -readonly "$HOME/.local/share/opencode/opencode.db" \
  'PRAGMA page_count; PRAGMA freelist_count;'
```

3,512,001 of 3,540,643 pages were free (99.2%). After stopping OpenCode, I ran `PRAGMA wal_checkpoint(TRUNCATE); VACUUM;` and the file shrank to **110 MB**. On {% device "m1-server" %} it went from 187 MB to 70 MB.

That got me disk space back. It tells me nothing about how fast OpenCode was writing. SQLite can reuse those pages on its own. If you need the space, stop the app, back up the database and check free space first. [VACUUM](https://sqlite.org/lang_vacuum.html) can require up to twice the original file size in extra space.

### Muse.app hiding behind `cfprefsd`

On {% device "m2-air" %}, `cfprefsd` had written 10.84 GiB in 7.5 days. During one sample it was doing about 203 KiB/s. Nothing in the app list pointed straight at it until I checked which preferences had just changed.

```bash
find ~/Library/Preferences -name '*.plist' -mmin -2 -ls
```

Meta's Muse.app was rewriting a 620 KB preference file, `com.meta.endo.plist`, every few seconds. The 10.84 GiB belongs to the shared preferences daemon. I'd have to compare similar intervals with Muse running and closed to put a number on its share.

Spotlight's `corespotlightd` and `spotlightknowledged` together wrote 3.88 GiB in 7.6 days across the Mac. I could still find metadata for agent database files after adding `.metadata_never_index` in subdirectories. Thanks to sammcj for catching that in the Reddit thread. To exclude a folder, use [Spotlight Search Privacy](https://support.apple.com/guide/mac-help/prevent-spotlight-searches-specific-folders-mchl1bb43b84/mac). Press `Cmd+Shift+.` in the picker to show hidden folders.

## Ongoing monitoring

Five months passed between my July Codex check and noticing {% device "fx505" %} at 84%. I hooked my Linux drives into [Scrutiny](https://github.com/AnalogJ/scrutiny) on {% device "rpi" %} and scheduled the Python script's `--json` snapshots for my SQLite dashboard.

{% image_cc "./src/static/img/posts/auditing-my-fleet-for-ssd-wear-dashboard.png",
   "Dark-mode fleet SSD wear dashboard showing 5 monitored hosts, 84% used alert on fx505, 471 GiB Antigravity alert on m1, and per-drive NVMe SMART cards with TB written, GB/day, and temperature",
   "",
   "Snapshot dashboard combining Apple Silicon smartctl, Linux diskstats + Scrutiny SMART, and per-process harness write alerts." %}

For a simpler setup, schedule the SMART check once a day and alert on the change in bytes written. Pick a threshold after a few ordinary workdays. A sudden jump is a reason to check running processes even if Percentage Used hasn't moved.

For disposable builds and test databases, a RAM disk can help. Check `findmnt -T /tmp` on Linux before assuming it's in RAM. [tmpfs](https://docs.kernel.org/filesystems/tmpfs.html) can swap and its contents disappear on unmount. Keep your work and agent history on persistent storage.

## Audit your own machine

{% image_cc "./src/static/img/posts/auditing-my-fleet-for-ssd-wear-bernie.jpg",
   "Bernie Sanders meme captioned: I am once again asking you to audit your SSD wear",
   "w-1/2 mx-auto" %}

Download [`audit_ssd_wear.py`](https://github.com/carteakey/skillrex/blob/main/skills/ssd-wear-audit/scripts/audit_ssd_wear.py) and run it from the directory you saved it in. It uses the Python standard library.

```bash
python3 audit_ssd_wear.py
python3 audit_ssd_wear.py --hosts local mac-mini linux-box
```

The script runs without `sudo`. On Linux that gives you writes since boot and the processes you can read. For lifetime wear use SMART or pass `--scrutiny-url`. The Mac check uses `smartctl` on `/dev/disk0`.

If you use [agent skills](/ai/skills/ssd-wear-audit/), the [same check](https://github.com/carteakey/skillrex/blob/main/skills/ssd-wear-audit/SKILL.md) is available there too.

```bash
npx skills add carteakey/skillrex --skill ssd-wear-audit
```

### Did the fix work?

For OpenCode I could check the file size right away. For Hermes I'd run the same workload twice and compare how many bytes it wrote each time. The drive's 84% wear reading won't go down either way.

{% wide %}
| What I checked | Before | What I'd expect after | What I measured |
| :--- | :--- | :--- | :--- |
| OpenCode after `VACUUM` | 13.83 GB | Roughly 112 MB of occupied pages | 110 MB on disk |
| Hermes after the SQLite changes | 1.91 GiB/day on Linux | Fewer bytes for the same work | No matching run |
| Muse after quitting the app | 620 KB plist rewritten every few seconds | Rewrites stop and `cfprefsd` writes less | No matching run |
{% endwide %}

To check your own fix, take three readings of **Data Units Written**. Take one at the start, one after 30 minutes of normal work and one after repeating that work for another 30 minutes with the change in place. Subtract the first reading from the second, then the second from the third. If the raw count climbed by 20,000 units before and 5,000 after, that's 75% fewer writes for the same work.

My local copy of `ssd-wear-audit` (v1.3) does that comparison automatically. Check `python3 audit_ssd_wear.py --help` for the line about chaining two `--since` runs. If it's missing, use the SMART readings above. Keep the JSON files private because they can contain command-line arguments.

```bash
umask 077
python3 audit_ssd_wear.py --json > start.json
# Run the workload for 30 minutes.
python3 audit_ssd_wear.py --since start.json --json > before.json
# Change one thing and repeat the workload for 30 minutes.
python3 audit_ssd_wear.py --since before.json
```

The second interval includes the cost of the fix itself. If you just rebuilt a database, take another reading after things settle. If you restarted the app, compare the drive totals. The new process starts with fresh counters.

## Changelog

| Date | Note |
| :--- | :--- |
| 2026-12-19 | Added the 24-hour check, Antigravity retest and instructions for comparing writes before and after a change. Corrected the endurance estimate, process comparisons and SQLite advice after the Reddit discussion. |
| 2026-12-15 | Corrected macOS Spotlight exclusion guidance (`.metadata_never_index` is ignored in subdirectories on modern macOS), clarified Spotlight index writes vs. reads, added Linux `tmpfs`/Btrfs and Apple Silicon/Windows SMART notes, and linked the standalone Python script directly. |
| 2026-12-14 | Initial post. |
