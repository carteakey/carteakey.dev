---
title: Backlog Creator, Reviewer, and Burner
description: A three-skill loop that discovers real backlog work, challenges the plan, ships draft PRs, and audits whether Done is actually true.
date: 2026-12-11
sourceName: skillrex
fileUrl: https://github.com/carteakey/skillrex/tree/main/skills
tags:
  - AI
  - Agents
---

Three separate Markdown skills that work best as one loop:

1. [`backlog-creator`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-creator/SKILL.md) - inspects `origin/main`, open/merged PRs, checks, and issue comments to produce a small, deduplicated burn packet (and keeps speculative ideas in `TODO.md`).
2. [`backlog-reviewer`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-reviewer/SKILL.md) - acts as a read-only gate before implementation (is it still open, bounded, and verifiable?) and after implementation (reads the remote PR head and demands runtime/visual proof proportional to risk).
3. [`backlog-burner`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-burner/SKILL.md) - reconciles the authoritative tracker, works in isolated branches/worktrees, and opens reviewed draft PRs without auto-merging.

Install all three with:

```bash
npx skills add carteakey/skillrex --skill backlog-creator backlog-reviewer backlog-burner
```

See the write-up for how the trio pairs with root `REPO-REVIEW.md` intake and unattended Orcherd/Night Shift runs, and the real gaps the Reviewer caught when CI was already green.
