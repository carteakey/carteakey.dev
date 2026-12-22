# Maintaining human-writer

Read this when upgrading an upstream, recalibrating the voice table, or checking credits. Editing a post does not need it.

## Maintenance & Refresh Instructions

- **To see which upstreams have moved:** `npm run check:upstreams`. It reads `.agents/sources.yaml` (every external source these skills use, with pinned version, licence, local overrides, and rejected parts) and reports drift. It never edits anything. Bump `pinned` only after merging.

- **To check / probe the local Humanizer-12B substrate:**
  ```bash
  python3 .agents/skills/human-writer/scripts/probe_humanizer.py --check-only
  ```
  Returns exit code 0 if `http://127.0.0.1:8080` is online and ready, or exit code 2 if offline (triggering graceful fallback).

- **To refresh Part 1 (Author Calibration):**
  Run the calibration script from the repo root to re-measure recent posts against the corpus:
  ```bash
  python3 .agents/skills/human-writer/scripts/calibrate.py
  ```
  Update the baseline table and observations in Part 1 with any newly shifted metrics.
- **Periodic rule pruning:** When switching primary drafting models or running a fresh `calibrate.py` pass, test removing accumulated output-style overrides and keep only rules that still measurably change output over the model's baseline.

- **To refresh Part 2 (Humanizer Engine):**
  Check the upstream [blader/humanizer](https://github.com/blader/humanizer) repository for releases:
  ```bash
  git clone --depth 1 https://github.com/blader/humanizer.git /tmp/humanizer-up
  git -C /tmp/humanizer-up log -1 --format='%h %ad %s'
  # Compare /tmp/humanizer-up/SKILL.md with Part 2 below and merge any new patterns
  rm -rf /tmp/humanizer-up
  ```
  Diff tag to tag (`git diff v5.0.2 vX.Y.Z -- SKILL.md`) rather than reading the whole file. Do not merge any change that lets the rewrite add facts or em dashes (see the overrides at the top of Part 2).

- **To refresh Part 3 (Declauding):**
  Declauding lives in the [oaustegard/claude-skills](https://github.com/oaustegard/claude-skills) monorepo under `declauding/`, tagged `declauding-vX.Y.Z`. It is vendored pristine (MIT, `LICENSE` copied from the repo root), so replace the directory wholesale and keep local wiring in this file only:
  ```bash
  gh release list -R oaustegard/claude-skills | grep declauding | head -3
  git clone -q --depth 1 --branch declauding-vX.Y.Z https://github.com/oaustegard/claude-skills.git /tmp/cs-up
  git status --short .agents/skills/declauding   # stop if anything here is modified
  rm -rf .agents/skills/declauding && cp -R /tmp/cs-up/declauding .agents/skills/declauding && cp /tmp/cs-up/LICENSE .agents/skills/declauding/
  rm -rf /tmp/cs-up
  ```
  Then check that the entry numbers Part 3 names (43–61) and the model profile filenames still match, and bump the version in this file's description.

## Parts of declauding not used here

- **The Stop hook** (`declauding/hooks/hooks.json`). It runs `fresh_eyes.py` at the end of every session, including all the non-writing work in this repo, and it depends on `CLAUDE_PLUGIN_ROOT`, so it only fires when declauding is installed as a plugin. It is inert in this vendored copy; leave it that way.
- **Declauding's description trigger** ("load at the start of any task whose deliverable is prose"). For posts and notes, human-writer is the entry point and calls declauding as Part 3. For commit messages and PR descriptions, declauding can be used on its own.
- **Step 7 Design pass (`declauding/references/design.md`, D1–D18).** Applies only to standalone HTML pages, interactive demos, slide decks, or UI mocks, never to plain Markdown blog posts.
- **ASD-STE100 (`ste-writing`) is intentionally kept separate:** It strips personal voice on purpose, so it belongs in the global `ste-writing` skill for READMEs, CLI help, PRs, and worker reports, never on `carteakey.dev` blog prose.

## Upstream License & Attribution

Part 3 of `SKILL.md` calls [oaustegard/claude-skills `declauding`](https://github.com/oaustegard/claude-skills/tree/main/declauding) (v0.22.3, MIT, Copyright (c) 2025 Oskar Austegard), vendored unmodified with its license at `.agents/skills/declauding/LICENSE`.

Part 2 is adapted from [blader/humanizer](https://github.com/blader/humanizer) (v5.0.2, keeping the v3.1.0 no-invention rule and Part 1's zero em-dash rule), released under the MIT License:
Copyright (c) 2025 Siqi Chen. Based on Wikipedia's ["Signs of AI writing"](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) maintained by WikiProject AI Cleanup, plus signal variation findings from [El Attar et al.](https://arxiv.org/abs/2606.04177) and [Rallapalli et al.](https://aclanthology.org/2026.findings-emnlp.1375/). Full license text preserved in `.agents/skills/human-writer/LICENSE`.
