---
title: "Orcherd: Coordination as a Binary, Not a Desktop App"
description: "Herding kept the team board in a GUI. Orcherd moves it into a small Rust binary any harness can call."
date: 2026-11-26
giscusTerm: "/blog/orcherd-agent-teams/"
# TODO before publishing:
# - Thumbnail is a blank transparent placeholder so the content check passes. Generate the
#   real stamp with the sketches skill (Part A), keep the filename, and update imageAlt.
# - Cross-link the Herding post once both are live (hidden: true, so the URL is not built in
#   production yet).
# - Confirm the binary size and the v0.1 status at publish time.
image: /img/blog-sketches/unique/orcherd-agent-teams-stamp-trim.png
imageAlt: Placeholder thumbnail, sketch not generated yet
authored_by: ai-assisted
tags:
  - AI
  - Agents
hidden: true
---

My Herding write-up ended with a roadmap: supervisor succession when the lead hits a quota wall, teams spanning remote machines, and workers routed by verified identity instead of local PTYs. All three are shipped now, but none of them fit the original design. Herding put the coordination layer in the desktop app; Orcherd moves it into a binary and lets the app stay a view.

Herding's board was already durable (SQLite on disk, safe from a crash or a closed window), but only panes inside that desktop app could reach it. An agent had to run on my machine, in an open window the app controlled. The state was portable, while the workers were stuck inside one desktop session.

## One binary over SQLite

Orcherd is a single Rust binary, roughly 7 MB, backed by a SQLite store. Agents call it directly from their own terminals:

```sh
orcherd inbox                    # read your assignments and gate answers
orcherd ask --question "..."     # block, then end your turn
orcherd done --result-file out.md
orcherd verdict <task> --verdict pass|fix|escalate --body-file review.md
```

Every call runs in one transaction, so the team's state survives a shell crash, a restart, or a closed window, and nothing in the protocol needs a GUI open. Herdr is still where the seats live, though it's now a workbench rather than the coordinator.

When team state lives inside an LLM's context window, a compaction event or a dead shell wipes the team's working memory. Keeping it in a store that agents call into means the worst case is that one seat has to read its brief again.

## Authority rules

The parts I got wrong the first time were about authority rather than storage:

- **The reviewer can't review its own work.** A `vicesuper` or `gauntlet` seat gets its own verdict command, and the tool enforces it instead of a prompt. Three failed rounds escalate to me instead of looping.
- **Supervisors don't build.** Same rule as Herding, now enforced by the task board instead of convention.
- **Claiming isn't assigning.** A supervisor suggests an owner and the worker atomically claims it. Two workers can't grab the same task even if they read the board at the same instant.

## Decision gates beat waiting

A worker that needs a decision runs `orcherd ask` and ends its turn. It isn't polling or burning tokens to stay warm - it's just a row in a table waiting for an answer. The supervisor replies with `orcherd reply <gate_id>`, and Orcherd wakes the worker up.

The emergency stop works the same way. `orcherd freeze --reason` interrupts seats mid-turn, blocks new spawns and claims, and notifies everyone. A bulletin post would sit unread behind whatever a busy seat is already doing.

## Per-seat worktrees without cold installs

`--worktree new-child` creates a child worktree and symlinks the bootstrap set (`.env`, `.venv`, `node_modules`) from the workspace root. Parallel builders in the same repo stop colliding on the same files, and no seat pays for a fresh dependency install or a cold Cargo target. Without those symlinks, worktrees would've been too slow to use on every task.

## Named seats instead of a cold pool

`--seat neon1` binds work to a named seat. If that seat already has a warm terminal on `herdr-core`, spawning reuses the running signed-in process and rings its doorbell when the current turn ends. The OAuth session, the model selection, and the accumulated context all survive between tasks instead of starting cold every time.

| | Claude Code agent teams | Session managers | orcherd |
| :--- | :--- | :--- | :--- |
| Agents | Claude Code only | Several CLIs, side by side | Any terminal agent, mixed in one team |
| Coordination | Shared task list and messages | You coordinate them | Task DAG, inbox, decision gates, bulletin |
| Review | Plan approval by the lead | You review diffs | A reviewer seat that cannot review its own work |
| Worktrees | Not built in | One per session | One per seat, with dependencies linked in |
| Other machines | Local only | Local only | Seats on any `hc` machine over SSH |

Mixing vendors in one team is how I handle rate limits: Opus supervises, DeepSeek through Vibe takes the builds, ZCode seats handle the grunt work, and pi on the local model picks up whatever's left when a hosted quota runs dry. When one provider rate-limits, the shape of the team doesn't change.

## Rough edges in v0.1

- **Don't poll.** Let the daemon wake you on `worker_done`, `question`, `verdict`, or `escalation`. Looping `inbox` wastes tokens and races the delivery receipt.
- **A seat can miss its doorbell.** After a minute of unread items, Orcherd escalates; `orcherd seat read <seat> --lines 40` shows why, usually a dialog or a harness that died.
- **`blocked` usually means a human is needed.** It's an OAuth or permission screen in that terminal, so spawning a second worker just hits the same screen.
- **It's v0.1.** Headless seats (`--no-ui`) and seats on remote machines are the least-travelled paths.

The Herding post stays up as the record of the version that didn't generalise past one desktop window. Orcherd keeps the primitives - durable state, an atomic board, and roles that can't self-approve - and drops the assumption that a GUI has to be open. Source is at [carteakey/orcherd](https://github.com/carteakey/orcherd).
