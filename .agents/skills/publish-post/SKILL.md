---
name: publish-post
description: >
  Preflight a carteakey.dev post (or note) before it goes live: frontmatter, thumbnail,
  changelog, voice pass with measurable before/after, fact-check against the site's own
  data, links, checks, and a visual check, then flip it from draft to published. Use
  when asked to publish, ship, finalize, review, or "get this post ready", and as the
  last step after writing or editing a post.
---

# Publish a post

**Status: draft.** A chain over skills and checks that already exist, plus a
fact-check step distilled from the problems found in the overfit-engines post
(spec mismatches, a `file://` link, unsourced claims, a bandwidth calculation that
was wrong by 5x). Run the steps in order; stop and report on any failure.

## 1. Frontmatter (see `docs/POST_FRONTMATTER.md`)

- `title`, `description`, explicit `date` (never rely on file times), `updated`
  when it changed after publishing.
- `tags`: **1 to 2**, Title Case, and reuse an existing tag. A new tag has to be
  added to the registry deliberately (`check:design`).
- `authored_by`: exactly `human`, `ai-assisted`, or `ai-generated`. Not `hybrid`.
  Ask the owner if unsure; do not guess.
- **Post thumbnails.** For a new post or replacement, check the owner's [local A/B pick](../../../docs/BLOG_SKETCH_IMAGES.md#local-ab-review) before marking Stamp complete or making the post public. If pending, show the proof. Neither calls for a fresh pair. Verify that `image`, `imageAlt` and `src/static/img/blog-sketches/unique/<slug>-stamp-trim.png` match the choice. Keep earlier picks on routine edits. Short notes are exempt.
- Visibility: `hidden: true` = private (excluded from collections, banner shows);
  `draft: true` = public and listed but flagged, never featured. Publishing means
  `draft: false` and no `hidden`. Pinning/featuring is the owner's call.
- If the post changed after first publish: a trailing `## Changelog` table,
  `| Date | Note |`, **newest first**, and `updated` equal to the newest row.

## 2. Structure and primitives (AGENTS.md rule 6)

- Only documented primitives (callout, update, define, sidenote, annotate, wide,
  analysis, gallery, chart, diagram card, `image_cc`, tables, fenced code).
  No raw HTML or utility classes in the body.
- Blockquotes only for real quoted material, not as callouts or italic asides.
- ASCII box diagrams become sketches (`sketches` skill); copyable text stays in
  fences; tables stay tables.
- Images use the shortcodes, never `![]()`. Diagrams use class `sketch-draw`.
- No `---` rules between sections and no recap "Conclusion" heading unless the
  owner wants one (they rarely use either).

## 3. Voice, Fine-Tuning & Diffing Workbench

Use the two workflows in `human-writer` (`Workflow 1: Writing, Fine-Tuning & Rewriting Practices` and `Workflow 2: Side-by-Side Diffing & Review Workflow`):

1. **Lock a "Before" snapshot before editing** so the owner can review Before vs After side-by-side in the local dev server (`?diff=split-aligned` or `?diff=word-diff`):
   ```sh
   node utils/snapshot-post.mjs <path-to-post.md>
   ```
2. **For a new or rebuilt post, check the author's input came first.** If they haven't said anything about it in their own words, stop and ask (see "Start from the story" in `human-writer`).
3. **Choose the editing mode from the table in `human-writer` (`Workflow 1`).** The first matching row wins, and a direct request from the owner comes first:
   - **Mode A — Light Fine-Tuning (Default for new posts & clean updates):** Keep raw numbers in tables, keep git SHAs/CLI flags in code blocks, eliminate AI tells (Part 2), and read it against the voice in Part 1 (**0 em dashes** is the only hard number).
   - **Mode B — Full De-Stuffing & Rewriting (For bloated `ai-assisted` / `ai-generated` posts):** Delete bullet lists that repeat benchmark tables, evict commit-hash/PR soup from narrative prose, collapse stacked `{% update %}` boxes into one, and un-backtick model/quant names in prose before polishing voice.
   - **Mode C — Human Post Proofread (`authored_by: human`):** Typo and grammar fixes only — never rewrite voice or cut sections unless explicitly requested.
   - **Mode D — Flag Only (story, project and build-log posts):** Make the allowed deletions, then hand the owner the lines that read like a model. Rewrite only if they ask.
