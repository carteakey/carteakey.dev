---
title: My Coding Agents Now Have a Review Board and a Night Shift
description: "How I turn repo reviews into verified PRs with an adversarial backlog loop and an unattended Night Shift."
image: /img/blog-sketches/unique/backlog-creator-reviewer-burner-stamp-trim.png
imageAlt: "Monochrome pencil sketch of a stack of ticket cards inspected with a magnifying glass, a small stove burning one card, and a checkmark on the top card"
seoDescription: "Inside my agent development pipeline: repo reviews, Backlog Creator and Reviewer, interactive Burner, and unattended Night Shift on Orcherd."
date: 2026-08-12
updated: 2026-12-15
giscusTerm: "/blog/agents/backlog-creator-reviewer-burner/"
authored_by: ai-assisted
tags:
  - AI
  - Agents
hidden: true
draft: true
pinned: false
featured: false
sources:
  - title: "l3ms serving profiles and README"
    author: carteakey
    url: https://github.com/carteakey/l3ms/pull/58
    contribution: "The reviewed commit that the README worker needed before the profiles merged."
  - title: "Orcherd issue #79"
    author: carteakey
    url: https://github.com/carteakey/orcherd/issues/79
    contribution: "The Vibe process detection bug that interrupted notifications during the shift."
---

