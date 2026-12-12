---
title: My Backlog Now Has a Creator, a Reviewer, and a Burner
description: "A three-skill loop that finds useful work, challenges the plan, ships it, and checks whether Done is actually true."
image: /img/blog-sketches/unique/backlog-creator-reviewer-burner-stamp-trim.png
imageAlt: "Monochrome pencil sketch of a stack of ticket cards inspected with a magnifying glass, a small stove burning one card, and a checkmark on the top card"
seoDescription: "A three-skill workflow using Backlog Creator, Reviewer, and Burner to discover, verify, implement, and audit work across many repositories."
date: 2026-08-12
giscusTerm: "/blog/agents/backlog-creator-reviewer-burner/"
authored_by: ai-assisted
tags:
  - AI
  - Agents
hidden: true
draft: true
pinned: false
featured: false
---

I asked an agent to clear my backlogs. It did. Then I asked it to find more work.

Somewhere between those two prompts, I ended up with a small bureaucracy: a **Backlog Creator**, a **Backlog Reviewer**, and a **Backlog Burner**. The Creator finds useful work. The Reviewer argues with it. The Burner does the work. Then the Reviewer comes back and checks whether the Burner actually proved anything.

It sounds like process for the sake of process, but it's just three Markdown skills (`npx skills add carteakey/skillrex`) and one rule: **Done needs evidence, not just a green checkbox.**

## The first version was just “burn the backlog”

The original idea was delightfully blunt. Point an agent at a pile of repositories, find the canonical TODOs, turn the committed ones into tracker issues, rank them, and keep going until the feasible work is gone.

I called it Backlog Burner because “token furnace” sounded less responsible.

It worked surprisingly well. The Burner could read repository instructions, inspect Linear, preserve dirty worktrees, create isolated branches, delegate bounded slices, run tests, open draft pull requests, and leave genuinely external work open. That's much better than asking an agent to "work through TODO.md," which turns every half-formed idea into a product commitment.

My planning split became:

- Git is the source of truth for code.
- Repository Markdown is the source of truth for public documentation.
- Linear, or the repository's explicitly chosen tracker, is the source of truth for committed work.
- `TODO.md` is for thinking.

That last line matters. A note like “maybe support offline mode” is not the same thing as deciding to ship offline mode. The Burner should not promote every thought simply because it found a checkbox.

The problem came after the first successful burns: what should it do next?

## The Creator is not an idea generator

Backlog Creator sounds like it should sit in a room inventing features. I made it do almost the opposite.

It starts with archaeology:

- What is on the current remote default branch?
- Which pull requests are open, merged, failing, or waiting on review?
- What did the latest implementation defer explicitly?
- Which docs disagree with runtime behaviour?
- Which tests are missing around code that just changed?
- Does the tracker already contain the same objective?
- Which local files are private, dirty, generated, or simply none of its business?

Only after that does it propose work.

A failed check on an open pull request is usually not a new backlog item. It is unfinished work in that pull request. A missing browser check on an otherwise implemented feature is verification debt on the existing issue. A speculative rewrite stays in `TODO.md`. A concrete privacy defect with a bounded fix and credible test path can become committed work.

The Creator's useful output is not a giant list. It is a small packet: current remote state, existing issue matches, evidence, scope, non-goals, dependencies, verification, protected operations, and a ranked order.

The first version handed that packet directly to the Burner. After using it for real, I changed the default route:

{% image_cc "./src/static/img/diagrams/backlog-creator-reviewer-burner-loop.png", "Four-step loop: Creator, then Reviewer (pre), then Burner, then Reviewer (post), with a remediation arrow from Reviewer (post) back to Burner", "sketch-draw", "The default route. Remediation loops back to the Burner until the post-review passes." %}

The Reviewer gets first refusal.

## The Reviewer exists because green CI isn't proof

The Backlog Reviewer has two jobs.

Before implementation, it checks whether the work is worth burning at all. Is it still unsolved on `origin/main`? Is it already fixed on another branch? Is the scope bounded? Are acceptance criteria observable? Does the work require a credential, a particular machine, or permission to touch production?