4. **Read it for shape ("Read for the shape first" in `human-writer`), then look at the scorecard & review in browser (`Workflow 2` in `human-writer`):**
   ```sh
   node utils/snapshot-post.mjs --diff <path-to-post.md>
   ```
   Review in the browser's `[READABILITY WORKBENCH]` (`Split (Aligned)`, `Word Diff`, `After (Clean)`). Once approved by the owner, clear the local snapshot (`node utils/snapshot-post.mjs --clear <slug>` or `--clear-all`).
5. Deliberate voice stays (rare, earned swearing is not edited out), and the no-fabrication rule applies to all edits: never change a fact, and keep reproduction commands. Modes A, C and D also keep all facts and tables unless they repeat each other. Mode B may cut detail under "What may be cut" in `human-writer`; report what went.

### The cringe gate (posts and notes)

Last read before it goes out. It's a judgment call, so there's no script and no score. Read
it as a friend who knows the owner, and ask:

- **Would they say this out loud?** "Constraints are the only reason computing advances" fails.
  "I know no one reads it" passes.
- **Is it praising itself, a tool or a person harder than the facts do?** "Battletested by the
  GOAT himself", "in the purest hacker sense".
- **Is it telling everyone else what to do?** "Every technical blog should adopt this pattern."
- **Does the last line try to be a quote?** Cut it and see if anything is missing.
- **Is there anything of the owner's in it?** A model's summary of their year, or three sentences
  around someone else's link, has nothing to be cringe about and still fails.

Being earnest, silly or excited is not cringe. Neither are their own jokes, slang and typos.

**Check it isn't a bit first.** "Worth stating plainly, saying the quiet part out loud: ... the
load-bearing issue of Claude's lingo" is the owner mocking Claude in Claude's own words. If the
overdone phrasing is what the piece is making fun of, leave it. If you can't tell, ask.

Give one verdict: **pass**, **trim** (quote the exact lines to cut) or **leave it unposted**, with
a one-line reason. Cutting a line follows the mode chosen above; new wording is the owner's. On
`authored_by: human` text, only point. The owner can overrule any of it.

## 4. Fact-check

The humanizer's no-fabrication rule applies to your edits; this step catches the
author's and the model's slips.

- **Hardware and specs** must match the device sheet, which is the source of
  truth: `src/devices/yeti.md` (i5-12600K 6P+4E, RTX 4070 12 GB, 64 GB
  DDR5-5600, WD Black SN770 2 TB). Use `{% device "yeti" %}` instead of
  retyping specs. Grep sibling posts for conflicting figures.
- **Numbers**: recompute any arithmetic in the prose (the overfit post claimed
  75 GB/s / 0.77 GB = 20-22 tok/s; it is ~97). Check totals, percentages and
  speedups against the table in the same post.
- **Measured vs claimed**: a number the author did not measure is labeled as an
  estimate or attributed. Flag unsourced superlatives and invented precision
  ("48 hours", "40 engineer-years").
- **Links**: no `file://` or local paths. Check external links resolve
  (`curl -sI -m 10 -o /dev/null -w '%{http_code}' <url>`), internal links exist in
  the built output, and posts that moved have a `_redirects` entry for the old URL.
- **Names and projects** the post depends on (repos, PR numbers, model names) are
  linked or clearly marked unverified. Never invent a source.

## 5. Checks and look

```sh
npm run check:content && npm run check:design && node utils/check-version.mjs
npx eleventy --output=$SCRATCHPAD/site-test --quiet           # never over a running dev server
```

Then the `visual-check` skill on the post in light, dark, and mobile.

## 6. Flip and ship

Set `draft: false` / remove `hidden`, add the changelog row, update `docs/CHANGELOG.md` and
`versions.json`, and commit with `commit-batches`.

Then sync the **Notion Publishing Pipeline** (skip gracefully if Notion MCP is unavailable; `/notes/` stay git-direct and do not use Notion):
- Data source: `collection://1b256487-c0b4-8188-9fd3-000b79dceddd` (`carteakey.dev` → **Publishing Pipeline**).
- Find the matching row by `Repo Path` (or create one if the post started directly in git).
- Update `Stage` → `Published`, `Published Date` → frontmatter `date`, `Live URL` → canonical `https://carteakey.dev/blog/...`, `Authorship`, `Tags` (1–2 canonical tags), and `Preflight` (`Stamp`, `Voice Pass`, `Fact-Check`, `Visual Check`).

After it is live, offer the syndication skills (`cross-platform-distribution` for blog posts,
`notes-twitter-sync` for notes) and the newsletter picks it up in the Friday digest.

## Report

List each step as done, skipped (why), or failed, with the specific findings
(fixed vs left for the owner).