My first Night Shift under this repo-review pipeline, on [l3ms](https://github.com/carteakey/l3ms), left **five pull requests ready for me in 42 minutes. All five failed their first review** before passing round two.

That's the whole point of the setup I've ended up with. It starts from a whole-repo review (`REPO-REVIEW.md`), feeds a three-skill backlog pipeline (**Backlog Creator**, **Backlog Reviewer**, **Backlog Burner**), and hands unattended runs through a **Night Manager** coordinator to **Night Shift** on [Orcherd](https://github.com/carteakey/orcherd). It sounds like process for the sake of process, but turning even that middle coordinator layer into a composable skill (`npx skills add carteakey/skillrex` plus Karkhana's Night Manager/Night Shift pair) means the entire loop runs on skills instead of one part driven by skills and another part stitched together from ad-hoc docs. And the whole chain follows one rule: **Done needs evidence, not just a green checkbox.**

{% image_cc "./src/static/img/diagrams/backlog-creator-reviewer-burner-night-shift.png", "Astra reviews the repo. Backlog Creator proposes issues and Backlog Reviewer checks them. I approve each issue for either interactive Burner or Night Shift on Orcherd. Post-review sends fixes back to the same executor or hands me the PR for a decision before the next cycle.", "sketch-draw sketch-tall", "One executor per issue. If the review finds a gap, the same branch gets another round." %}

## How it started: burning the backlog

The first version was delightfully blunt. Point an agent at a pile of repositories, find the canonical TODOs, turn the committed ones into tracker issues, rank them, and keep going until the feasible work is gone.

I called it Backlog Burner because "token furnace" sounded less responsible.

It worked surprisingly well. The Burner could read repository instructions, inspect Linear, preserve dirty worktrees, create isolated branches, delegate bounded slices, run tests, open draft pull requests, and leave genuinely external work open. That's much better than asking an agent to "work through TODO.md," which turns every half-formed idea into a product commitment.

My planning split became:

- Git is the source of truth for code.
- Repository Markdown is the source of truth for public documentation.
- Linear, or the repository's explicitly chosen tracker, is the source of truth for committed work.
- `TODO.md` is for thinking.

That last line matters. A note like "maybe support offline mode" isn't the same thing as deciding to ship offline mode. The Burner shouldn't promote every thought simply because it found a checkbox.

Two problems showed up as soon as the first burns succeeded: deciding what deserved work next without inventing busywork, and repeating discovery every time a batch switched from planning to execution.

## Repo reviews and a Creator that does archaeology

Whole-repo sweeps now start with Astra, the agent I use for architecture and failure-mode reviews. It saves findings at the repo root in `REPO-REVIEW.md`, recording the reviewed commit SHA and any uncommitted local edits it saw.

From there, Backlog Creator takes over. It sounds like it should sit in a room inventing features, so I made it do almost the opposite.

It starts with archaeology:

- What's on the current remote default branch?
- Which pull requests are open, merged, failing, or waiting on review?
- What did the latest implementation defer explicitly?
- Which docs disagree with runtime behaviour?
- Which tests are missing around code that just changed?
- Does the tracker already contain the same objective?
- Which local files are private, dirty, generated, or simply none of its business?

Only after that does it propose work.

A failed check on an open pull request is usually not a new backlog item; it's unfinished work in that pull request. A missing browser check on an otherwise implemented feature is verification debt on the existing issue. A speculative rewrite stays in `TODO.md`. A concrete bug or privacy defect with a bounded fix and a credible offline test path can become committed work.

The Creator's useful output isn't a giant wishlist. It's a compact packet: current remote state, existing issue matches, evidence, scope, non-goals, dependencies, verification commands, protected operations, and a ranked order.

At first, that packet went straight to the Burner. After using it for real, I put a gate in front of execution:

{% image_cc "./src/static/img/diagrams/backlog-creator-reviewer-burner-loop.png", "Four-step loop: Creator, then Reviewer (pre), then Burner, then Reviewer (post), with a remediation arrow from Reviewer (post) back to Burner", "sketch-draw", "The core loop. Remediation goes back to the same executor until post-review passes." %}

The Reviewer gets first refusal.

## The Reviewer exists because green CI isn't proof

The Backlog Reviewer has two jobs.

Before implementation, it checks whether the work is worth running at all. Is it still unsolved on `origin/main`? Is it already fixed on another branch? Is the scope bounded? Are acceptance criteria observable? Does the work require a credential, a particular machine, or permission to touch production?

After implementation, it ignores the victory speech and reads the actual remote pull-request head.

It checks changed files, current checks, unresolved review threads, issue history, runtime evidence, visual artifacts, documentation, privacy boundaries, and the original acceptance criteria. A draft pull request can pass. An unmerged pull request can pass. A green test suite can fail the review if the risky behaviour was mocked away.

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

### The tracker has to tell the truth during the work

On that eleven-issue batch, the Reviewer found four issues marked Done without complete evidence. Before any agent touched code or created cloud resources, it moved each issue back to an active state and left a comment naming the missing gate. Only after the new evidence passed did the issues return to Done.

That sounds cosmetic until multiple agents or humans are looking at the same milestone. If an issue stays Done while somebody performs risky remediation, the tracker is lying precisely when its state matters most. If the browser exposes a real defect or teardown fails, there's no honest transition left to make.

So the Reviewer emits a remediation packet with the issue baseline, exact branch and pull request to reuse, missing evidence, allowed scope, non-goals, verification environment, protected operations, cleanup requirements, and the checks required before Done. The executor treats that packet as a fence - no fresh issue, milestone, branch, or PR unless the work is genuinely independent.

## One approval table, two executors

Once the pre-implementation review clears, I get one table to approve. For each issue I can see its prerequisites, proposed builder, and delivery mode - defaulting to review PRs rather than auto-merge.

From there, each approved issue goes to exactly one executor:

- **Backlog Burner** handles interactive sessions when a backlog is messy, requires judgment mid-flight, or needs targeted repairs alongside dirty local state.
- **Night Manager** acts as the triage and arming agent between review and unattended execution: it reads `REPO-REVIEW.md`, diffs `<reviewed_sha>..origin/main` so workers never redo landed fixes, checks repo `AGENTS.md` guardrails, inspects historical `perf.jsonl` pass rates, verifies target machine toolchains and live CLI credentials (`agy`, `opencode`, `vibe`, local `pi`), allocates non-colliding shift IDs and seat names across hosts, and arms **Night Shift** on [Orcherd](https://github.com/carteakey/orcherd).
- **Night Shift** executes that armed batch unattended when checks are reproducible, giving each worker an isolated git worktree and wiring cross-family blind review before anything lands on my morning report.

Turning Night Manager from a conversational checklist in an operations doc into its own skill completes the chain cleanly: instead of half the pipeline running as Markdown skills while coordinator routing and shift arming live in scattered notes, every stage from repository archaeology to morning report becomes one composable list of skills.

I route Night Shift tickets by ambiguity, blast radius, and how easily the result can be verified offline. On `l3ms`, a small change to router reload and rollback logic could leave the model server down, so that went to Gemini Neon. Script migrations and CI wiring had repeatable offline self-tests, so Gemini Hydrogen and DeepSeek Flash via Vibe took those. Independent documentation went to local Qwen4 35B A3B running on my RTX 4070 through `pi` and `llama-swap`.

Night Shift also enforces a cross-family reviewer rule: whichever model family built the branch, a different model family reviews the diff blind and sends concrete blockers back to the original worker. Afterward, Backlog Reviewer can audit the finished batch against the remote PR heads, CI, and issue tracker.

## What happened on that `l3ms` Night Shift

A separate Gemini Neon session supervised up to two cloud builders and one local builder at a time on `l3ms`. The timings below overlap across the 42-minute run:

| Pull request | Builder -> reviewer | Min |
|---|---|---:|
| [#57 · Benchmark CI](https://github.com/carteakey/l3ms/pull/57) | DeepSeek -> Neon | 17 |
| [#58 · Serving profiles](https://github.com/carteakey/l3ms/pull/58) | Neon -> DeepSeek | 21 |
| [#59 · Reload and rollback](https://github.com/carteakey/l3ms/pull/59) | Neon -> DeepSeek | 15 |
| [#61 · README](https://github.com/carteakey/l3ms/pull/61) | Local Qwen4 -> Neon | 8 |
| [#60 · Script inventory](https://github.com/carteakey/l3ms/pull/60) | Hydrogen -> DeepSeek | 21 |

The README ticket depended on the new serving profiles. DeepSeek had approved that work, but the PR was still unmerged, so a worker branching from `main` would have documented stale profiles. Night Shift branched the README off the reviewed commit on [PR #58](https://github.com/carteakey/l3ms/pull/58), and started the script inventory off `#57` the same way.

That cross-family review earned its keep immediately. Gemini Neon rejected Qwen4's first README pass with four blockers, including a broken section anchor link; Qwen4 fixed all four in 53 seconds and checked all 44 local anchor links. On `#57`, Neon caught DeepSeek's benchmark script overwriting an existing `EXIT` trap. Every single ticket needed two rounds, and **all five passed round two**. (Escalation to a stronger model on repeated failure is wired, though nobody triggered it here.) On the next three six-ticket shifts (`homelabbr`, `carteakey.dev`, and `cartebase`), pre-verifying briefs against `origin/main` and keeping file scopes disjoint pushed first-pass acceptance from 0% up to 67%–100%.

It wasn't spotless. Orcherd [mistook Vibe for an exited process](https://github.com/carteakey/orcherd/issues/79) because it ran under `vibe-rs`, so the supervisor had to nudge those sessions directly. The handoff report also flagged a merge conflict between the script inventory and serving profiles ahead of time, down to the two validator calls the merged file needed to keep.

All five PRs merged that evening. Both the [Rust workflow](https://github.com/carteakey/l3ms/actions/runs/49451412248) and [dashboard check](https://github.com/carteakey/l3ms/actions/runs/49451412411) were already red on `main` before the shift and stayed red after merging because pre-existing Clippy lints stopped CI before `cargo test` could run (Rust tests passed locally on every branch, and the moved shell checks ran green on `ubuntu-latest`).

## Yes, this burns tokens

The obvious criticism is right there in the old name. Astra inspects the repo, Creator reconciles remotes and issues, Reviewer checks readiness, a builder writes the patch, another model tries to break it, and Reviewer checks the final PR heads.

Across eight Orcherd sessions on that `l3ms` Night Shift, the harness logs recorded 109.4 million input tokens. Prompt caching absorbed 97.7% of them, leaving 2.48 million uncached input tokens and about 552,000 output tokens.

That's not free. But the expensive failure isn't "an agent read the repository twice." It's "the tracker says Done, the risky path was never tested, and I find out after merging."

The loop stays asymmetrical on purpose: broad discovery once, bounded implementation, adversarial review, then narrow fixes. I still don't turn on auto-merge by default. Reviewed PRs remain the handoff point, and a human still decides when code ships.

## Try the skills

The core backlog trio lives in [`carteakey/skillrex`](https://github.com/carteakey/skillrex) and on [the skills page](/ai/skills/). Alongside it in Karkhana, **Night Manager** (`night-manager`) handles multi-host triage, model routing, and shift arming, while **Night Shift** (`night-shift`) supervises unattended Orcherd execution through the morning report.

- [`backlog-creator`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-creator/SKILL.md) - remote archaeology, deduplication, and ranked burn packets
- [`backlog-reviewer`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-reviewer/SKILL.md) - pre-implementation readiness and post-implementation evidence gates
- [`backlog-burner`](https://github.com/carteakey/skillrex/blob/main/skills/backlog-burner/SKILL.md) - bounded execution, worktree hygiene, and draft PRs

```bash
npx skills add carteakey/skillrex --skill backlog-creator backlog-reviewer backlog-burner
```

Creator keeps half-baked ideas out of the tracker, Reviewer refuses to trust "Done" without proof, Night Manager translates available reviews and host state into clean armed batches, and Burner or Night Shift carries approved work across the line. Moving that coordinator step into a skill brings the whole loop under one convention. For now, I'd rather pay the extra tokens for that argument than clean up silent regressions later.

## Changelog

| Date | Note |
| --- | --- |
| 2026-12-15 | Added the Night Manager agent/skill layer that arms Night Shifts from reviews, host state, and telemetry to unify the whole pipeline as skills. |
| 2026-12-14 | Reoriented around the full repo-review to Night Shift loop and added the `l3ms` shift evidence (plus follow-up shift pass rates). |
| 2026-08-12 | Initial draft covering `backlog-creator`, `backlog-reviewer`, and `backlog-burner`. |