After implementation, it ignores the victory speech and reads the actual remote pull-request head.

It checks the changed files, current checks, unresolved review threads, issue history, runtime evidence, visual artifacts, documentation, privacy boundaries, and the original acceptance criteria. A draft pull request can pass. An unmerged pull request can pass. A green test suite can fail the review if the risky behaviour was mocked away.

In one review batch of eleven issues, the Reviewer returned four clean passes, three conditional slice passes, and four "not complete" verdicts. Every single failure was a real gap:

| What looked green | What the Reviewer caught | What fixed it |
|---|---|---|
| Mobile CSS checks & HTTP smoke passed | A contact-sheet drawer had a 614px min-width inside a 390px viewport, clipping headings | Added a headless Chrome check across 320px/390px/desktop widths and fixed drawer shrinking |
| Snapshot workflow produced light/dark PNGs | Every snapshot was 1100px wide - narrow-window, loading, and unavailable states were never rendered | Added 620pt snapshots, deterministic cancellation tests, and inspected all 14 PNGs |
| Ephemeral Cloudflare Worker test passed | The no-KV fallback path only ran against local mocks, not a real Worker restart | Ran a real disposable Worker + R2 bucket without KV, verified cleanup, and logged proof without an empty commit |

The pattern was the same across all three: source assertions and mocks proved that *something* ran, not that the requested behaviour worked.

Two rules came out of that batch:

1. **Evidence-only remediation is valid** - if the code already works and only the runtime proof was missing, attach the proof to the PR and tracker instead of making an empty commit.
2. **Recovery isn't acceptance** - if a disposable cloud run fails its readiness window and cleans up after itself, that proves teardown works, not the feature. And never widen a timeout just to make CI green.

## The tracker has to tell the truth during the work

The Reviewer had found four issues marked Done without complete evidence. Before the Burner touched code or created cloud resources, it moved each issue back to an active state and left a comment naming the missing gate.

Only after the new evidence passed did the issues return to Done.

That sounds cosmetic until multiple agents or humans are looking at the same milestone. If an issue stays Done while somebody performs risky remediation, the tracker is lying precisely when its state matters most. It also makes failure awkward: if the browser exposes a real defect or teardown fails, there is no honest transition left to make.

The improved Reviewer now emits a remediation packet with the issue baseline, exact branch and pull request to reuse, missing evidence, allowed scope, non-goals, verification environment, protected operations, cleanup requirements, and the evidence required before Done.

The improved Burner treats that packet as a fence. It does not create a fresh issue, milestone, branch, or PR unless the packet says the work is genuinely independent.

## Yes, this burns tokens

The obvious criticism is in the name. The workflow reads a lot: repository instructions, docs, private project notes, trackers, branches, pull requests, checks, tests, artifacts, and sometimes a live service. Then another agent reads much of it again.

That's not free.

But the expensive failure isn't "the agent read the repository twice." It's "the tracker says Done, the risky path was never tested, and I find out after merging."

The loop is asymmetrical on purpose: broad discovery once, bounded implementation, adversarial verification, then narrow remediation. I still don't let it merge automatically. Draft pull requests stay the handoff point, and humans still decide when code ships.

## Try the skills

All three skills are packaged in [`carteakey/skillrex`](https://github.com/carteakey/skillrex) (see also my notes on [the skills page](/ai/skills/)):

- [`backlog-creator`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-creator/SKILL.md) - remote archaeology, deduplication, and ranked burn packets
- [`backlog-reviewer`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-reviewer/SKILL.md) - pre-implementation readiness and post-implementation evidence gates
- [`backlog-burner`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-burner/SKILL.md) - bounded execution, worktree hygiene, and draft PRs

```bash
npx skills add carteakey/skillrex --skill backlog-creator backlog-reviewer backlog-burner
```

Each one is mostly a Markdown procedure with a small reference checklist. Creator keeps half-baked ideas out of the tracker, Burner keeps work moving in isolated branches, and Reviewer refuses to trust "Done" without proof. For now, I'd rather pay the extra tokens for that argument than clean up silent regressions later.
