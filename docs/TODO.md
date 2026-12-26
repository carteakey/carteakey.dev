# Site Improvement TODO List

## Fable site review (2026-11-12)

Tracked in GitHub Issues:

- [#156](https://github.com/carteakey/carteakey.dev/issues/156) Ready-to-do layout, consistency & accessibility fixes (B2, B3, C2–C7, A2, E1)
- [#157](https://github.com/carteakey/carteakey.dev/issues/157) Font payload optimization (D1, D4; D3 done)
- [#163](https://github.com/carteakey/carteakey.dev/issues/163) Owner decisions needed (A1, A3–A5, B1, C1, C8–C9, D2, D5–D6; C10 done)

## Back to Basics pass (2026-11-25)

Subtraction work from applying [Basics](./DESIGN_LANGUAGE.md#basics) to the codebase. The owner approved all of it on 2026-11-25, the quotes merge included. Prove parity by building before and after and diffing the normalised HTML.

- [x] Delete dead CSS in `tailwind.css`: `.gradient-border` and `gradientShift`, `.text-gradient`, `.btn-shine`, `.pulse-subtle`, `.animate-float`, plus any other keyframes with no users (`float`, `fadeIn`, `enterUp`, `kartikey-glitch-loop`: check each first). Then run a broader sweep for unused selectors. Lower the design baseline.
- [x] Replace `.divider-gradient` (one user) with a plain rule.
- [x] Make `nav-ask-blink` run once or on hover instead of forever, and respect `prefers-reduced-motion`.
- [x] Add `width`/`height` or `aspect-ratio` to template images: game heroes, film posters, Strava maps, the about image. Reserve the EthicalAds slot's height.
- [x] Make `medium-zoom` non-blocking (`base.njk`, currently no `defer`) and load it only on pages with zoomable images.
- [x] Draw the skills radar with `chartSvg()` and drop Chart.js (`components/skills-radar.njk`). **Reversed on 2026-12-16:** the owner asked for the Chart.js radar back, and it now renders as it did before the removal (2.28.2). It is the last third-party chart library on the site; if the CDN weight or the mobile label clipping ever matters more than the look, add a `radar` type to `utils/charts.mjs` and take it from the SVG side instead.
- [x] Self-host the third-party libraries that stay (medium-zoom, PhotoSwipe) in `static/js/`, like Alpine and TypeIt.
- [x] Combine the font-lab and chart-lab switchers in `base.njk` into one script, and move the other inline scripts (keyboard nav, code copy, service worker) into one deferred `site.js`.
- [x] Replace the keyboard-shortcuts overlay (`base.njk`, `.shortcuts-dialog`) with an inline section on an existing page such as `/colophon/`.
- [x] Limit PhotoSwipe to `/gallery/`, and make `/vibes/` images link straight to the full file.
- [x] Drop JetBrains Mono: the fonts folder, its `@font-face` and `--font-jetbrains-mono` (same as D3 above).
- [x] Merge `/quotes/` and `/quotations/` into one page: the wall on top, the per-author pages as a section below, with a redirect (this decides C10 above).
- [x] Mobile check at 375px of the home feed, post toys and footer scene. (No new overflow; `/quotes/` has the 5px `100vw` overflow that is already live, see C4.)
- [x] Optional: a check for template `<img>` tags without dimensions, which would make "No layout shift" an enforced line.

## Media migration & git history (2026-12-16)

Execution now lives in GitHub Issues, not here:

- **#168** — move heavy media to R2. In progress: `image-generator-battle` 28/71 uploaded.
- **carteakey/imgcart#3** — the upload `503` blocking that batch (runtime termination while AI metadata runs; no client-side workaround).
- **#196** — the single history rewrite for `src/static/img` after the migration (measured: 596 MiB → 70 MiB, 526 MB reclaimed). Keep this file free of the checklist.

Owner decisions that constrain that work:

- The published battle post `2026-05-17-battle-of-the-image-generators.md` is **frozen**. Its images move by URL swap only; do not refactor its 61 raw `<figure>` blocks into `{% gallery %}` and do not touch the design baseline.
- Order is upload → URL swap → verify in production → delete locally.

Runbook: `.agents/skills/imgcart-upload/SKILL.md` (canary test, three-failure abort, prefixes, manifest capture).

## Backlog: Battle of the Image Generators v2 (editorial)

A second, separate post, not a rewrite of `2026-05-17-battle-of-the-image-generators.md`. Same method (one prompt per capability, every model renders it, scored blind out of 10, table + per-model notes), latest models, harder prompts. Keep the original post live and untouched; link the two.

- Scope: new post under `src/posts/`, own slug and thumbnail (`sketches` skill Part A), 1–2 tags (`AI` plus `Images` if it exists in the registry).
- Models to cover (verify the exact current version and pricing against each vendor's own docs before naming them in prose — do not trust model names from memory): ChatGPT Images 2.6, Nano Banana 3, Qwen Image 2.1, plus whatever Imagen and FLUX generation is current. Models that shipped only a minor delta from the first battle can be named in a line rather than a full column.
- Prompts: reuse four of the original six (character sheet, kitchen sign, market map, no-extra-animals) so results are comparable across versions, and add two harder ones — the kind that broke models last time. Candidate axes: dense legible text in a busy scene, a strict negative constraint with a counterexample present, multi-subject counting, and consistent character across two frames.
- Media: every rendered output goes to R2 via `npm run` ImgCart upload (`carteakey/posts/image-battle-v2/<prompt>/<model>.webp`), never into git. The scoreboard is a `{% chart %}` or a markdown table, not a screenshot.
- Deliverables: prompt list, per-model score table, the winner by capability, and a short "what actually improved" note with measured deltas against the 2026-05 numbers where they exist.
- Publishing: preflight with `publish-post`, voice pass with `human-writer`, distribution copy via `cross-platform-distribution`. Needs a Notion `Publishing Pipeline` row (Idea → Outline) — no Notion access from the agent session, so add it by hand or supply an integration token.

## Backlog: trim the long posts (editorial, 2026-12-22)

Parked by the owner. The goal is smaller posts by **cutting, not rewriting**. These are suggestions from reading 15 of the longest posts; the owner picks what goes. Percentages are rough guesses. Shorter posts haven't been reviewed.

Usual fat: update boxes above the intro, the same result in the intro, chart, table and changelog, changelogs that retell the post, settings that made no difference, and other people's benchmarks copied in full.

Status on 2026-12-23: three posts handled, the rest parked. AIDAR is next because nothing blocks it. Qwen4, Strata on a 4070 and Inkling 2 Mini still have unfinished edits in the main checkout, so sort those out before trimming them.

Checklist for each post:

- [ ] The post has no unfinished edits in the main checkout.
- [ ] Lock the "before" copy: `node utils/snapshot-post.mjs <post>`.
- [ ] Cut only. Leave the opening, ending, jokes and opinions alone. Keep settings tables.
- [ ] Every number still matches its source, and no link points at a removed section.
- [ ] Set `updated` and add a newest-first `## Changelog` row if the post is live.
- [ ] Run `node utils/check-content.mjs` and `node utils/check-design.mjs`.
- [ ] Owner compares before and after (`--diff <post>`) and approves.
- [ ] Push, check the live page, then `--clear <slug>` and tick the post below.

AI-assisted posts:

- [ ] **Qwen4 35B** (~50%): top update box, Qwen's 12-row benchmark table, Loop section, draft window tests, K-quant and BF16 detail, one of the two quality tables.
- [ ] **Inkling 2 Mini** (~50%): "What early testers are running into", the section Inkling wrote about itself, published benchmarks, hardware ceiling, the Qwen3.8 asides.
- [ ] **Local LLM optimization guide** (~40%): preface, glossary, "why run locally", multi-GPU (untested here), custom engines section, and either the 20-step checklist or the TL;DR.
- [ ] **Strata on an RTX 4070**, draft (~45%): four-part update box, most of the 10-row speed table, half the 60K table.
- [ ] **Running Qwen3.8-Flash-Next**, draft (~50%): 15-row quant list, prefill table, anything the Strata post already covers.
- [x] **Strata vs llama.cpp**: trimmed 2026-12-23. Both settings tables stay (owner's call).
- [ ] **Alvidaa** (~30%): timeline, partition table, telemetry (has its own post), late launcher detail.
- [x] **Overfit inference engines**: no cuts (owner's call). Prediction update added 2026-12-23; check it again in April 2027.
- [x] **SSD wear**: light trim 2026-12-23, including the before/after table.
- [ ] **AIDAR** (~40%, next): the 26-item pattern list (keep about five), "What's coming".
- [ ] **Four phases of a builder** (~25%): the general advice in each phase; keep the owner's own projects.
- [ ] **When computers finally speak human** (~15%): "Closing Thoughts", old drafts hidden in comments.

Posts marked `human` (flag only, the owner decides):

- [ ] **gpt-oss-120b**: keep the RAM speed story; cut the pre-XMP benchmarks, the two GPU printouts and the long changelog.
- [ ] **What Obsidian shouldn't be**: makes its point about four times and uses the "fake moustache" joke twice.
- [ ] **In search of the agent IDE**: ranks the same tools in three tables, then in prose. Keep one table.

Mistakes to fix along the way:

- [ ] Alvidaa says both "over 20 models" and "16 models". Needs the owner's number.
- [ ] Qwen3-Coder-Next gives gpt-oss-120b 5.1B active parameters in the table and 13B in the text.
- [ ] Qwen3.8-Flash-Next is 125B, 176B or 180B depending on the post.

Anything that needs a rebuild rather than a cut needs the owner's own words first (`human-writer`, "Start from the story").

## Backlog: local AI hub (2026-12-23)

The hub is `/blog/local-inference/`, driven by `src/_data/folderHubs.yaml`.

- [ ] Owner's words for the three picks: when to reach for Qwen4, Inkling 2 Mini and Qwen3.8-Flash-Next. The `why` lines are from the Dec 6 note until then.
- [x] Hub speeds come from L3MS at build time. (2026-12-23)
- [ ] A sketch of its own for the hub card on the homepage. It borrows the main guide's.
- [ ] Refresh the main guide: keep choosing, memory, placement, context and troubleshooting; move or drop the rest. Check the hidden v2 draft for anything worth saving, then retire it.

## Content & Editorial Pipeline

Tracked in Notion (`carteakey.dev` → **Publishing Pipeline**), not here. Keep `docs/TODO.md` for parked site ideas and owner-decision notes; committed site engineering tasks live in GitHub Issues.

## Homelab

- [#164](https://github.com/carteakey/carteakey.dev/issues/164) Refresh the homelab service diagram in `homelabbr` (`homelab-overview.svg`).

## Page pruning (2026-11)

- [x] Fold the Reading Tracker (`/learning/`) into `/blog/` as a collection-engine `read` filter (Unread/Read + progress count), mirroring the `saved` filter. Reuse `learning-progress.js` storage (`carteakey.learningProgress.v1`) so existing progress survives; then 301 `/learning/` to `/blog/`.
- [x] Merge Reading, Watching, Listening, Games and Workouts into `/data/` (as sections, not tabs). Move markup verbatim into includes, parity-check each section, 301 old URLs to `/data/#<feed>`. Listening may stay standalone if it is too rich for a tab.

## Repo Review (2026-10-10)

Findings from the 2026-10-10 review, roughly in priority order. Promote items to GitHub Issues when committing to them.

### Site and build

- [x] [#165](https://github.com/carteakey/carteakey.dev/issues/165) Prune top-level `eleventyNavigation` surface from 23 to 8 primary sections while preserving all `/more/` slashpages (2026-12-13)
- [x] [#166](https://github.com/carteakey/carteakey.dev/issues/166) Split `eleventy.config.mjs` into plugin modules (2026-12-10, #176)
- [x] [#167](https://github.com/carteakey/carteakey.dev/issues/167) Reduce CSS weight (split `tailwind.css` into 14 partials, -16.7 kB minified) (2026-12-13)
- [#168](https://github.com/carteakey/carteakey.dev/issues/168) Move heavy media assets (JPGs, GIFs, MP4s) to Cloudflare R2
- [#188](https://github.com/carteakey/carteakey.dev/issues/188) Fix `img.carteakey.dev` Cloudflare Error 1027 rate limiting (serve R2 reads directly via custom domain, then restore `{% remote_image_cc %}` embeds)
- [x] [#169](https://github.com/carteakey/carteakey.dev/issues/169) Add unit tests (`node:test`) for publishing logic (24 tests across 9 suites wired into CI) (2026-12-13)
- [x] Refresh Lighthouse data: the monthly workflow now appends each run to `src/_data/lighthouse.json` for `/stats/`. (2026-10-17)
- [#149](https://github.com/carteakey/carteakey.dev/issues/149) Lighthouse fixes from the 2026-10-17 run
- [x] Drop WebC: `src/index.njk` is the only WebC template and uses it only for `eleventy-img`'s component. Switch to the `{% image %}` shortcode and remove `@11ty/eleventy-plugin-webc`.
- [x] Consolidate inline `<script>` blocks in `base.njk` (completed in Back to Basics pass).
- [x] Tidy docs: move one-off files (`docs/overfit-inference-*.md`, `docs/prompt.md`, `docs/instructions.md`) to `docs/history/`; fix the stale "Copilot playbook" heading in `AGENTS.md`.
- [x] Archive older years of `docs/CHANGELOG.md`: `/changelog/` now groups by month with written summaries and folds the releases, so the file stays whole. (2026-10-17)

### Footer scene

Done in 2.7.27 (now in the shared `src/static/js/halftone.js`).

- [x] Cursor swell lags: each redraw recomputes the scene, so the swell updates at the 15 fps scene rate. Cache the last coverage array in `src/static/js/footer-halftone.js` and redraw dots on `requestAnimationFrame` when the pointer moves.
- [x] With reduced motion, every `pointermove` calls `still()`, which reruns the full `scene(4.2)` (5–8 ms). Reuse the cached coverage and rAF-gate the redraw.
- [x] Read `getComputedStyle(shell).color` once in `build()` instead of every frame.
- [x] Cache clouds: `cloud()` in `src/static/js/footer-scene.js` runs ~7 octaves of fbm per sky cell per frame (up to ~400 × 100 dots on wide screens). Refresh the cloud field every few frames or shift a precomputed strip.
- [x] Phone still/canvas mismatch: the SVG still is composed at 4:1 and cropped to 5:2, while the canvas recomposes for 5:2, so the scene jumps when the canvas takes over. Build a 5:2 still and switch via `<picture>`/media, or fade the canvas in.
- [x] Add `<link rel="modulepreload">` for `footer-scene.js` (with `?v=`) so it loads in parallel with `footer-halftone.js` instead of after its top-level `await import()`.
- [x] Remove the duplicate "Foreground pines" comment and the unused `TONES.day.cloudOrb`.
- [x] Scope `cursor: crosshair` to `.footer-scene-viewport.is-live` so it does not show without JS.

## Repo Hardening (2026-09-30)

Guardrails and cleanup from the 2026-09-30 repo review. Open follow-ups stay at the bottom.

- [x] Enforce the 1-2 tag rule and Title Case across prompts, quotations, and the post template. (2026-09-30)
- [x] Add `utils/check-content.mjs` (`npm run check:content`): tag count, tag casing, explicit `date` on permanent content, and collection archetype declarations. (2026-09-30)
- [x] Declare `collectionArchetype` (index / wall / shelf / ledger) on all 38 collection pages and document the convention in `docs/DESIGN_LANGUAGE.md`. (2026-09-30)
- [x] Stop duplicating post assets into `_site/posts`: attachments now ship once under `/blog/`, and legacy `/posts/...` asset URLs redirect via `src/_redirects`. (2026-09-30)
- [x] Recompress the heavy benchmark screenshots and rename the two space-in-URL PNGs. (2026-09-30)
- [x] Lossless PNG pass over `src/static/img` with the new `npm run images:optimize` / `images:check`: 389 MB -> 241 MB. (2026-09-30)
- [x] Rename `src/skills.njk` to `src/skills-radar.njk` so the filename matches its `/skills-radar/` permalink. (2026-09-30)
- [x] Add `utils/check-version.mjs` (`npm run check:version`) so `package.json` and `versions.json` cannot drift. (2026-09-30)
- [x] Wire `utils/verify-ui.mjs` into `npm run verify`, refresh its stale view-toggle assertions, and fix the `twitter:card` regression it exposed. (2026-09-30)
- [x] Add CI: `.github/workflows/build.yml` lints, builds, and verifies on pull requests and pushes to `main` with no secrets set. (2026-09-30)
- [x] Archive completed audit docs, the resolved Nunjucks async-macro bug report, and the finished local LLM guide roadmap under `docs/history/`. (2026-09-30)
- [x] `CLAUDE.md` now points at `AGENTS.md`; its unique frontmatter reference moved to `docs/POST_FRONTMATTER.md`. (2026-09-30)
- [x] Drop dead weight: unused `@netlify/functions` dependency, `src/_archive/`, and the `utils/syndicate-note-to-x.mjs` shim. (2026-09-30)
- [x] Add Prettier with `npm run lint` / `npm run format` scoped to root config, `utils/`, `netlify/functions/`, and `src/_data/`, then run the first pass. (2026-09-30)
- [x] Fix the `package.json` author email to match `src/_data/metadata.yaml`. (2026-09-30)
- [x] Review `src/_data/cartebase/*.json`: these are cartebase warehouse exports consumed by `src/_data/cartebase.js`, not API fetches, so they stay committed snapshots rather than AssetCache modules. (2026-09-30)
- [x] Prettier scope decision: the gate stays tooling-only. A trial pass over posts, notes, snippets, and TIL flagged 73 files and did things this site does not want: Markdown tables rewritten into wide aligned grids, `*italic*` swapped for `_italic_`, and code inside fenced blocks reformatted (a sample changed `greet('Kartikey')` to `greet("Kartikey")`). Content prose stays hand-formatted. (2026-10-07)
- [x] Resolve the `/quotes/` (wall) vs `/quotations/` (index) overlap. `/quotes/` renders Quote of the Day plus the curated list from `src/_data/quotes.js`; `/quotations/` lists the 5 markdown entries in `src/quotations/`. Both are top-level nav entries (orders 7 and 9). Suggested fix: fold the Quote of the Day surface into `/quotations/`, redirect `/quotes/` to it, and keep one nav entry. Needs an owner decision on which name survives. (measured 2026-10-07; merged into `/quotes/` with 301 from `/quotations/`, 2026-11-25)
- [#168](https://github.com/carteakey/carteakey.dev/issues/168) Move the remaining heavy assets (photography JPGs, GIFs, MP4s) to Cloudflare R2 (`img.carteakey.dev`).

## Creative Features (2026-02-27)
- [x] Add a reviews section for product reviews and buying articles, prefaced by an essay on the upper-midrange buying philosophy. (2026-06-24)
- [x] `/colophon` - How this site is built (stack, philosophy, AI-assisted dev) ✅ 2026-02-28
- [x] `/now` archive timeline - reverse-chron list of past /now updates ✅ 2026-02-28
- [x] Accent color → browser URL bar (`theme-color` meta tag tracks accent) ✅ 2026-02-27
- [x] Keyboard shortcuts - `g+h/b/f/s/n` for nav, `?` for overlay ✅ 2026-02-27
- [x] Stats page - denser layout, word count, avg post length, posts-per-year chart (2026-03-23)
- [x] `/changelog` - render CHANGELOG.md as visual timeline with Netlify deploy preview URLs ✅ 2026-02-28
- [x] `/til` - Today I Learned collection (new type, integrated into feed) ✅ 2026-02-28
- [x] `/reading` - Goodreads-backed reading shelf with progress bars, cover thumbnails, and manual physical-book overrides. ✅ 2026-06-25
- [x] `/watching` - Letterboxd-synced film diary with ratings, poster thumbnails, and recent entries on `/now`. (2026-06-25)

## Parked ideas
- [ ] **Fewer distractions on posts** (parked 2026-12-25, a possible path, not approved). On the Qwen4 post the article starts about 1,100px down on desktop. Options:
  - Keep the "AI Assisted" badge at the top and move the full explanation to the end.
  - Show the primary tag once, end the breadcrumb at the section, and move "Copy as Markdown" to the end.
  - Drop the sidebar comments box and take the panel off the outline.
  - Writing rule: open with what I did and the one number that matters, then let the chart or table carry the rest.
- [x] **`enabled` flags for curated data, site-wide** (2026-10-17, done in 2.8.2)
- [#168](https://github.com/carteakey/carteakey.dev/issues/168) Move heavy existing images (photography, GIFs, big screenshots) to Cloudflare R2 (`img.carteakey.dev`)
- [#170](https://github.com/carteakey/carteakey.dev/issues/170) **Zero-import ImgCart feed transition** (`site-*` tags via `AssetCache`)
- [#171](https://github.com/carteakey/carteakey.dev/issues/171) **Parked ideas:** Authorship view in posts, interactive chooser widgets, App Defaults section, Digital garden model reference, `"Integrate Lim quote"` check

## Consolidated Backlog (2026-06-29)

This is the repository thinking space merged from `docs/TODO.md`, audit docs, testing notes, and the local LLM guide roadmap. Intentionally committed implementation work is tracked in Linear; older sections below are retained for history and context.

- [x] Second-pass cleanup: remove unused build dependencies, consolidate photo-ingestion helpers, ignore archived templates, and standardize native Node fetch usage. (2026-08-08)
- [x] Consolidate Eleventy visibility/date rules and feed text normalization so collection behavior has one source of truth. (2026-08-08)

### Immediate / Low-Hanging
- [x] Add `aria-busy` to the post upvote button and prevent duplicate in-flight clicks. (2026-06-28)
- [x] Add visible focus affordances to archive, feed, and snippets search inputs. (2026-06-28)
- [x] Add a newsletter success redirect and `/newsletter/success/` confirmation page. (2026-06-28)
- [x] Add a configurable support flow with a disabled/test state until an external support URL is chosen. (2026-07-17)
- [x] Add an automated generated-page verification checklist for easter eggs, responsive post lists, JSON-LD, Open Graph tags, Twitter cards, absolute meta URLs, and OG image existence. (2026-07-17)

### Accessibility
- [x] Add consistent `focus-visible` states to interactive elements. (2026-07-09)

### Content Discovery
- [x] Link all major content types from navigation or `/more/`: writing, snippets, TIL, reading, photos, watching, and reviews. (2026-07-03)

### Reliability / Status
- [x] Add a build-time `/status/` page for integration health and fallback visibility. (2026-06-28)
- [x] Extend `/status/` into a richer dashboard with API health, build success rate, and performance metrics. (2026-07-01)
- [x] Add lightweight error logging for data fetch and runtime failures. (2026-07-01)
- [x] Clarify `/status/` severity labels and active fallback attention items. (2026-07-03)
- [x] Fix the `upvote` function `502` that broke the view counter: shared code imported from outside `netlify/functions/` must be `.js`, not `.mjs`, because the bundler ships it with its original extension and a bundled CommonJS `require()` of an `.mjs` file resolves to an empty module. (2026-12-16)
- [x] Add a smoke test that bundles each function like Netlify does and loads it from the zip, so out-of-directory imports and CJS/ESM mismatches fail in CI instead of in production (`npm run check:functions`, wired into pre-commit and CI). (2026-12-16)
- [ ] Schedule `npm run redis:backup` (or rely on Upstash's own daily backups) and store one export off-site; nothing currently snapshots engagement data.

### Newsletter / Support
- [x] Add a sticky Subscribe button and homepage email micro-form. (2026-07-17)
- [x] Add privacy-friendly newsletter submission tracking with a Redis-backed counter and no stored email addresses. (2026-07-17)
- [x] Add a metadata-driven support link flow with a clear test state until the external URL is chosen. (2026-07-17)

### SEO / Metadata
- [x] Make opaque social previews automatic for transparent sketches, document the convention, and verify every built post's preview and dimensions. (2026-10-03)
- [x] Expand BlogPosting JSON-LD with `articleBody`, `wordCount`, and `readingTime`. (2026-07-01)
- [x] Audit and rewrite meta descriptions for 20+ posts. (2026-07-01)
- [x] Do an internal link audit across writing, projects, and snippets. (2026-07-01)
- [x] Create `/sitemap-index.xml` with separate sitemaps. (2026-07-01)
- [x] Add canonical tag logic for duplicate content. (2026-07-01)

### Performance / Monitoring
- [x] Set up sampled Core Web Vitals monitoring. (2026-07-17)
- [x] Add a monthly Lighthouse check to GitHub Actions. (2026-07-17)
- [x] Add deterministic content-versioned first-party asset URLs instead of timestamps. (2026-07-17)
- [x] Remove unused custom font files and preload the active face, reducing the font payload by 74.5%. (2026-07-17)

### Feature Backlog
- [x] Add browser-local code snippet favorites. (2026-07-17)
- [x] Add a browser-local learning progress tracker. (2026-07-17)
- [x] Add opt-in multilingual page metadata, language switching, and a Hindi proof page. (2026-07-17)
- [x] Add Notes ↔ Twitter workflow: outbound syndication (`npm run syndicate:note`) and on-demand tweet ingestion (`npm run ingest:tweet`). (2026-09-24)

### Local LLM Guide Roadmap
- [x] Run the section-by-section research/image prompt loop and record the source, licensing, and visual decisions. (2026-07-17)
- [x] Trim generic cloud/local and glossary material. (2026-07-17)
- [x] Add a shorter human reading path for OOM, slow PP, slow TG, speculative decoding, and multi-GPU. (2026-07-17)
- [x] Replace universal prescriptions with evidence labels and exact tested configurations. (2026-07-17)
- [x] Cut repeated explanations and prose that reads like generated connective tissue. (2026-07-17)
- [x] Add PP, TG, tested context, cache state, draft acceptance, llama.cpp commit, and benchmark command to each L3MS profile. (2026-07-17)
- [x] Add and validate a separate L3MS community-runs schema. (2026-07-17)
- [x] Keep community results in a separate unranked view from the local RTX 4070 ranking. (2026-07-17)

## High Priority Features

### SEO & Navigation

### Editorial Mode
- [x] Add canonical post-level editorial primitives for callouts, inline updates, definition popovers, true sidenotes, and a feature inventory for future agents. (2026-04-30)
- [x] Migrate `reading.njk` to the new shared primitive editorial type system. (2026-04-24)
- [x] Migrate `projects.njk` to the new shared primitive editorial type system. (2026-04-24)
- [x] Migrate `stats.njk` to the new shared primitive editorial type system. (2026-04-24)
- [x] Migrate remaining collection pages (e.g. `data.njk`, `cv.njk`, `workouts.njk`, `bookmarks.njk`, `quotes.njk`, `skills.njk`) off of utility stacks. (2026-04-24)
- [x] Keep annotation comments flow-safe on xl+ screens without hiding the existing Outline / "Join the Conversation" sidebars; wide-screen notes now use in-flow left/right ordering while a dedicated gutter remains a future option. (updated 2026-08-09)

### User Experience

- [x] Optimize blog post thumbnails into responsive AVIF/WebP variants instead of serving full-resolution source images. (2026-06-21)
- [x] Give desktop post rails dedicated layout columns so author and outline content remain readable, while keeping wide tables inside the article column. (2026-07-09)
- [x] Keep async thumbnail generation outside the synchronous Nunjucks feed-card macro to prevent nested/corrupted card markup. (2026-06-22)
- [x] change all email references to carteakey.dev@gmail.com (2026-01-03)
- [x] Standardize UPDATED labels to uppercase across all pages (2026-02-09)
- [x] Add search filter to blog page like snippets (2026-02-09)
- [x] Update card backgrounds to white for consistency (2026-02-09)
- [x] Add social media icon links to footer (2026-02-09)
- [x] Preserve upvotes and discussion thread continuity when post slugs are renamed (2026-03-13)
- [x] Add snippet view counts and namespaced counter tracking to avoid collisions with post slugs (2026-03-13)
- [x] Add a merge-check CLI for old/new slug engagement counters (views + upvotes) (2026-03-13)
- [x] Agent Tick folio: added latest meme assets, switched canonical URL to `/folio/agent-tick/`, and preserved legacy `/folio/ai-memes/` via redirect (2026-03-18)
- [x] GPT-OSS post: removed accidental merge conflict marker leak (`HEAD` / branch label) from published markdown (2026-03-18)
- [x] Unify collection page headers, badges, and surface/card treatments so major sections feel like one design system instead of separate mini-sites. (2026-04-22)
- [x] Push the site away from rounded app-card UI into a denser editorial/archive language with squarer shared primitives and a homepage that feels like an index of work. (2026-04-24)
- [x] Replace the ruled notebook background with textured paper, shift the typography toward a more print/editorial stack, and carry the new language through post pages. (2026-04-24)
- [x] Rename the public-facing blog section to Writing and restructure the homepage lower grid so quote/popular/featured/recent blocks read cleanly. (2026-04-24)
- [x] Finish carrying the homepage type system into the remaining support copy so the new font treatment is consistent. (2026-04-24)
- [x] Carry the same typography treatment into post support chrome like breadcrumbs, notices, outline/sidebar copy, and comment prompts. (2026-04-24)
- [x] Bring the Recent Activity block and notes pages into the same editorial type system so they stop reading like leftover UI surfaces. (2026-04-24)
- [x] Write down the new design language as an explicit style guide so later passes stop depending on implied taste and one-off instructions. (2026-04-24)
- [x] Shared collection engine and registry (`src/_data/collectionViews.yaml`) for the feed-backed index pages, with `check:collections` so every collection page's shape is recorded. (2026-10-16)
- [x] Define enforceable collection-page archetypes, make Projects a masonry wall, and give Notes stream, list, and wall views through shared controls. (2026-09-19)
- [x] Introduce reusable editorial typography primitives and use them to clean up the archive, footer mega nav, and `/now/` page in one sweep. (2026-04-24)
- [x] Rewrite the colophon around the new archive/workbench language, document the redesign history, and add a migration-process doc for future cleanup passes. (2026-04-24)
- [x] Flatten the background to off-white and make a denser, simpler editorial pass inspired by Jeremy Maluf's sparse travel page. (2026-05-16)



### Content Features
- [x] Blog post sketches now support an optional unique transparent image per post, rendered in the post header plus blog/feed thumbnails without adding boxed backgrounds. (2026-04-22)
- [x] Agent Tick folio: audit meme captions/titles and fix mismatched descriptions on some cards (2026-03-24)
- [x] Smaller fonts across the board. I find the site to be better at 90% zoom.
- [x] Add a random facts about me in the about me section. It can be a random fact from a list of facts that I can update.
- [x] Feed icon - in the more page and footer, to link to the feed page.
- [x] Quotes blogroll missing breadcrumbs		
- [x] Add a grainy texture overlay to the background to give it a more tactile, paper-like feel. 
- [x] Add all fonts available to tailwind css and remove all additional versions of the font that are not being used.
- [x] Add a link to open the Feed in the frontpage heading of Feed. Maybe a link beside the heading with an arrow icon or something.
- [x] Paginate the feed page or add a "Load more" button at the bottom. Right now it shows all posts, snippets, and mini blogs in one page which can be overwhelming.
- [x] Add a pinned or featured post section on the homepage. This can be a post that I want to highlight or that is particularly important. Current implementation doesn't work.
- [x] Apply the same card style as blogroll and bookmarks to the projects page cards and the games, and stats pages. Doesnt have to be exactly the same but similar design language. 
- [x] Remove orange accent from the subscribe button in the footer. It looks out of place. it should follow the accent color theme.
- [x] The newsletter cards in the newsletter page should follow the same card style as blogroll and bookmarks. Looks very different right now.
- [x] Pinned post still doenst WORK.
- [x] Workout page - make it card style like blogroll and bookmarks.
- [x] Vibes page - spacing between images is too much, make it denser.
- [x] Grain looks ugly, needs to be more subtle and less dotty. Maybe a noise texture instead of dots.
- [x] Feed link in homepage should be accent color themed.
- [x] remove all bg-white and use bg-gray-100 or bg-gray-50 instead. White is too harsh on the eyes.
- [x] Workout should be card style in Now as well, and be similar to the games section. 
- [x] Workout page - images getting cut off on the top and bottom. Make them fit properly.
- [x] Projects page - images look weird and witthin a white box. Make them fit properly
- [x] Newsletter - the cards have alignment issues against the icons. Fix that.
- [x] Newsletter - the links should be accent color themed.
- [x] Search - the border should be accent color themed.
- [x] Stats - the technical details should be denser.
- [x] Stats - add a joke about the data-driven part.
- [x] Games - playtime not showing up properly. Fix that.
- [x] Beautfiy quotes page but be consistent with the rest of the site.
- [x] Bloglist - add some sort of separation between the blogs. Maybe a line or you know, single row card style consistent with the rest of the site.
- [x] Move workout snippet and game snippet to the components folder.
- [x] Workouts page - workouts-snippet.njk - make it 3 latest workouts in a row on desktop view. (2025-10-12)
- [x] Now page - make games and workouts 3 columns on desktop view. Make the styling same as the main pages. (2025-10-12)
- [x] Now page - separate written updates from pulled activity and show Reading/Watching in a two-column, three-item view. (2026-07-03)
- [x] Quotes - same masonry layout as feed and gallery. (2025-10-12)
- [x] I've moved the blog to blog folder but all the old links to the posts are broken. I need to set up redirects from /post-title to /blog/post-title. (2025-10-12)
- [x] Now page - images look too big , handle them the same way as the posts. (2025-10-12)
- [x] Uses Page (2026-01-03)





- [x] There's 5 types of cards - blogroll, projects, bookmarks, feed, snippets. Projects is 3 columns based which is per design. The feed and snippets are good and similar, but blogroll and projects, bookmarks are different. Bookmarks has flashy animations, different date format, bigger cards. Blogroll is denser but different style. We should have a single card style for all of them, with minor variations if needed. The one that needs most work is bookmarks. Bookmarks count should be similar to snippets count. Same for blogroll. 






- [x] Webrings Page 
- [x] Guestbook Page
- [x] Colophon 
- [x] Footer: Reorganize into categorized grid with icons (2026-02-09)
- [x] Guestbook: Sticky-notes redesign with pastel colors and handwriting font (2026-02-09)
- [x] Projects page: Redesign cards with consistent image heights and better layout (2026-02-09)
- [x] Uses page: Text-based multi-column layout with emojis, neofetch block, retired & changelog sections (2026-02-09)
- [x] More page: Fix width shrinkage, switch to compass icon (2026-02-09)
- [x] Footer: Move theme picker below nav, compact layout (2026-02-09)


## Medium Priority

- [x] New blogpost - "How i let AI run wild on my blog - using copilot and codex" - the flow, the prompt.md and the instructions.md file.
Before: https://68d0d4ffaa909e0008c341e0--starlit-brigadeiros-b87f35.netlify.app
After: https://carteakey.dev
- [x] Add the same masonry layout to the feed on homapage as it shows up in the feed page.
- [x] Remove the dropdown navbar, keep a three ... feather icon that opens the more page.
- [x] Fix Contribution data is unavailable right now. Try checking back later.
- [x] Hide breadcrumbs on mobile view - they take up too much space and are not very useful on small screens.
- [x] Add Some padding on top and bottom of the main base view to give it some notebook feel.
- [x] Make the readable view slighty transparent with a subtle shadow and square corners. 



- [x] Add a configurable support flow with a disabled/test state until an external support URL is chosen. (2026-07-17)

### Performance & Technical
- [x] Add service worker for offline reading (2026-01-03)
- [x] Implement lazy loading for images (if not already present) (2026-03-23)
- [x] Add RSS feed enhancements (full content) (2026-01-03)
- [x] Add a build-time `/status/` page for integration health and fallback visibility. (2026-06-28)

### Interactive Features
- [x] Code snippet favorites - let visitors save useful snippets locally. (2026-07-17)
- [x] Tag filtering - Interactive tag-based post filtering (2026-01-03)

### Analytics & Insights

- [x] Learning progress tracker with browser-local state. (2026-07-17)
- [x] View count tracking (privacy-friendly) (2026-01-03)

### Content Organization
- [x] Archive page improvements (2026-03-23)
- [x] Add skip links for accessibility (2026-01-03)
- [x] Improve heading hierarchy (2026-01-03)
- [x] Add table of contents for long posts (2026-03-23)

### Future Enhancements
- [x] Dark/light mode improvements (2026-03-23)

## Maybe Later

- [x] Comment threading - Enhanced Giscus comments via Giscus/GitHub Discussions with stable thread terms. (2026-06-25)
- [x] Live typing effect - Animate the homepage topic line under the intro headline. (2026-06-25)
- [x] Custom font optimization. (2026-07-17)
- [x] Opt-in multi-language support with a Hindi proof page. (2026-07-17)
- [x] Add print styles - Better printing experience (2026-03-23)
- [x] Add JSON-LD structured data for blog posts (2026-03-23)
- [x] Popular posts widget - Most upvoted content (2026-03-23)
- [x] Blog series navigation - Group related posts with prev/next (2026-06-12)
- [x] Progressive web app features (service worker added 2026-01-03)
- [x] Advanced search with filters (2026-03-23)


## Completed TODOs
### 2025-10-11
- [x] The pinned post still doesnt work and doesnt show up on the homepage.
- [x] The grainy texture is too dotty, it needs to be more grainy and subtle. 
- [x] Change the home icon in mobile view to something better, it looks out of place.
- [x] In the blogposts, the images look too big, make them more approraite for reading. 
- [x] Centre picture on mobile view in the homepage. It is left aligned right now.
### 2025-10-05
- [x] Background - implement a subtle, non-distracting background pattern or gradient. Right now its plain background.
- [x] Footer row icons with links to social media, GitHub, email should be in a single line on small screens. STill wrapping to 2nd line on small screens.
- [x] Bookmarks page should follow the same card style as blogroll and projects. Looks very different right now.
- [x] Feed - implement masonry layout like the gallery. I discarded the previous implementation as it was buggy.
- [x] Critical CSS inlining for above-the-fold content
### 2025-10-04
- [x] In the feed, the photo format is not closing and the rest of the items are getting put into that container.
- [x] Notebook reading frame widened with square edges, taller breathing room, and a softer desktop padding cadence.
- [x] Site backdrop now leans into a gray gradient layered over the doodle pattern for a calmer desk vibe.
- [x] Long-form prose now uses the et-book family for a notebook feel while UI text stays crisp.
- [x] Sidebar cards restyled: matching backgrounds, cushioned padding, comment pointer component, and EthicalAds paused.
- [x] Feed grid upgraded to a masonry layout with auto-resizing tiles like the gallery.
- [x] Notebook reading frame now adds a desktop-only off-white surround with a matching outline card on posts.
- [x] Reserved a right-rail "Conversation space" block beside posts for future inline comments.
- [x] Notebook frame defers on mobile screens and `fullWidth` pages to stay out of the way.
- [x] Bookmarks CTA links now inherit the active accent theme instead of hard-coded amber tones.
- [x] 404 hero actions and badge now follow the accent theme with the new accent utility classes.
- [x] Added an off-white doodle backdrop outside the main reading column for a cozier feel.
- [x] Feed cards now size themselves to their content height instead of stretching to match neighbors.
- [x] "Back to Top" control now inherits the currently selected accent theme colors.
- [x] Bookmarks display each site's favicon with graceful fallbacks.
- [x] Bookmark timestamps use the same readable date format as blog posts.
- [x] Feed layout refreshed to match card styling across the site and share a reusable component.
- [x] Footer icon row now stays on a single line on small screens.
- [x] Snippets index rebuilt with card grid styling, search polish, and inline metadata chips.
- [x] Site typography tightened for higher information density.
- [x] Lighthouse metrics now sourced from `_data/lighthouse.json` and displayed dynamically on the stats page.
- [x] GitHub contribution graph integration with data-driven heatmap on projects page
- [x] Better 404 page design with helpful navigation
- [x] Bookmarks page aligned with blogroll/projects card layout
- [x] Add a "Back to Top" button on long pages floating at bottom right
- [x] Port image optimization to remaining templates using eleventy-img
- [x] A blog post outlining how i am working with copilot and codex - the flow, the prompt.md and the instructions.md file. 
- [x] Create bookmarks/reading list - Curated list of articles you recommend
- [x] Add post reactions - Beyond upvotes, add emoji reactions
- [x] Allow me to link files from the posts folder to post itself - like images, PDFs, etc. For example, if I have a post about a project, I should be able to link to the project's GitHub repo or a PDF document related to the project from within the post content. The files should be stored in the posts folder and linked using relative paths. This will help keep all related content together and make it easier to manage. e.g. gpt-oss-benchmarks folder i want to link the raw html files e.g. GPT‑OSS output (HTML): camping-gear-checklist.html not rendered in the post but linked to the file in the folder, same for .py, .yaml files etc etc. There is some implmentation in place but not working as expected.
- [x] Move completed TODO items to a separate section at the bottom of the TODO list with a date stamp of when they were completed. This will help keep the TODO list clean and focused on pending tasks while still maintaining a record of what has been accomplished.
- [x] Blogroll - increase information density
- [x] Newsletter signup - add to footer as icon
- [x] Stats page - add lighthouse score
- [x] Remove Search, Blogroll, Newsletter from nav - keep only in footer
- [x] Organize footer links better - group related links together 
- [x] Add alt text to all images - improve accessibility
- [x] Stats - Add total visitors count *maybe capture the existing count from Google Analytics* or Redis
- [x] Add gitub contributions graph to projects page
- [x] Add bookmarks/reading list - curated list of articles you recommend
- [x] Stats Page - fix days since last post bug - currently shows first post date
- [x] Drop some easter eggs in the site (fun, hidden features) using feather icons and TailwindCSS animations or anything else.
- [x] stats page - Lighthouse score should have its own section with all 4 categories (Performance, Accessibility, Best Practices, SEO).
- [x] stats page - Add total words written across all posts
- [x] Stats - Add total visitors count *maybe capture the existing count from Google Analytics* or start capturing in Redis
- [x] Stats - Meta information needs to be denser
- [x] I want a feed view of all posts, snippets, and pages in one place - like a mini RSS feed on the homepage or a separate page. 
- [x] Feed view It should allow me to post mini-blogs as well, like tweets or micro-posts - maybe use a new collection called "microposts" or "feed"? It should contain posts, snippets, and microposts in reverse chronological order. Posts and snippets should link to their respective pages, while microposts can be displayed in full.
- [x] Feed view looks ugly right now - needs better styling and layout. Maybe use a layout with a consistent design for all items. Each item should show the title, date, and description. Mini blogs should be present in full. move it below quote of the day to fit more items. Use TailwindCSS for styling and make it responsive.
- [x] We can then replace the "Recent Posts" section on the homepage with this feed view, showing the latest 5-10 items from the feed collection. This will give visitors a quick overview of all recent activity on the site in one place.
- [x] Move all markdown docs to the docs folder - apart from README.md
- [x] I'd want a logo 
- [x] Ads by EthicalAds - on the left sidebar of blog posts and snippets pages
- [x] Recent activity to be renamed to Feed
- [x] Recent activity to show photos, vibe photos, now page updates, posts, snippets, microposts and any other content in one place.
- [x] The feed cards should be similar to the blogroll, projects and stats cards, they're not white boxes.
- [x] a blog folder view - that allows me to put posts in folders like /blog/tech/, /blog/personal/, /blog/work/, etc. and have a page that lists all posts in that folder. The folder structure should be reflected in the URL as well. For example, a post in the tech folder would have a URL like /blog/tech/post-title. The blog folder view page should show all posts in that folder with their titles, dates, and excerpts. In the breadcrumb too.
- [x] Allow me to link files from the posts folder to post itself - like images, PDFs, etc. For example, if I have a post about a project, I should be able to link to the project's GitHub repo or a PDF document related to the project from within the post content. The files should be stored in the posts folder and linked using relative paths. This will help keep all related content together and make it easier to manage.
- [x] Add sitemap.xml - Already present at `/sitemap.xml`
- [x] Implement breadcrumbs - Better navigation
- [x] Add meta tags optimization (Open Graph, Twitter Cards)
- [x] Add JSON-LD structured data for blog posts
- [x] Add estimated reading time - User experience enhancement
- [x] Create stats page - Site statistics (Posts count, total words, visitors)
- [x] Add search functionality - Full-text search across posts and snippets
- [x] Implement related posts - Show similar posts based on tags or content
- [x] Add loading states for dynamic content
- [x] Add blogroll section - Curated list of blogs you recommend
- [x] Newsletter signup - Simple email collection via Netlify Forms

- [ ] Personal site inspirations series: structured site deconstructions live in Forge (`carteakey.dev — site inspirations index`, first entry `carteakey.dev — inspiration vipul.xyz`).

## Completed Features ✅
- [x] Upvote system
- [x] Dark mode toggle
- [x] Accent color theme switcher  
- [x] Responsive design with Tailwind CSS
- [x] Syntax highlighting with PrismJS
- [x] Comments with Giscus
- [x] RSS feed
- [x] SEO-friendly URLs
- [x] Navigation with Eleventy Navigation
- [x] Image optimization (partial)

---

**Next Up: Content Polish & New Pages** 🎨
- [x] Sync Goodreads shelves into `/reading` and `/now` while preserving manual books, notes, and Kindle progress overrides; archive the outgoing `/now` page before every refresh. (2026-06-24)

**agentcart (`/ask/`)** — see `docs/AGENTCART.md`
- [ ] Switch it on: follow the go-live checklist in `docs/AGENTCART.md` (tunnel, Netlify env vars, NVIDIA model id, redeploy, smoke test). Until then the page says the cart is unplugged.
- [ ] Confirm whether Netlify caps the total length of a streamed edge response under real traffic.
- [ ] Local hop can evict whatever model is loaded on llama-swap. Check running models first, or pin the model in a group.
- [ ] Idea: hero prompt line (`> ask agentcart anything_`) that opens `/ask/?q=`.
- [ ] Idea: opt-in `ask-notes/` folder of behind-the-scenes notes (public-but-unlisted, since anything indexed can be quoted back).
- [ ] Retrieval: consider embeddings (embeddinggemma on L3MS at build time) if BM25 misses too often.
