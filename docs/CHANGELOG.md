# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.37.0] - 2027-01-02
### Added
- `/data/#reading` is a bookshelf. Books I have read or want to read stand on planks as spines, and a toggle turns them face out. What I am reading now faces out as one-bit prints that fill with cobalt as I go.
- `npm run ink:covers` turns covers into those prints: every synced book that lacks one, or a single book from a file or URL.
### Changed
- 32 more books on the reading shelf, added by hand.
- A hand-added book and the same book from Goodreads no longer show twice when the editions differ, and a want-to-read entry leaves the shelf once Goodreads says it was started. A hidden book stays off every shelf.
### Fixed
- `/models/nemochonk-95b-shootout/`: link back to the published NemoChonk bring-up post while the engine shootout draft is still hidden, fixing the broken local link check.

## [2.36.1] - 2026-12-31
### Changed
- *Dune: Part Three* review (`/reviews/dune-part-three/`): a second weak point on how young Paul and Chani still look, a paragraph on Timothée Chalamet's Paul, a section on the sound and the score, and an open question about the voice he hears. The wait to see Paul now says it's the older Paul.

## [2.36.0] - 2026-12-31
### Changed
- Links that stand alone ("All projects", "Full reading shelf", "How they compare") are handwritten, with a pen-drawn arrow. Links in sentences, lists and tables are unchanged.
- Titles on cards and project tiles are in Fraunces, like the section headings. List rows stay in Iosevka Aile.
- `/data/`: the top artist and most-visited domain are white on a solid blue panel, with their source.
### Fixed
- `/data/`: the grey labels on those panels had too little contrast.

## [2.35.1] - 2026-12-31
### Added
- Post: *2026 in review, and some favorites* (`/blog/2026-in-review/`).

### Changed
- Refreshed the 2026 wrap card data: commits and posts to December 30, favorites settled, a new card for games, music from the full year, and a dot map of places (the new `map` card type).

### Fixed
- Inline draft TODOs no longer reach the feed or year-in-review posts in production, even when a reminder contains inline code. Local previews show the reminders and the year-in-review header keeps its authorship badge.

## [2.35.0] - 2026-12-30
### Added
- Reviews: *Dune: Part Three Is Supposed to Make You Turn on Paul* (`/reviews/dune-part-three/`).
- Shared `.review-scorecard` post header block for `rating` and `verdict` frontmatter, with a Fraunces numeral and a 10-dot ink meter.
- Dev-only inline draft TODOs (`<!-- TODO: ... -->`) rendered as inline markers and a header checklist locally and stripped automatically in production HTML and `raw.txt`.

## [2.34.0] - 2026-12-30
### Changed
- The homepage gets denser as you scroll. Start here moves up with larger woodcuts and now opens with Notes on AI, Now shipping is a single strip of six projects, and the workbench cards have lighter frames. The intro is unchanged.
- Homepage section headings sit evenly between their rules, all at the same height.
- The colophon covers redesign #8, two columns and woodcuts, and links the manifesto.

## [2.33.1] - 2026-12-30
### Added
- [A quiet corner of the internet](https://github.com/carteakey/carteakey.dev/blob/main/MANIFESTO.md) sets out what belongs on the site and why. The contributor guide keeps the site's protected quirks intact.
- A local A/B review lets me compare two sketches for each post at feed size and pick either or ask for another pair.

### Changed
- Every post has its own black ink illustration and matching alt text. The four pairs that shared artwork now have separate covers.
- The sketch workflow keeps the same woodcut prompt and framing across posts. The custom Qwen social card gives the illustration its own column to keep it clear of the title.

## [2.33.0] - 2026-12-30
### Changed
- Handwritten notes no longer split a sentence. They sit in the right margin beside their phrase, or under the paragraph when something else is there.
- Notes stream: text at reading width with space between paragraphs, one larger picture beside it with a count of the rest, and the date links to the note. Long notes fold sooner.
- End of a post: Mark as read, upvote and Ask agentcart fit on one row. "Saved only in this browser" shows after you mark a post as read.
### Fixed
- Handwritten notes show on phones.

## [2.32.0] - 2026-12-30
### Added
- Posts and notes read in two columns on wide screens: text on the left; images, charts, tables and code on the right, beside the paragraph they belong to. They follow the scroll and fade in and out. Phones keep one column in the original order.
- Posts with 12 or more headings keep the outline beside the text wherever no graphic is, with the current section marked.
- `verify-ui` fails a new post that stacks two graphics without text between them.
- Notes: `another-day-of-hope`.
### Changed
- Posts open with the thumbnail and outline on the right, a shorter AI notice, and both tags above the title.
- An update that opens a post folds to its headline. Corrections stay open.
- The end of a post is split too: sources, author and comments on the left, series and related posts on the right.
### Removed
- The editorial layout (`theme: editorial`) and its `sidebar:` box. `docs/DESIGN_LANGUAGE.md` lists everything else the redesign cut.
### Fixed
- A post in a series no longer links the same post as both previous and next.

## [2.31.7] - 2026-12-30
### Fixed
- Comments load the site font: its URLs carry the version, so the CDN's older copies without the cross-origin header are skipped.

## [2.31.6] - 2026-12-30
### Changed
- Comments use the site's font, colours and thin borders. Signed-out readers see a sign-in button instead of an editor they can't use.
### Fixed
- Comments follow the system dark setting, not only the saved theme choice.

## [2.31.5] - 2026-12-30
### Removed
- Unreferenced and duplicate local media assets: 10 duplicate `chatgpt-manual.png` copies under `image-generator-battle/`, duplicate `photography/real/lakefront-serenity-at-sunset.jpeg`, 3 unreferenced `projects/` images (`cv.png`, `folderal.png`, `assethetic.png`), and 6 unreferenced `folio/ai-memes/` images.

## [2.31.4] - 2026-12-29
### Changed
- `ai-subscription-api-forensics`: Claude Pro corrected from 57x to 65x (95x to 115x during the holiday promotion), with one-hour cache writes at their own price.

## [2.31.3] - 2026-12-29
### Changed
- `ai-subscription-api-forensics`: added an 80x to 97x estimate for Claude Pro during the holiday promotion.
- README: shorter, with outdated claims removed.

## [2.31.2] - 2026-12-29
### Changed
- Notes: `from-a-heavy-git-history-to-walls` rewritten in plainer words, without the claim that every machine already follows the daily wallpaper.
- AIDAR post: removed the old "What's coming" roadmap.

## [2.31.1] - 2026-12-29
### Changed
- Notes: `science-is-compression` rewritten in plainer words, and `tps-over-quality` updated and its image removed.
- Notes: `ai-notes`, `begun-the-price-wars-have` and `chatgpt-three-themes` are hidden and redirect to `/notes/`.
- Notes: trimmed overdone lines from six more notes.
- `docs/POST_FRONTMATTER.md` covers hiding a note.
- Skills (`publish-post`): added the cringe gate, a last read-through for posts and notes.
- Notes stream: images are small thumbnails to the right of the text. Image-only notes keep the full-size image.

## [2.31.0] - 2026-12-29
### Added
- `check:design` fails on any template class that no stylesheet or script defines (`utils/undefined-classes.mjs`). No baseline; the 20-odd leftovers it found are removed.
- `check:design` enforces the chart rules: a title and source on post charts, one accent, no chart libraries, and no unlisted hand-drawn data charts (`utils/chart-rules.mjs`).
- `scatter` chart type, ranges on `rank`, value labels on every bar (`labelAll`), and room for 12 points in `steps`.
- `/lab/charts/` shows the new options and when a hand-drawn chart is the right call.
- `.section-title` for page section headings, and `.open-list`, `.open-panel`, `.open-cell` for unboxed structure.
### Changed
- `ai-subscription-api-forensics`: Claude Pro corrected from 122x to 57x after a Tokemon double-counting fix, plus new charts and Tokemon screenshots.
- 2026 in review: the December token count is 1.4 billion over two days, recounted after the same fix.
- `/about/`: Things I've Learned folds into Operating Heuristics, so `/CARTEAKEY.md` and `llms-full.txt` carry the full list of 15.
- `/projects/` and `/uses/`: boxes only around things you compare or click. The status key, homelab section, device list, tools and changelog are open, hairline-divided blocks.
- Larger Fraunces section headings on `/ai/`, `/stats/`, `/projects/`, `/uses/`, `/bookmarks/`, device pages and the data dashboards.
- Project status badges are neutral, and authorship and tags on `/projects/` are plain text, so the accent is left for links.
- One rule for charts: numbers use `{% chart %}`, ideas use a sketch, and a hand-drawn chart is for when the shape is the argument. The template follows it.
- Chart titles are larger and their labels grey, so the finding reads first.
- Six hand-drawn benchmark and poll charts in five older posts are now `{% chart %}`, with the same numbers.
- Phones: charts get their own narrow drawing instead of scrolling sideways. `steps` becomes one row per step.
- `/stats/`: local builds no longer count hidden pages or shift Jan 1 dates into the previous year, and "Posts per year" states its finding.
### Removed
- The `{% progression_chart %}` alias. Its five uses are now `{% chart { type: "steps" } %}`.
### Fixed
- `rank` charts accept a label in `highlight`, and line charts within one year label their months instead of showing a single year.
- `/stats/` names Google Analytics instead of claiming there are no analytics.

## [2.30.2] - 2026-12-29
### Fixed
- Tables inside a `.surface` no longer stack a second margin and border (`/ai/`, `/projects/`, integration health).
- `/ai/` tables use a shared `.ledger-table` style: words no longer split mid-word, and narrow screens scroll sideways instead of crushing the Role column.
- Defined `.meta-line` and `.editorial-title-sm`, which were used across `/devices/`, `/uses/`, `/more/` and `/bookmarks/` with no CSS behind them.
- Spacing utilities next to `.editorial-kicker` work again, so section labels no longer touch the content below.
- Phones: long inline code wraps instead of widening nine posts past the screen or printing over the next table column.
- Phones: columns no longer shrink to one letter wide (`/page-list/`, integration health, `/bookmarks/` domains, `/projects/` timeline).
- `/devices/` card paragraphs are spaced apart, small project icons are centred in their tiles, and the `/stats/` month grid skips years with no posts.

## [2.30.1] - 2026-12-29
### Added
- Stable gallery links for each L3MS profile and a daily check for faster qualified editions.

## [2.30.0] - 2026-12-29
### Added
- Six downloadable RTX 4070 model cards at /models/, linked from the local inference guides and the series table.
### Fixed
- The NemoChonk row now follows the daily IQ3_S vision profile. The guide still covers native MXFP4.

## [2.29.7] - 2026-12-29
### Added
- Adopted the MIT + No Capture License (MITNC-1.1) in LICENSE, package.json, and README.md.

## [2.29.6] - 2026-12-29
### Changed
- Homepage `Start here` now renders as a borderless 3-column hairline-divided shelf (`.home-start-shelf`), breaking up the consecutive boxed grids between `Now shipping` and `From the workbench`.
- Documented baseline alignment, CSS pixel cursor, masonry gutter, whole-image preview, flush-left stream figure, and sibling card-header rules in `docs/DESIGN_LANGUAGE.md`.

### Fixed
- Aligned `Hi, I’m` and `Kartikey.` on the same Press Start 2P size and baseline, tightened the comma spacing, and replaced the fallback-font `▌` typing cursor with an unlayered CSS pixel block matched to Press Start 2P's 7/8-em cap grid.
- Made masonry vertical gutters uniform across `/`, `/feed/`, `/quotes/`, `/projects/`, and `/guestbook/` (`2px` rows, `row-gap: 0`, `align-items: start` in `@layer utilities`, synchronous `document.fonts.ready` relayout), removing 4 inline `--feed-row-height` overrides and lowering `utils/design-baseline.json` to 464.
- Kept brief homepage note image strips uncropped for wide screenshots (`max-height: 12rem; height: auto`), aligned figures and captions flush-left inside `.feed-card-stream` (`/notes/`, `/feed/`), matched `Self-hosted` label casing on `/now/`, kept `/uses/` 5-column homelab host titles on one line, and tightened editorial drop-cap padding.

## [2.29.5] - 2026-12-29
### Added
- Published "How Much API Usage Do You Get From a $20 AI Subscription?", comparing Tokemon subscription multipliers against API list prices.

## [2.29.4] - 2026-12-29
### Added
- Published "I Thought I Hit 100k Views, Then I Filtered Out Localhost", auditing GA4 localhost inflation against Cloudflare edge logs.

## [2.29.3] - 2026-12-26
### Added
- Updated the hidden NemoChonk draft with source-verified Mistral 5 Nano specifications, published and independent benchmark context including Plotly's 38/43 Nano data-analytics result, concise attributed community reports, official GGUF and MTP packaging, current engine PR status, and license terms. Removed repetitive startup and community notes.
- Added the public Orcherd swarm screenshot to the hidden NemoChonk draft and optional intrinsic width/height arguments to `remote_image` and `remote_image_cc`, preventing layout shift while remote post images load. `test/remote-image.test.mjs` covers dimensioned and legacy calls.
- Replaced the large Mistral terminal panel with a transparent LeChat braille easter egg beside the Orcherd swarm notes, and added the same cat to the NemoChonk thumbnail. The exact Mistral Vibe frame round is attributed under Apache-2.0 in `config/licenses/`, respects reduced motion, and is covered by `test/vibe-cat.test.mjs`.

### Changed
- `utils/syndicate-to-x.mjs` only previews unless `--post` is given, for the API and for `--via-browse`. Before, it posted as soon as the X API keys were set.

### Fixed
- An interrupted X thread now resumes at the next tweet. Progress is saved per tweet in `.syndicate/` (gitignored). A tweet whose outcome is unknown, such as after a timeout, stops the run until it is settled with `--mark-posted <url>` or `--mark-not-posted`.
- X posts attach the opaque 1200 × 630 card instead of the raw transparent sketch, and hyphenated tags become whole hashtags (`#SelfHost`, not `#Self-Host`).

## [2.29.2] - 2026-12-25
### Added
- Hand-drawn scatter and line charts (`series` specs in `utils/chart-to-excalidraw.mjs`): arrow axes, open space, and labels beside the points, with an optional highlighter band. The style guide describes the look.

### Changed
- The Inkling 2 Mini decode-vs-context chart is hand-drawn on a true context scale. The old one gave every reading the same width, so 24K to 69K looked as short as 69K to 72K.
- `utils/render-excalidraw-chart.sh` finds any Firefox-based browser and closes only the one it started.

## [2.29.1] - 2026-12-25
### Added
- `theme: wrap` for year-in-review posts: no sidebar, outline, top sketch or copy button, and a wider text column, so the cards have the page to themselves. The AI badge stays at the top and its full notice moves to the end. The 2026 review uses it.

## [2.29.0] - 2026-12-25
### Added
- Added year-in-review wrap cards: `{% wrap %}` puts a 4:5 card beside its text and `{% wrap_card %}` places one on its own. Cards are drawn at build time in the halftone dots (`utils/wrap-cards.mjs`), with eight card types, three fixed paper tones and one data file a year in `src/_data/wraps/`.

## [2.28.11] - 2026-12-25
### Fixed
- Removed the model tier list's links to the hidden Gemma 4 12B guide, which the build's link check reported as broken. The post stays hidden and the model's entry stays on the board.

## [2.28.10] - 2026-12-23
### Added
- Added a browse-CLI transport to X syndication (--via-browse, --text, --reply): posts through the logged-in browser without API keys, attaches note images, supports thread replies, and writes tweet_url back into frontmatter automatically, with popup and page-drift guards.
- Added `utils/bump-version.mjs` (bumps package.json and versions.json together and scaffolds the changelog entry), the `publish-note` skill (the preflight-to-published chain for notes), and the `tokemon-shots` skill (tokemon dashboard capture recipe for note images).

### Fixed
- Fixed note image resolution in `utils/syndicate-to-x.mjs` for repo-root-relative paths (`./src/static/...`), which previously skipped every note image during syndication.
- Corrected the X handle (`@_carteakey`) throughout the `notes-twitter-sync` skill docs and documented the no-credentials browse transport.

## [2.28.9] - 2026-12-23
### Added
- Added the "Burning the Claude Holiday Bonus" note with three tokemon dashboard screenshots covering the Dec 22-23 binge: 2.35B tokens in 24 hours across 74 threads, the per-project breakdown (l3ms, tokemon, vanshavali, k-squared and others), and the subscription quota damage report.

## [2.28.8] - 2026-12-23
### Added
- Added an editable local-model board to `/folio/model-tier-list/`, covering 13 local entries and ten measured L3MS language profiles. Each tile links to its setup and benchmark sources, with vision and baseline variants grouped under their base model.
- Added dark mode to the tier-list folio. It follows the system theme initially and offers a manual light/dark toggle saved in the browser.
- Added a chat-based new-model intake questionnaire to the `update-model-list` skill. `AGENTS.md` links to those questions; no public form or worksheet was added.

### Changed
- Refreshed the December 2026 cloud model and subscription data, including API prices, and aligned the `/ai/` stack references.
- Reconciled the local board with the live L3MS feed and official model cards. Restored six earlier local entries with explicit unmeasured labels, two of which (Qwen4-27B and Qwen4-9B) remain provisional watchlist entries because official weights and specifications could not be verified. Hosted Nemotron remains a separate cloud entry.
- Made Browse MCP the default for visual checks, console checks, and interaction tests. The `visual-check` skill retains headless Firefox as the fallback.

## [2.28.7] - 2026-12-23
### Changed
- Updated the NemoChonk 95B guide for MegaChonk v2.1.0: current speeds and settings, how much free RAM it needs, and the DFlash 2 result.

## [2.28.6] - 2026-12-23
### Fixed
- The homepage and local AI hub changes shipped without a version bump, so browsers and Cloudflare kept the old stylesheet and the hub's three picks stacked up unstyled. This release gives the stylesheet a new address.

### Added
- The hub's model table links to L3MS and takes its speeds from there at build time (`src/_data/l3msSpeeds.js`).

## [2.28.5] - 2026-12-19
### Added
- Added expected and measured outcomes to the SSD wear post, with a three-snapshot check for comparing write rates after a change.

## [2.28.4] - 2026-12-19
### Fixed
- Corrected the SSD wear post's endurance estimate and per-process comparisons. Added a 24-hour SMART check, clarified SQLite trade-offs and updated the standalone audit instructions on the skill page.

## [2.28.3] - 2026-12-16
### Fixed
- `/walls/` could ship "See all 0 plates" with an empty shelf whenever the walls API failed during a build, because `src/_data/wallsArchive.js` returned an empty archive on any error and the template printed `total` unconditionally. The fetch now retries (2 attempts, 20 s each) and, when it still fails, reuses the last successful archive, so a transient outage cannot replace a page of plates with nothing. Only a build with no cached archive at all falls back, and the page then links straight to the archive instead of stating a count it never verified (`unavailable` in the data module is what drives that, so a real zero still reads as zero).

## [2.28.2] - 2026-12-16
### Fixed
- Restored the interactive skills radar at `/cv/#skills-radar`. It was replaced by `chartSvg()` small multiples (`7edc1d2`, 2026-11-25) and then by a plain comparison table (`fe2f618`, the same evening), both shipped in 2.18.0. The Chart.js radar is back as it was: five colour-coded profiles (me plus four roles), a legend that hides any series on click, and the 0-10 breakdown bars, on the same 13 axes and values. Its stylesheet moved out of the template into `src/static/css/partials/components.css`, and the legend dots and bar fills are now set through `element.style` so no `style=` attribute returns to a template and the design baseline stays put. Dark mode, the tooltips and the table's data all match the pre-removal build.

## [2.28.1] - 2026-12-16
### Changed
- Made the homepage support link read as a link: the "coffee" anchor inside `.home-dek-muted` inherited the shared content link style (gray underline on gray text), so it looked like part of the sentence. It now uses the accent colour with an accent underline that thickens on hover, scoped to the hero so other prose links keep the gray treatment.

### Added
- Published three verified guestbook notes (Linus D., Vinik, Anonymous) that had been approved in Netlify but never synced into `src/_data/guestbook.yaml`.

## [2.28.0] - 2026-12-16
### Added
- Added `npm run check:functions` (`utils/check-functions.mjs`): bundles `netlify/functions` with `@netlify/zip-it-and-ship-it`, loads every handler from its zip, and fails when a bundled `require()` cannot resolve inside the zip or points at an extension CommonJS cannot load. Wired into the pre-commit hook, `npm run check`, and CI. Verified against the pre-fix tree: it fails `upvote` with the `.mjs` require that caused the 2.27.1 outage.
- Added `test/functions-load.test.mjs`, which imports every function module and asserts a callable `handler`, for a fast in-repo signal before the bundler check runs.
- Added `npm run redis:backup` / `npm run redis:restore` (`utils/redis-backup.mjs`): exports every Upstash key over the REST API (`SCAN` + typed reads for strings, hashes, sets, lists, zsets) to a gitignored `backups/redis-<timestamp>.json`, and replays it with `--dry-run` and `--replace` support. Round-trip verified against a local REST stub.

### Changed
- Documented the Netlify function bundling constraint and the Redis key inventory in `AGENTS.md`.

## [2.27.2] - 2026-12-16
### Fixed
- Fixed `/.netlify/functions/reactions` returning `500` for any slug with no reactions yet: Upstash `HGETALL` returns `null` for a missing hash, and the `rawCounts = {}` default parameter does not cover `null`, so `createCountsObject` threw. Counts are now read with optional chaining, and the test fake returns `null` like Upstash so the regression is caught.

## [2.27.1] - 2026-12-16
### Fixed
- Fixed `/.netlify/functions/upvote` returning `502` on every request, which left the post view counter stuck on `-` and broke upvoting. The ESM refactor (#195) moved the slug helper to `config/slugs.mjs`, outside the functions directory: Netlify's bundler inlines nothing there and ships the file with its `.mjs` extension, so the generated CommonJS `require("../../config/slugs.mjs")` resolved to an empty module (or threw `ERR_REQUIRE_ESM`), making `resolveCanonicalSlug`/`getAliasCandidates` undefined at request time. Renamed the shared helper to `config/slugs.js` so the bundled copy loads as CommonJS inside the function zip while staying ESM for the Eleventy data layer.

## [2.27.0] - 2026-12-15
### Added
- Added hidden draft post `src/posts/2026-12-14-two-free-oracle-arm-servers.md` (with thumbnail) and skill-library entry `src/skill-library/oci-arm-free-tier.md`.
- Added local link verification to `utils/verify-ui.mjs`, wired `check:collections` into pre-commit, `prebuild`, and CI, and added duplicate post thumbnail detection to `utils/check-content.mjs` (#192, #193).
- Added shared pure slug/alias helper `config/slugs.mjs` with unit test coverage for `upvote` and `reactions` Netlify Functions (#195).

### Changed
- Unified Atom (`/feed.xml`) and JSON Feed (`/feed.json`) on a shared `syndicatedPosts` collection, and unified production visibility predicates across rendering, `raw.txt`, sitemaps, and CI (`ELEVENTY_ENV=production`) (#191, #194).
- Converted `netlify/functions/upvote.js` and `netlify/functions/reactions.js` to ESM exports (#195).
- Removed unused `popularPosts` collection and switched `/now/` latest post thumbnail to responsive AVIF (#190).
- Updated `js-yaml` (`5.6.0`) and `openai` (`7.72.0`) dependencies (#189).
- Reframed the hidden backlog workflow post around the review board and Night Shift, updated `src/skill-library/backlog-trio.md`, and added natural-tone writing guidance to `.agents/skills/update-now-page/SKILL.md`.

### Fixed
- Fixed `/stats/` Archive heatmap gaps: `countByYearMonth` now renders continuous years (including empty years like `2024`) and compact `<= 16`-column heatmaps span the full card width cleanly without right-side whitespace.
- Fixed `/stats/` Recent Builds showing `0% finished without errors`: scoped build warning/error counts and durations per Eleventy build in `src/_utils/statusLog.js` + `eleventy.config.mjs` (instead of counting 24h rolling events across builds), stopped treating Spotify idle (`204 No Content`) and missing credentials as build errors, and downgraded unauthenticated Goodreads RSS `404` fallback (when `GOODREADS_RSS_KEY` is unset) to `warn`.
- Fixed feed count contrast (`opacity: 1`), added H1 headings to archived `/now/` snapshots, and fixed seven broken internal links (#192, #193).
- Corrected macOS Spotlight exclusion guidance in `2026-12-14-auditing-my-fleet-for-ssd-wear.md` (removed `.metadata_never_index`, clarified Spotlight index writes vs. reads, added Linux `tmpfs`/Btrfs and Apple Silicon/Windows SMART notes, and linked `audit_ssd_wear.py` directly) and synced `src/skill-library/ssd-wear-audit.md`.

## [2.26.9] - 2026-12-14
### Added
- Added `REPO-REVIEW.md` with verified publishing issues, browser checks and a local newsletter reproduction.

## [2.26.8] - 2026-12-14
### Changed
- Updated the backlog workflow draft with an editable diagram and the first Night Shift results.

## [2.26.7] - 2026-12-14
### Changed
- Updated the missing Codex models snippet (`src/snippets/codex-missing-models-old-app-server.md`) with managed daemon package updates (`codex app-server daemon update --from-cli`) and a cache inspection example.
- Refreshed vendored writing skills (`blader/humanizer` v5.0.0, `declauding` v0.20.0) in `.agents/skills/` and `.agents/sources.yaml`.

## [2.26.6] - 2026-12-14
### Changed
- Renamed the homelab section (dropped `CasaKey`), workstation desks (`x86 Desk` and `ARM Desk`), and `/devices/yeti/` (with 301 redirects from `/devices/yeti-cachy/` and `/img/homelab/casakey-overview.svg`), updated all `/devices/` sheets, posts, and notes, and regenerated the homelab map and overview SVG.

## [2.26.5] - 2026-12-14
### Changed
- Added the macOS Spotlight exclusion recommendation (with measured `3.88 GiB` Spotlight writes on `m2-air`) to `2026-12-14-auditing-my-fleet-for-ssd-wear.md`.

## [2.26.4] - 2026-12-14
### Added
- Added the Bernie "I am once again asking you to audit your SSD wear" meme (`src/static/img/posts/auditing-my-fleet-for-ssd-wear-bernie.jpg`) to `2026-12-14-auditing-my-fleet-for-ssd-wear.md`.

## [2.26.3] - 2026-12-14
### Changed
- Refreshed the SSD wear dashboard screenshot in `2026-12-14-auditing-my-fleet-for-ssd-wear.md` (`src/static/img/posts/auditing-my-fleet-for-ssd-wear-dashboard.png`) with the cleaner zinc/tabbed `/ssd` layout.

## [2.26.2] - 2026-12-14
### Changed
- Simplified `Measuring writes without sudo` in `2026-12-14-auditing-my-fleet-for-ssd-wear.md` to lead with a real terminal output block instead of low-level OS counter prose, clarified the `agy` aside, and added `fx505` SMART/Btrfs wear context.

## [2.26.1] - 2026-12-14
### Changed
- Removed the redundant `Expanded on /now/ →` link from the homepage `Now shipping` header (`src/index.njk`), leaving `All projects →`.

## [2.26.0] - 2026-12-14
### Added
- `/devices/` directory (`src/devices.njk`, registered in `src/_data/collectionViews.yaml` with persistent Grid/List view toggle and automatic cross-reference counts) plus 6 new device entity pages (`m2-air`, `m1-server`, `fx505`, `rpi`, `steam-deck`, `m3-pro`), updated `yeti-cachy.md` storage specs/log, wired `device:` slugs in `src/_data/uses.yaml` + `/uses/` link, and removed the legacy `/devices/` redirects in `src/_redirects`.
- Published `/ai/skills/ssd-wear-audit/` (`src/skill-library/ssd-wear-audit.md`) pointing to the portable `ssd-wear-audit` skill in `carteakey/skillrex`.
- Published post `Auditing Coding Harnesses and Desktop Apps for SSD Wear` (`src/posts/2026-12-14-auditing-my-fleet-for-ssd-wear.md`) with a unique charcoal stamp thumbnail and local Cartebase SSD wear dashboard screenshot.

## [2.25.0] - 2026-12-13
### Added
- Feed filter & search upgrades (`src/feed.njk`, `collection-index.njk`, `collection-index.js`, `collections.css`, `test/collection-engine.test.mjs`): persistent desktop filters with a mobile-collapsible drawer (`<768px`, `Escape` focus return), accurate content-type facet counts across all 11 types (fixing a Nunjucks `equalto` bug), arrow-key facet navigation, zero-dependency tokenized full-text search with serialized `/feed-archive.json` loading, and `aria-live="polite"` status + clear-filters controls (#142, #145, #146).
- Progressive form-validation accessibility (`src/static/js/form-validation.js`, `.field-error` in `components.css`) wiring `aria-invalid`, dynamic `aria-describedby`, and live regions across newsletter, guestbook, `/search/`, and `/ask/`, plus reproducible static a11y auditing (`utils/check-a11y.mjs`, 0 errors/warnings across 16 primary routes + `feed-archive.json`) (#143, #141).
- Advisory `aidar` PR workflow (`.github/workflows/aidar-advisory.yml` + `utils/aidar-pr-report.mjs`) pinned to `carteakey/aidar@3fd01931` (`aidar 0.5.0`), posting a non-blocking sticky PR summary on `src/posts/**` and `src/notes/**` changes (#153).

### Changed
- Restored the compact 1-row 6-column `Now shipping` strip on `/` (`src/index.njk`, `src/static/css/partials/home.css`).
- Pruned secondary `eleventyNavigation` frontmatter from 23 to 8 primary entries across 15 templates while keeping every slashpage live and indexed in `/more/` (`siteDirectory.yaml`) (#165).

### Fixed
- Feed and image accessibility (`feed-card.njk`, `feed-collection.mjs`, `vibes.js`, `bookmarks.njk`, `base.njk`, and 3 notes): marked duplicate post-thumbnail links decorative (`aria-hidden="true"`, `tabindex="-1"`, `alt=""`), replaced filename-based `/vibes/` alt text with display titles, and added descriptive alt text on informative note images (#143).
- Pinned `css-what >= 8.1.0` in `pnpm-workspace.yaml` to clear 3 moderate build-time advisories (`pnpm audit`: 0 vulnerabilities).

## [2.24.0] - 2026-12-13
### Added
- Publishing unit tests (`test/publishing.test.mjs`, 24 `node:test` tests across 9 suites) covering visibility rules, date/archive helpers, HTML/feed normalization, tag filtering, post sorting, and featured selection, wired into `pnpm test` and CI (`.github/workflows/build.yml`) (#169).
- Reproducible WCAG 2.x AA contrast audit helper (`utils/check-contrast.mjs`) across key light/dark routes and desktop/mobile viewports (#144).

### Changed
- Split `src/static/css/tailwind.css` into 14 `@import`ed partials under `src/static/css/partials/`, scoped Tailwind v4 `@source` scanning, and trimmed unused selectors (`-16.7 kB` minified CSS) (#167).
- Tuned responsive image `srcset` steps in `config/images.mjs` (448w hero step, 640w inline step with `calc(100vw - 2rem)` mobile `sizes`, and `[240, 480, 720]` gallery steps), deferred initial post progress-bar and wide-bleed measurements with `requestAnimationFrame` to remove synchronous parse reflows, and added measured OpenType metric-matched fallback `@font-face` rules (`Iosevka Aile Fallback`, `Ioskeley Mono Fallback`) to reduce font-swap CLS (#149).
- Bumped 9 npm dependencies (`@upstash/redis`, `inquirer`, `js-yaml`, `openai`, `sharp`, `yargs`, `eleventy-plugin-feathericons`, `postcss`, `prettier`) (#187).

### Fixed
- Dark-mode and shared WCAG AA color-contrast failures across CSS tokens (`--accent-color: #8080ff` + `--accent-solid: #3333eb` in `.dark`, Vault 76 `--accent-solid`), Prism light syntax colors, view-toggle/authorship/feed/directory/post-nav/gallery labels, `github-contributions.njk`, and `about.njk` (#144).
- Formatted 3 pre-existing JS files (`utils/commit-activity.mjs`, `utils/render-excalidraw-svg.mjs`, `src/_data/strava.js`) so `pnpm run lint` passes cleanly.

## [2.23.1] - 2026-12-11
### Changed
- `/projects/` and `/` Now shipping: aligned home shipping cards with the 3-column feed card shell (`project-mark.njk`), moved the `Code` link into the top-right meta row with tighter card padding and smaller marks for higher density, added `sketch: true` (`stamp-cobalt`) support for black-ink project sketches (`alvidaa`) in dark mode, added a `Coming soon` badge to distinguish `coming_soon` items (`Eighteen Dawns`) from released `Alpha` projects, and added `year: 2020` to `ml-experiments`.
- `/now/`: paired `The sky` with a symmetric `Latest post` card (`.now-top-grid` — equal 2-column row with cobalt post sketch thumbnail matching the halftone moon), added the expanded `Now shipping` grid, added `--github` mode to `utils/commit-activity.mjs` (GraphQL `contributionsCollection`, no local clones needed), and refreshed the hand-drawn `Shipping` charts (`now-shipping-trend.png` and `now-shipping-repos.png`) via Excalidraw + Excalifont through December 2026.

### Fixed
- Bloodborne easter egg (`easter-eggs.js`, `halftone-scenes.js`): fixed Amygdala overlay image URLs (`/img/amygdala-{day,night}.png`, which previously 404'd under `/static/img/`) and prevented `halftone-scenes.js` from overwriting the Paleblood Moon caption at Insight ≥ 40.
- Strava workouts (`strava.js`): filtered out blank activities with zero distance and zero moving time.
- agentcart (`/api/ask` and `ask-terminal.js`): fall back to the next model hop when a reasoning model burns its token budget with zero content tokens (and raise `max_tokens` from 900 to 8192 so thinking models have headroom), skip pushing empty assistant turns to history, and prevent `isSmallTalk()` from swallowing interrogative or stopword-only follow-ups like `"what"` so `Search()` runs with prior-turn context.
- Migrated the two images relying on `img.carteakey.dev` (`qwen4-model-cards-tests.webp` and `12gb-model-cards-public.webp`) to local `{% image_cc %}` assets in `src/static/img/` while `img.carteakey.dev` is rate-limited (Cloudflare Error 1027), and removed the unused `img.carteakey.dev` preconnect from `base.njk`.

## [2.23.0] - 2026-12-10
### Added
- Machine-readable endpoints and syndication feeds (#181): `/llms.txt`, `/llms-full.txt`, `/feed.json` (JSON Feed 1.1, latest 30 posts), `/notes/feed.xml` (Atom 1.0), and `/feed.xsl` workbench browser stylesheet with `<link rel="alternate">` discovery tags.
- Full-site `/search-index.json` covering posts, notes, TILs, snippets, reviews, quotations, and enabled projects, with `/search/` refactored to lazy-load it (#180).
- Reader UX upgrades (#185): build-time `Part X of Y` and `Previous / Next in Series` links on series posts, a contextual `Ask agentcart` link in post footers (`?q=` auto-fill in `ask-terminal.js`), and a `Cmd/Ctrl+K` quick-search and slashpage palette.
- Reusable YAML-driven `{% benchmark_table %}` shortcode (`src/_data/benchmarks.yaml`, live engine/quant/VRAM filters, sortable columns, 1-click command copy, documented in `docs/BLOG_POST_FEATURES.md`) (#186).

### Changed
- `/feed.xml` capped at 30 posts (`2.08 MB -> 496 KB`), updated subtitle, and wired to `/feed.xsl`; `/feed/` renders the latest 45 items up front and loads the rest from `/feed-archive.json` (`1.49 MB -> 519 KB`) (#182).
- Unblocked `<head>` scripts/styles (`theme.js` inline `.dark` pre-paint guard + `defer`, non-blocking Prism CSS, deferred `web-vitals.js`), lazy-loaded Giscus comments via `IntersectionObserver`, and tuned post hero `srcset` widths/quality (`#149`, #184).
- Burned down `utils/design-baseline.json` from 609 to 471 violations across `feed-card.njk`, `folio/index.njk`, `newsletter.njk`, `post.njk`, `cv.njk`, `cartebase-charts.njk`, `site-status.njk`, and `search.njk` (#183, #180).
- Added `config/**/*.{js,mjs,cjs}` to Prettier `lint` and `format` scripts (#179).

## [2.22.1] - 2026-12-09
### Changed
- Homepage "Now shipping" uses the workbench feed's card shell and 1/2/3-column rhythm instead of a cramped 5-column grid, with an accent Feather icon tile per project (new `icon` field in `projects.yaml`) and the whole card as the click target.
- `/projects/` Now shipping uses the Selected projects tile (full-bleed image, compact body) in equal-height rows instead of padded boxes with inset images and ragged gaps; the title row keeps only the status badge, with authorship and the code link in a footer pinned to the bottom.
- Project statuses simplified to four maturity levels (`Alpha`, `Beta`, `Stable`, `Archived`) enforced by `check:content` across Now shipping and the wall; status badges always render, the `/projects/` legend reflects the four definitions, and the "How I got here" history list drops status badges.

## [2.22.0] - 2026-12-06
### Added
- Posts show an "X / Twitter" link in the meta row when `tweet_url` is set, like notes already did.

### Changed
- Qwen4-35B-A3B post: the one-sample comparison is replaced by the three-sample eval (agent cases with a mock, voice-rule drafts, needles, spec and open Mario builds) and its model cards.
- Mobile tables wrap: cells cap at 11rem, headers, row labels and inline code wrap, and padding is tighter, so 4-column tables stay around 600px at a 375px viewport instead of up to 1,000px (A2).
- `/search/` uses the shared page header; `/gallery/`, `/vibes/` and `/quotes/` headers line up with the nav's left edge (C6).
- 404 actions are square site buttons, and "Browse the blog" points at `/blog/` (C2).
- Removed the decorative corner circles on `/data/` cards (C3).
- Design baseline lowered to 609.

### Fixed
- Homepage and feed cards label a post's date "Updated" when it shows `updated` rather than the publish date (B2).
- Clipped note and quotation cards fade their last lines out (CSS mask) instead of cutting mid-line; the fade element had no styles (B3).
- `.wide-wrap` no longer overhangs the page by half a scrollbar on desktops with classic scrollbars (C4).
- `/stats/` publishing cadence shows a zero bar for years without posts, such as 2024 (C5).
- Wikilink chip brackets stay attached to their text when a line wraps (C7).
- Dark-mode contrast of byline kickers and figure captions raised from about 3.8:1 to 7.2:1 (E1).
- Qwen4 post's comment thread key now matches its URL.

## [2.21.1] - 2026-12-06
### Fixed
- Konami code: typed at human speed, `B` also fired the "go to Writing" shortcut and left the page before `A`. The Konami listener now runs first and claims `B` mid-code; `B` on its own still opens `/blog/`.
- Achievements respect `prefers-reduced-motion`: no falling icons, banner bounce, or Outpost 31 screen shake.

## [2.21.0] - 2026-12-06
### Added
- Achievements (`src/_data/achievements.yaml`, `src/static/js/easter-eggs.js`, `docs/EASTER_EGGS.md`): 7 Steam-style hidden achievements (Konami code, Grant Us Eyes, Vault 76 Overseer, Outpost 31, 12GB VRAM Miracle, Escaped, Nightmare Slain), Bloodborne-style Insight from unique page visits, halftone Amygdala art (`amygdala-day.png`, `amygdala-night.png`), and a ledger with a `Disable effects` toggle at `/colophon/#achievements`. Progress stays in `localStorage`.
- Footer pills for Insight and `0/7 secrets` next to `? shortcuts`; `/about/` links the ledger and makes *The Thing (1982)* the Outpost 31 trigger.
- agentcart: `/vault76` (Pip-Boy CRT mode) and `/bloodtest` commands; escaping `/vim` unlocks Escaped.
- Post: "Running Qwen4-35B-A3B on an RTX 4070".
- Note: "My 3 Best Local Models for a 12 GB GPU", with side-by-side model cards served from `img.carteakey.dev`.

### Changed
- agentcart (`netlify/edge-functions/ask.js`, `docs/AGENTCART.md`): switched the default local model from `inkling-2-mini` to `qwen4-35b-a3b` (with optional `ASK_LOCAL_MODEL` override before `LOCAL_LLM_MODEL`).
- `utils/syndicate-to-x.mjs`: attaches `remote_image` images and counts links as 23 characters, as X does.
- Note: "From a Heavy Git History to Walls" restructured into one section per service.
- `docs/TODO.md`: open review and site/build items now point at GitHub issues (#149, #156, #157, #163 to #169).

## [2.20.0] - 2026-12-03
### Added
- `/walls/` slashpage (`src/walls.njk`, `src/_data/wallsArchive.js`): a build-time shelf of public plates from walls.carteakey.dev (featured first, one per collection before repeats), collection counts, and links to the `/today/desktop` and `/today/phone` wallpaper of the day. Cached 6 hours; renders without plates if walls is unreachable. Listed on `/more/` under Logs and registered in `collectionViews.yaml`.
- Note: "From a Heavy Git History to Walls".

## [2.19.5] - 2026-12-02
### Added
- Remote R2 image routing (`img.carteakey.dev`): added `<link rel="preconnect" href="https://img.carteakey.dev" crossorigin />` in `base.njk`, remote URL + `thumb` support in `src/gallery.njk` and `/feed/` (`eleventy.config.mjs`), `remote:` entries in `src/_data/vibes.js` / `vibes-manual.yaml`, and an EXIF-stripping `upload` command (`--max-edge`, `--webp`, `--thumb-width`) in `utils/drain-imgcart-inbox.mjs`.

### Changed
- Media import skill (`.agents/skills/media-import/SKILL.md`): switched default new-media publishing across photography, vibes, AI memes, and infographics to `img.carteakey.dev` prefixes so new binaries stop growing `.git`.

## [2.19.4] - 2026-12-02
### Added
- Media capture (`utils/drain-imgcart-inbox.mjs`, `.agents/skills/media-import/SKILL.md`): added `list`, `pull` (with optional `--convert-heic`), `ack`, and `promote` commands to drain raw originals and hints from `img.carteakey.dev`'s private `_inbox/` into `inbox/` for Sortling classification.

## [2.19.3] - 2026-12-02
### Added
- Vibes (`src/_data/vibes.js`, `src/_data/vibes-manual.yaml`): added `enabled: false` override support so curated cuts stay on disk while omitted from `/vibes/` and `/feed/`, and saved the Gemini 4 Hydrogen visual audit workflow as `.agents/skills/vibe-check/SKILL.md`.
- Quotes (`src/_data/quotes.js`): migrated Arthur Schopenhauer's "The art of not reading" passage from `/vibes/` to `/quotes/` as text.

### Changed
- Vibes (`/vibes/`): disabled 15 low-vibe/text-screenshot/near-duplicate images from the initial Hydrogen audit (leaving 24 active images).

## [2.19.2] - 2026-12-02
### Fixed
- Wide tables (`.wide-wrap` in `src/static/css/tailwind.css`): removed the opaque background mat, inner vertical table margin, redundant desktop horizontal padding at `xl+`, and duplicate mobile border that created ugly blank gaps around scrollable `{% wide %}` tables.

## [2.19.1] - 2026-12-02
### Added
- Notes: published [Passing the Baton from Gemini 3.8 Flash](/notes/passing-the-baton-gemini-3-8-flash/) with Tokemon lifetime token share screenshot.
- Directory (`src/_data/siteDirectory.yaml`): created a single YAML source of truth synced between `/more/` and the footer navigation.

### Changed
- More (`/more/`): redesigned into a balanced 4-column masonry directory (`Read`, `Me`, `Logs` + `Connect`, `Site`) with Feather icons, slash paths, and descriptions below each item, synced with the 4-column footer (`src/more.njk`, `src/_includes/layouts/base.njk`, `src/static/css/tailwind.css`).

## [2.19.0] - 2026-12-02
### Added
- agentcart (`/ask/`): added `GET /api/ask` (and `?ping=1`) reporting live configured routes and `yeti-cachy` reachability/model status without consuming rate-limit quota; wired `/route` and `/doctor` to query it directly instead of printing hardcoded lines.
- agentcart (`/ask/`): added clickable starter prompt buttons under the welcome tips (`src/ask.njk`, `src/static/css/tailwind.css`) and `sessionStorage` transcript persistence across page refreshes, cleared on `/clear` (`src/static/js/ask-terminal.js`).

### Changed
- agentcart (`netlify/edge-functions/ask.js`): refreshed default OpenRouter free model fallbacks to include `openrouter/free`, `nvidia/nemotron-3.5-super-vl:free`, and `baidu/ernie-5.5-flash-preview:free`.
- Local LLM tooling: removed remaining live Ollama references across photo import scripts (`utils/photo-helpers.mjs`, `utils/add-photo.mjs`, `utils/bulk-add-photos.mjs`), `AGENTS.md`, and the `aesthetic-gallery-import` skill in favor of `LOCAL_LLM_URL`/`LOCAL_LLM_TOKEN` (`llama-swap`), and deleted stale `OLLAMA_*` env vars from Netlify.
- Reading (`src/_data/reading.js`): added optional `GOODREADS_RSS_KEY` support and a public profile fallback for `currently-reading` when unauthenticated Goodreads RSS returns 404 on a cold cache.

## [2.18.8] - 2026-12-02
### Fixed
- QOTD (`src/_data/qotd.js`): wired `LOCAL_LLM_URL`/`LOCAL_LLM_TOKEN` (`inkling-2-mini` on `yeti-cachy`) as the primary provider, replaced dead OpenRouter `:free` model slugs with `openrouter/free` and active free models (`max_tokens: 500`), added daily topic rotation and first-line sanitization, limited `Saved Lines` fallback to concise quotes (`<= 240` chars), and stopped caching fallback quotes for 24h so transient outages recover on the next build.
- Quotes (`/quotes/`): guarded `TypeIt` QOTD animation with `prefers-reduced-motion` (`src/quotes.njk`).
- Status (`src/_data/status.js`): replaced stale `ollama` (`OLLAMA_API_URL`) check with `local_llm` (`LOCAL_LLM_URL`, `LOCAL_LLM_TOKEN`).

## [2.18.7] - 2026-12-02
### Fixed
- agentcart (`/ask/`): pressing `/` outside the prompt now focuses the terminal input and opens the slash-command menu instead of navigating to `/search/` (`src/static/js/ask-terminal.js`, `src/static/js/site.js`), fixed the blur timeout race that hid the menu on quick re-focus, and updated the cold-start loading label to show the active local model name.

### Changed
- agentcart (`/ask/`): `.term` now follows the site's light and dark themes using warm paper/ink tokens in light mode and the existing obsidian palette in `.dark` (`src/static/css/tailwind.css`).

## [2.18.6] - 2026-12-01
### Fixed
- Dependencies (`pnpm-workspace.yaml`, `pnpm-lock.yaml`): pinned transitive build-time overrides `'cross-spawn@6': '^6.0.7'` (`6.0.10`, fixes Dependabot #71 / `GHSA-ghv9-86vm-4v8m` via `npm-run-all`) and `'ws@8': '^8.23.0'` (`8.23.1`, fixes `GHSA-37g9-w4hg-h9qr` via `@11ty/eleventy-dev-server` / `openai`); `pnpm audit` now reports 0 vulnerabilities.

## [2.18.5] - 2026-12-01
### Fixed
- Image shortcodes (`eleventy.config.mjs`): use a `png` fallback instead of `jpeg` for `.png` and `.webp` sources (`image`, `image_cc`, `gallery`, `diagram_card`). `medium-zoom` clones the fallback `<img>` outside `<picture>` when opening fullscreen zoom, which previously loaded the JPEG fallback and flattened transparent `.sketch-draw` diagrams onto a solid black background.

## [2.18.4] - 2026-12-01
### Added
- Reviews (`/reviews/you-can-see-everything/`): published an Excalidraw plot-map review of *You Can See Everything* with its source (`diagrams/you-can-see-everything-plot.excalidraw`) and transparent diagram asset (`src/static/img/diagrams/you-can-see-everything-plot.png`).

## [2.18.3] - 2026-11-30
### Fixed
- Feed cards (`feed-card.njk`): quotations in the homepage and `/feed/` grid views now detect overflow before clamping, add an inline "Read full quotation / Show less" toggle, and include a direct permalink to `/quotes/#<slug>`.

### Changed
- Posts (`human-writer` + `declauding` pass): de-stuffed and restructured the Inkling 2 Mini RTX 4070 guide (moved the IQ3_S + DFlash 2 shootout right after the Q4 shootout, boxed Inkling's self-written section in a callout, fixed overlapping x-axis labels on the progression chart, and clarified physical vs effective active parameters), updated the Strata RTX 4070 post with a live build-time rank chart through 76.7 tok/s, and tightened recent Orcherd, Unsloth vs GSQ, and Agentic Analytics drafts.

## [2.18.2] - 2026-11-28
### Changed
- Docs: moved internal working notes out of the public repo into the private Forge vault: closed audits, fact-checks and research logs (`docs/history/`), the 2026-11-12 site review (`docs/reviews/`), parked ideas (`docs/ideas/`) and site inspirations (`docs/inspirations/`). `docs/TODO.md` now names the Forge notes instead.

## [2.18.1] - 2026-11-28
### Changed
- agentcart (`/ask/`): switched default local model from `gemma-4-26b-qat-mtp` to `inkling-2-mini` (`netlify/edge-functions/ask.js`, `src/static/js/ask-terminal.js`) and documented the `/v1`-scoped Tailscale Funnel endpoint on `yeti-cachy`.

## [2.18.0] - 2026-11-28
### Added
- Design language: a Basics section listing what the site will not do, each line marked enforced, monitored or judgement, plus a rules-vs-guidelines note under Enforcement.
- `check:design` fails on a template `<img>` without `width`/`height` or an aspect class, so "No layout shift" is now enforced.
- `/colophon/` has a Keyboard shortcuts section; `?` goes there.

### Changed
- `/quotations/` merged into `/quotes/` as a Longer Passages section, with a 301 from the old URL and feed links now pointing at `/quotes/#<slug>`.
- medium-zoom and PhotoSwipe are self-hosted. medium-zoom loads deferred and only on pages with zoomable images, and PhotoSwipe is used only on `/gallery/`; `/vibes/` images link straight to the full file.
- Inline scripts in `base.njk` moved to a deferred `site.js`, and the font-lab and chart-lab switchers became one script.
- The `/cv/` skills radar is now a skills-by-role comparison table plus a build-time `chartSvg()` rank chart, so Chart.js is gone from the site. Skills are unordered categories, so the comparison is a table, not a line chart.
- The nav "ask" eye blinks once on hover or focus instead of looping, and not at all under reduced motion.
- Template images carry intrinsic dimensions and the EthicalAds slot reserves its height, to stop layout shift.

### Removed
- The keyboard-shortcuts overlay.
- About 600 lines of unused CSS (gradient borders, shine, float, pulse and other dead classes and keyframes); post dividers are a plain rule.
- JetBrains Mono (188 KB of font files no page used).

## [2.17.1] - 2026-11-27
### Changed
- Workflow & planning docs (`AGENTS.md`, `docs/TODO.md`): formalized the 4-way split across GitHub Issues (site engineering backlog), Notion `Publishing Pipeline` (long-form editorial & cross-platform distribution), git (canonical prose, media `inbox/`, parked ideas, and git-direct `/notes/`, `/snippets/`, `/til/`, `/quotations/`), and Forge (internal working notes & private context).
- Skills (`publish-post`, `cross-platform-distribution`): wired Notion `Publishing Pipeline` sync (`collection://1b256487-c0b4-8188-9fd3-000b79dceddd`) on publish and distribution.

## [2.17.0] - 2026-11-12
### Added
- Projects: a "How I got here" section grouping older projects by the phases in "Four Phases of a Builder" (`past` in `src/_data/projects.yaml`), with the authorship filter on `/projects`.
- Projects: a `status` badge (Alpha, Active, Dormant, Archived, Learning) on wall tiles and past rows, and Phase 1 to 4 groups in the past list with ml-experiments, data-pipeline-compose and LAKR added.
- Projects: every card and row carries an `authored_by` label (Human, AI Assisted, AI Generated) for how the code was built; `authorshipBadge` takes a `kind="project"` variant for the wording.
- Projects: a one-line status legend under the authorship filter, so Alpha, Dormant and the pre-release states are explained without hovering.
- Projects: status badges carry the same explanation as a tooltip, through one shared `statusBadge` macro.

### Changed
- Projects: recomovi, carteakey.github.io, MicroHMS, vizima.in, cinemattr and world-energy-stats moved off the selected wall into the phased list. cinemattr now links to the live Vercel site and the moved `carteakey/cinemattr` repo; Herding is described as a fork of sheprd-labs/sheprd and marked Alpha.
- Projects: current work uses the same status vocabulary as the wall and past rows (Active, Alpha, Coming soon, Playtesting), and `Active` is not repeated on current cards. Aidar and L3MS are no longer duplicated on the wall, and server-compose moved to Phase 3, where the post already puts it. The Phase 4 blurb now says most of the wall belongs there.
- Projects: `carteakey.github.io` links to the repo only, because the GitHub Pages site returns 404.
- Projects: Current work and the wall hide when the authorship filter leaves none of their items visible, instead of leaving an empty section.
- Projects: the header count reads "selected projects" instead of "public projects", since it counts the wall only.
- Projects: every surface uses the same badge order (title, status, authorship; year before status in past rows), Current work says everything is Active unless a badge says otherwise, and the "Projects on GitHub" table lists only repos that are not already curated above.
- Four Phases of a Builder: cut four restated or closer lines, refreshed the server-compose star count to 185, cross-linked `/projects/`, and unhid the post.

## [2.16.2] - 2026-11-10
### Changed
- `/uses/`: new Peripherals category split out of Hardware (monitor, keyboards, trackpad, mice, MIDI); added the Logitech G Pro X Superlight.

## [2.16.1] - 2026-11-10
### Fixed
- `/uses/`: Docker Desktop replaced with OrbStack, which is what I actually run.

## [2.16.0] - 2026-11-10
### Changed
- `/reading/`, `/watching/`, `/listening/`, `/games/` and `/workouts/` folded into `/data/` as sections under a sticky section nav. Each page's markup moved verbatim into `components/data/<feed>.njk` (only the header changed); built HTML for Reading, Watching and Listening matches the old pages. Old URLs 301 to `/data/#<feed>`, and `/now/`, the homepage snippets and `/stats/#status` link to the new anchors. Sections instead of hidden tabs, because the charts share SVG pattern ids that break inside hidden panels.
- Footer rebuilt from one list with the same four groups as `/more/` (Read, Me, Logs, Site), so mobile and desktop can no longer drift; drops stale links to removed pages (`/skills-radar/`, the feed pages).

## [2.15.0] - 2026-11-10
### Changed
- The Reading Tracker moved into `/blog/` as an All / Unread / Read filter with an "x/79 read" count, built on the collection engine (`read` filter, `read-filter.js`). It uses the same browser storage as the per-post "Mark as read" button, so existing progress carries over. `/learning/` 301s to `/blog/`; its footer links and dead CSS are gone.

## [2.14.1] - 2026-11-10
### Added
- `/uses/#homelab`: a collapsible "All self-hosted services" diagram (the anonymised CasaKey overview generated in homelabbr, with one leaked LAN IP scrubbed).
- `docs/TODO.md`: homelab automation post and diagram refresh.

## [2.14.0] - 2026-11-10
### Added
- Backlinks: posts, notes, TIL, lexicon, sheets and device pages show "Linked from" for content that links to them, and each quotation on `/quotations/` lists pages that link to its anchor. Built once per build in `utils/backlinks.mjs`; index pages are not counted as sources.

### Changed
- `/uses/`: coding agents moved out of Development Tools to a note pointing at `/ai/`; Forgejo added; M1 Air relabelled as the dev and agent machine; Retired trimmed to four items; removed a changelog line that never happened (Alfred → Raycast).
- `/more/`: Quotes (life lessons) and Quotations (words saved and referenced) described as the two different things they are.
- Footer: dropped the duplicate Colophon link from the grid; it stays in the bottom line.

## [2.13.2] - 2026-11-10
### Changed
- Page pruning, part 6: the `/devices/` index (a duplicate of `/uses/#hardware`) is removed and 301s there. Device pages (`/devices/glowdesk/`, `/devices/yeti-cachy/`) are unchanged.

## [2.13.1] - 2026-11-10
### Changed
- Page pruning, part 5: `/sheets/` (one entry) became `/tags/sheets/`; App Swaps keeps its URL and poster layout, and `/uses/#software` links to it. `/infographics` now redirects straight to the tag page.

### Fixed
- Footer no longer links to the removed Reviews, TIL, Lexicon and Sheets index pages.

## [2.13.0] - 2026-11-10
### Changed
- Page pruning, part 4: `/status/` moved verbatim into `/stats/#status` (via `components/site-status.njk`; markup parity checked, only build-log data differs). `/status/` 301s there.
- `/more/` streamlined: four plain groups (Read, Me, Logs, Site), short descriptions, 31 entries down from about 40. `/ai/prompts/` and `/ai/skills/` are reached from `/ai/`.

## [2.12.2] - 2026-11-10
### Changed
- Page pruning, part 3: removed the leftover `/tools/` page; its content already lives in `/uses/#tools`, where it now 301s. `tools.yaml` stays (used by `/uses/` and the feed).
- `docs/TODO.md`: logged the Reading Tracker → `/blog/` filter and the `/data/` feed merge as follow-ups.

## [2.12.1] - 2026-11-10
### Changed
- Page pruning, part 2: the skills radar moved verbatim into `/cv/#skills-radar` (via `components/skills-radar.njk`; HTML parity checked against the old page). `/skills-radar/` 301s there, and `/about/` links to the CV.

## [2.12.0] - 2026-11-10
### Changed
- Page pruning, part 1: `/til/`, `/lexicon/` and `/reviews/` index pages are gone; each now 301s to its tag page (`/tags/til/`, `/tags/lexicon/`, `/tags/reviews/`). Entries keep their URLs and layouts, and backlinks plus the `t` shortcut point at the tag pages.
- `/portfolio` now redirects through `src/_redirects`; the old `redirect_from` template (`portfolio.njk` + `layouts/redirect.njk`) is removed, leaving one redirect system.
- `AGENTS.md`: new pages are a last resort under Simplicity First.

## [2.11.0] - 2026-11-10
### Added
- `/CARTEAKEY.md`: operating heuristics as a raw markdown file, CLAUDE.md but for me. Rules live in `src/_data/heuristics.yaml`, served as plain text via `netlify.toml`, and linked from `/more/`.

### Changed
- `/about/` gains an Operating Heuristics section rendered from the same data; Things I've Learned keeps the three beliefs.

## [2.10.0] - 2026-11-10
### Changed
- `/ai/` now describes the current workflow: three model tiers, S, A and B (Claude Opus 5.5 as orchestrator and reviewer, Mistral Vibe with DeepSeek V4.1 Flash and ZCode with GLM-5.3 Flash as cheap hosted workers, pi on the local Qwen3.8-Flash-Next as fallback), the Herding team-workflow experiment, and both Hermes agents with their fallback chains. ChatGPT Plus, Google AI Pro and OpenCode Go are gone from the stack.
- The Team Workflow section credits the OpenCode team's DeepSeek Flash subagents + Opus primary experiment, linking Dax Raad's post.
- The stack table's rows moved out of hardcoded markup into `src/_data/aiStack.yaml`.

## [2.9.12] - 2026-11-09
### Fixed
- Footer: removed the 48px touch-target height rule from `.footer-nav-link` under `@media (max-width: 767px)`, restoring compact, dense navigation rows on mobile.

### Changed
- Tables: polished mobile `.table-scroll` and `.wide-wrap` styling with `width: max-content`, `min-width: 100%`, refined cell padding, and tighter edge fades without awkward sticky columns on mobile.
- Prose de-stuffing: completed round two across technical posts (`herding-multi-agent-teams`, `alvidaa`, `running-qwen3-8-flash-next-locally`, `the-rise-of-overfit-inference-engines`, `strata-on-an-rtx-4070`, `local-recursive-self-inference-improvement`, and `unsloth-dynamic-vs-gsq-quants`), evicting commit-hash soup, collapsing stacked updates, and removing formulaic closers.
- Skills & testing: updated `human-writer` and `visual-check` skills with guidelines against synthetic closers and mislabeled frontmatter, and brought `1990-01-01-template.md` up to date as the canonical stress-test post for all site features.

## [2.9.11] - 2026-11-07
### Added
- Projects: Herding (native Rust + GPUI client for Herdr) and alvidaa (self-installing VIDAA launcher and root path) cards in Current work, each with new card art (`alvidaa.png` flattened from the post sketch, `herding.png` composited on paper).
- Blog: added hidden post "Herding: Designing Multi-Agent Teams That Self-Improve Across Any Harness" (`src/posts/2026-11-03-herding-multi-agent-teams.md`) documenting the Herdr UI multi-agent architecture, the 29-commit self-improvement sprint, and the product roadmap.
- Now: a "Shipping" section with side-by-side hand-drawn Excalidraw charts for 14-month commit/PR trends and latest-month repo breakdown, fed by `src/_data/commitActivity.json` from the new `utils/commit-activity.mjs` generator and rendered via headless Excalidraw.
- Strata post: November checkpoint (UD-IQ2_XS, CPU prefill share limit, `STRATA_ADAPT_FETCH` port taking decode from 55.6 to 70.4 tok/s) and the full decode progression table.
- Design: documented the working guideline for Native SVG (`{% chart %}`) vs Excalidraw sketches (Lab Ledger vs Whiteboard) across `DESIGN_LANGUAGE.md`, `dataviz`, and `sketches` skills.

### Changed
- Now page & `update-now-page` skill: split `/now/` into a human-authored `Life` section (with `enabled: false` personal placeholders in `nowPage.yaml` that stay hidden until filled in) and an agent-driven `Building` section for 1-liner dev updates, archived `2026-10-16` to `src/now/archive/2026-10-16.md`, promoted the `2026-11-09` update, and renamed `Activity Pulls` to `Reading, watching & playing`.
- alvidaa posts: tightened `alvidaa` (`4,426 → 3,590 words`) and `alvidaa-firmware-telemetry` (`1,685 → 1,383 words`) for readability, folded in the on-TV Go launcher daemon (`alvidaa-bridge`), Cobalt `<canvas>` cache findings, and the 16-model / 7-SoC matrix, and aligned the top callout with `VIDAA-PSIRT-2026-005` and the OTA update tradeoff.
- Readability Diff Workbench & `human-writer`: added body-overlap section alignment when H2 headings are renamed in `post-diff-workbench.njk`, and documented staged-candor prefixes (`"Worth saying plainly:"`) in the `human-writer` skill.
- Gallery: masonry tiles now carry explicit pixel heights (184/278 px for 2- and 3-row spans) and a new unlayered `figure.gallery-figure` rule that opts them out of the global `figure { display: table }` caption styling. Tables content-size their height, which Firefox honoured and Chrome masked, so gallery tiles rendered short with images bleeding across rows in Firefox.
- More page: directory rows dropped the description truncation, and descriptions now wrap with slightly larger paths, looser row spacing, and a hairline divider for readability.
- App Swaps poster: the ledger now fills the poster height evenly instead of leaving a dead band between the masthead and the table; the 1200×1200 PNG was re-rendered from the fixed source.

### Fixed
- Changelog: months open collapsed, showing only the summary and release counts until a month's releases toggle is expanded.
- Vibes: removed the "Welcome to Auda City", "Conquered vs Conquering", Samay Raina UPI-scam-chat, unpaid-domestic-work-definition, Google Drive 2026-drafts, GTA VI vs real-life Miami, and verification-expiring screenshots from the board.
- Projects: took MicroHMS, cv.carteakey.dev, and vizima.in off the selected projects wall, renamed the notes.carteakey.dev card to wiki.carteakey.dev with a code link, and swapped folderal for sortling with the pixel wizard mascot as its card art.

## [2.9.10] - 2026-11-05
### Fixed
- Prism's theme gate from 2.9.8 keyed on `<pre>` and missed inline code, which markdown-it also emits as `<code class="language-">`; 26 pages lost their inline-code styling. It now keys on the selector the stylesheet actually uses, so 79 of 267 pages load it and the rest still skip it.
- Fixed the flash of stacked/overlapping grid cards on page refresh: `.feed-masonry` now gates `grid-auto-rows: 16px` behind `[data-masonry-ready]`, and the script executes synchronously for already-parsed grids, calculating spans before activating row heights.
- Dropped Homepage CLS to 0.003 by replacing `translateY` entrance animation on `.home-recent-panel` with a fade and setting `min-height: 2.75rem` on `.home-typing-line` to handle typewriter wrapping on mobile viewports.
- Preloaded post hero AVIF sketches in `<head>` via `post_hero_preload` shortcode with `imagesrcset` and `fetchpriority="high"`, accelerating throttled mobile post LCP by 2.4s.
- Corrected accessibility violations across the site: added accessible name to breadcrumbs Home icon, fixed WCAG 2.5.3 visible label-in-name compliance on post upvote button, elevated footer navigation headings from `h4` to `h2` to eliminate skipped heading levels, and boosted metadata label contrast to WCAG AA.

## [2.9.9] - 2026-11-05
### Changed
- Self-hosted the pixel font `Press Start 2P` in WOFF2 (4.6 KB) with preload and `@font-face`, removing the render-blocking Google Fonts request.
- Reserved feed card post thumbnail dimensions and aspect ratio to eliminate layout shift on home and archive feeds.
- Scoped masonry auto-rows to desktop viewports (`md:` / 768px+) so mobile single-column feeds don't suffer row crushing or reflow during parse.

### Fixed
- Added hidden descriptive text (`<span class="sr-only">sections</span>`) to the header navigation "More" link, raising the SEO score to 100.

## [2.9.8] - 2026-11-05
### Changed
- Post hero sketches now go through `eleventy-img` as AVIF/WebP at 288/576px with `fetchpriority="high"` and explicit dimensions. The source PNGs averaged ~400 KB and were served raw; the painted 288px AVIF is ~31 KB.
- Google Fonts no longer blocks rendering: the stylesheet loads at low priority and is promoted on arrival, with a `<noscript>` fallback.
- Prism's theme stylesheet ships only on pages that actually rendered a code block (55 of 266 pages), instead of every page.

### Fixed
- Upvote and reaction widgets logged `console.error` when their Netlify functions were unreachable, which shows up as a browser console error in Lighthouse. They now log at debug level and keep the existing inline error messages.

## [2.9.7] - 2026-11-05
### Changed
- The home intro grid no longer starts at `opacity: 0`. It holds the LCP element, so the entrance animation now moves it with `transform` only and paints on the first frame; the staggered panels below keep the fade. Entrance animations are skipped entirely under `prefers-reduced-motion`.
- Feed masonry measures card heights once during parse instead of waiting for `requestAnimationFrame`, so the grid is never painted collapsed and then reflowed into place.

### Fixed
- Photo and vibe cards in the feed now declare the image `width`/`height` they already carry in their data, reserving the aspect ratio before the file loads.

## [2.9.6] - 2026-11-04
### Added
- Snippet tag index (`/snippets/tags/`): the archive landing page the breadcrumb on every `/snippets/tags/<tag>/` page already pointed at, so that crumb no longer 404s.

### Changed
- Font preloads now request the exact URL the `@font-face` rules use. The `?v=` suffix made the preload a second, uncached fetch of the same file instead of a warm start.
- `ai-filter.js` is deferred, with a one-line inline bootstrap that still applies the saved authorship filter before first paint, so filtered items do not flash in.
- Dropped the Netlify Identity widget from the global layout; only `/admin/` uses it and loads its own.

### Fixed
- Accessibility: named the copy-markdown dropdown button, gave `/more/` directory links descriptive labels, replaced the stray spans in the workouts `<dl>` with `dt`/`dd`, and gave mobile footer links a 48px tap target.
- Tool cards in list view no longer link their keyword badges to `/tags/<keyword>/` pages that do not exist; they render as plain badges, matching the grid card.
- Repaired four stale internal links: two posts pointed at `/prompts/…` after the prompts moved to `/ai/prompts/…`, and three snippet references dropped the `.html` their canonical URLs use.

## [2.9.5] - 2026-10-30
### Added
- Sheets collection (`/sheets/`): visual reference and cheat sheets with grid and list views, wired into the feed engine and footer nav; `src/sheets` is registered with the content and design checks. First entry is the App Swaps reference sheet. The retired `/infographics/` URLs 301 to their `/sheets/` equivalents.
- Folio 004, App Swaps (`/folio/app-swaps/`): heavy apps and their smaller replacements, with per-row memory and disk bars, measured numbers marked apart from typical figures, and what each swap gives up. Data lives in `src/_data/lightweightApps.yaml`.
- CI gate: `build.yml` now runs `pnpm audit --prod --audit-level=high` after install, so a stale lockfile or a new production advisory fails the build instead of drifting silently.

### Changed
- Renamed the model tier list to AI Coding Tier Lists across the page and folio listing.
- Model tier list: Replaced the public API price table and calculator with an editable bang-for-the-buck board, including explanations and source dates for each ranked model. Updated the model-list skill to maintain it.
- alvidaa post: Doom went playable over the Bluetooth remote with an OTA-safe launcher tile, R0 guardrails closed the DNS bypass in-kernel and froze the OTA host, and the wiretap salvager caught the TV calling `spectrum.s3.amazonaws.com` over plaintext HTTP.

### Fixed
- Dependency drift: the lockfile had fallen behind the manifest (markdown-it was 14.3.2 while `package.json` declared `^15.0.2`, plus stale dotenv/openai/postcss), so builds ran older code than declared. Synced with `pnpm install` and raised the `pnpm-workspace.yaml` override floors for `undici` (`>=7.29.1` → `>=8.12.2`) and `markdown-it` (`>=14.3.2` → `>=15.0.3`) to the patched versions, clearing all 10 `pnpm audit --prod` advisories (5 high, all undici via cheerio and openai).

### Added
- CI gate: `build.yml` now runs `pnpm audit --prod --audit-level=high` after install, so a stale lockfile or a new production advisory fails the build instead of drifting silently.

## [2.9.4] - 2026-10-29
### Added
- Blog post: "alvidaa: root access to VIDAA OS" (`/blog/homelab/alvidaa/`), covering the RemoteNow MQTT client-cert gate, self-installing canvas launcher, `localhost:9009` browser file bridge sandbox escape, `rc.local` (`otaTest.sh`) root hook, five-lock Dropbear SSH gauntlet, eMMC partition/telemetry audit, and `doomgeneric` on `/dev/fb0`.

## [2.9.3] - 2026-10-28
### Changed
- Model-list skill: Use dated firsthand notes when ranking models and subscriptions, alongside current provider evidence.
- Model tier list: Added editable model and subscription tier boards with draggable logo tiles, saved personal rankings, detail dialogs containing subscription comparisons.
- Model data: Added Gemini 4 Argon and GPT-6.1 Terra, corrected Astra and Opus 5.5 API prices, and replaced the discontinued standalone Google Developer Program Premium subscription with Google AI Pro, and added OpenCode Go.
- Restored the local halftone scene and progress refinements, and Dependabot and Netlify automation settings from the pre-sync branch.

## [2.9.2] - 2026-10-19
### Added
- Note: "Gemini 4 Argon and the Great Prose De-Stuffing", a short summary of the readability workbench pass on the local inference posts (full post to follow).
- Nightly workflow (`.github/workflows/main.yml`): touches every GitHub Discussion before the Netlify build so GitHub search keeps them indexed and Giscus can find them; normalizes titles to a leading `/`. Also runnable by hand (`workflow_dispatch`).
- `check:content`: every post must declare a `giscusTerm` starting with `/`.

### Fixed
- Comments missing on older posts: GitHub search had dropped six discussions, so Giscus returned "Discussion not found". Re-indexed them all, and pinned an explicit `giscusTerm` on the 43 posts that had none, so future folder or slug moves cannot orphan a thread.

## [2.9.1] - 2026-10-18
### Added
- Readability & Diff Workbench (`utils/snapshot-post.mjs`, `src/_data/postSnapshots.js`, `src/_includes/components/post-diff-workbench.njk`): local-only side-by-side comparison bar (`Split (Aligned)`, `Split (Full)`, `Word Diff`, `After (Clean)`, `Before`) with live `Before → After` prose metric chips (`words`, `numbers/1k`, `bold/1k`, `code/1k`, `emDashes`, `contractions/1k`). Gated to local preview (`SHOW_LOCAL_PREVIEW`) and git-ignored (`utils/post-snapshots.json`) so production builds ship zero diff overhead.
- Skills (`human-writer`, `publish-post`): codified the two-workflow readability pipeline separating Writing/Fine-Tuning/Rewriting practices (`Mode A — Light Fine-Tuning`, `Mode B — Full De-Stuffing`, `Mode C — Human Post Proofread`) from the 5-step Side-by-Side Diffing & Review loop.

### Changed
- Local inference guide (`local-llm-optimization`): restored gutted explanations and `{% callout %}` / `{% wide %}` primitives from `v2`, removed robotic evidence rubber-stamps, and brought all 24 sections up to speed with late-2026 findings (3-tier VRAM + DDR5 + NVMe `mmap` hierarchy, uncompressed `Q8_0` PLE at +31.7% decode and 0 MiB VRAM, custom/overfit engines and Strata dynamic per-expert caching at 74.8 tok/s / 128k context, 3:1 Gated-DeltaNet linear attention at 262k context, asymmetric `K8V4` KV cache, Greedy vs Thinking Mode sampling, MTP rejection spirals, and the retired `MADV_HUGEPAGE` pinned-arena caveat).
- Local inference posts (`running-qwen3-8-flash-next-locally`, `strata-on-an-rtx-4070`, `qwen3-8-27b-vs-flash-next`): de-stuffed and rewritten for readability (~50–57% prose reduction, zero em dashes, consolidated stacked `{% update %}` boxes, promoted the Strata run guide near the top, updated Strata headline to 75 tok/s at 128k context with `Q8_0` PLE and DDR5-5800, and added the 3-row Greedy vs Thinking Mode sampling comparison table).
- `ink.js` & `.post-body` typography: armed visible `.sketch-draw` diagrams above the 90% fold and across mode switches so the left-to-right ink-wipe animation runs consistently in regular and diff views; gave `.post-body h2` and `.post-body h3` explicit font-size hierarchy and vertical spacing.
- Date conventions: standardized across three canonical tiers (dense list rows use `MMM d`, single items/stream use `readableDate` `MMM d, yyyy`, and ledgers use ISO `YYYY-MM-DD`). Codified in `docs/DESIGN_LANGUAGE.md` and `AGENTS.md`. Updated `feed-card.njk`, `collection-index.njk`, `collectionViews.yaml`, and `projects.njk`.
- Dependencies: resolved Dependabot PRs by bumping `@upstash/redis` to `^1.39.0`, `openai` to `^7.30.0`, `postcss` to `^8.5.30`, and updating `actions/upload-artifact` from `v4` to `v7` in CI workflows.

## [2.9.0] - 2026-10-17
### Added
- Projects: all-time GitHub commit curve in dataviz style (`{% chart %}`), plotting cumulative contributions and monthly cadence since account creation in June 2018 with milestone annotations, hover details, and an accessible data table.
- agentcart (`/ask/`): a terminal you can ask about the site, styled after a coding-agent CLI. Retrieval shows as a `Search(...)` tool call with numbered citations, answers stream with a spinner, and `/help`, `/clear`, `/sources`, `/route`, `/model`, `/cost`, `/about` and `/exit` work as slash commands with a completion menu. Up/down history, Esc to interrupt, Ctrl+L to clear.
- `netlify/edge-functions/ask.js` (`POST /api/ask`): BM25 over a build-time index, then a model route of OpenRouter free models, NVIDIA's free Nemotron endpoint, and the local llama-swap box through a tunnel, each hop skipped if no token arrives in time. It is an edge function because Netlify stops streamed serverless responses at 10 s; edge functions count CPU time, not time spent waiting on a model. Off (404) unless its own `ASK_*` / `LOCAL_LLM_*` keys are set, so it never spends the shared QOTD OpenRouter key. Per-IP session limit and a global daily cap (Upstash), and a 5-at-a-time queue with visible position.
- `/ask/corpus.json` (`utils/ask-corpus.mjs`): heading-sized chunks of published posts, notes, snippets, TILs, lexicon, prompts, reviews and device specs, with an inverted index. Hidden and future-dated pages are excluded even when `SHOW_HIDDEN` is on.
- agentcart: the About page is indexed and its opening chunks are pinned for questions about Kartikey ("who is kartikey" used to find nothing). The local Gemma hop runs with thinking off (`ASK_LOCAL_THINKING=1` to keep it), after a 42-token answer took 30 s.
- agentcart mascot: a block-character cart with eyes in the welcome box. It blinks when idle, rolls its wheels while waiting and looks pleased when the answer starts (static under reduced motion). "✻ Thought for Ns" now shows on every answer, timing the wait before the first word when the model sends no reasoning tokens. Answer rows no longer overflow on phones.
- Header: the agentcart mascot as a 16px pixel icon between search and the theme toggle, blinking every few seconds (faster on hover). 
- agentcart personality: the prompt is now deadpan and self-aware (jokes about its $0.00 salary and free-tier life) while facts stay cited from excerpts only. Small talk ("hey", "huh interesting") skips the `Search()` call and gets a quip.
- agentcart extras: `/compact` and `/doctor` commands; hidden `/coffee` (HTTP 418, TEA stack), `/tea`, `/sudo` and `/vim` (every way out is wrong except Esc). A cold-start line after 5 s on the local hop ("Loading gemma into 12 GB of VRAM… yeti's fans are spinning up"), decode tok/s in the answer footer, a "Context left until auto-compact" meter that compacts for real near zero, and the mascot falls asleep after a minute idle ("zZz") until you type.
- agentcart usage limit now pitches agentcart Max at $1,000,000/mo; `/upgrade` lists its benefits and accepts payment in newsletter subscriptions. `?preview=limit|queue|down` shows those screens without a backend (local builds have no Upstash, so no limit or queue to hit).
- `docs/AGENTCART.md`: pieces, routing, env vars, corpus rules, local testing and commands. `utils/ask-dev-server.mjs` serves `_site/` with `/api/ask` wired to the edge function for local work. Checked under Deno as well as Node. With no model keys set, the page says the cart is unplugged instead of erroring.

### Fixed
- "Notes on AI (Unsorted)" post: fixed typos, spelling slips (`capabilties`, `withold`, `unsucessful`, `langauge`, `artciles`, `liek`, `paralel`, `othwreise`, `magntiude`, `myselves`, `Claudisms`), capitalization, and run-on punctuation while keeping the raw Nat-style bulleted brain-dump voice intact.

## [2.8.4] - 2026-10-17
### Added
- Stats: a publishing-rhythm heatmap (posts, notes and snippets by year and month), titled with the busiest month.
- Devices: added dedicated device page for `glowdesk` (`/devices/glowdesk/`), documenting the living room TV retro console (HP ProDesk 600 G1 SFF, Quadro P600, Batocera v43.1, ex-MergerFS NAS), with backlinks from `/uses/` and `/now/`.
- Posts: updated Strata local inference posts with October 16 Thinking Mode sampling benchmarks (-4.9% decode throughput penalty vs greedy decode, draft acceptance 68.9% → 55.7%).

### Fixed
- Shortcuts: replaced inline styles on the keyboard shortcuts overlay with semantic classes (`.shortcuts-dialog-*`, `.shortcuts-kbd`) conforming to the dense `.surface` design language. Fixed dark mode where the container stayed white while title text rendered white-on-white. Added redirects from `/shortcuts` and `/shortcuts/` to `/#shortcuts` and hooked hash/query handling so visiting directly opens the overlay.
- Stats: "Posts this year" and "Posts this month" always read 0, because `"now" | date(...)` parsed "now" as an invalid date. The `date` filter now treats "now" as the build time, and "Last build" shows the real build time instead of the template file's date.
- Stats: the Snippets tile said "1 languages" (no snippet sets `language`); it now shows the notes count, and the inventory row is Notes.
- Compact authorship badge tooltips are right-aligned, so a badge at the end of a row no longer widens the page (horizontal scroll on `/stats/`).
- Heatmaps with 16 or fewer columns draw at a fixed scale instead of stretching to full width.
- "Has My Photography Gotten Better?" draft: sample-photo paragraph rewritten in the author's voice without an em dash, and alt text no longer guesses places or species.
- QOTD: Fixed OpenRouter quote generation by supporting automatic fallback across candidate models (including free-tier models when paid credits run out) with timeouts, preventing unhandled re-throws, and replacing the hardcoded static fallback quote with a random pull from the user's curated quotes list (`src/_data/quotes.js`). Stale legacy fallback cache entries are bypassed.

## [2.8.3] - 2026-10-17
### Added
- `/changelog/`: grouped by month. Each month shows a short written summary (`src/_data/changelogSummaries.yaml`) and a count line; its releases sit underneath in a collapsible block, with only the newest month open. Entries render inline Markdown, and nested bullets show under their parent.
- Lighthouse history: `utils/lighthouse-history.mjs` appends each monthly run (representative of three, per page: four scores plus LCP, CLS, TBT) to `src/_data/lighthouse.json` and writes a digest of failing audits to the job summary. The monthly workflow commits the file back. Seeded with a real run from today.
- `lighthouserc.ci.cjs`: a warn-only Lighthouse pass on the built `_site/` in the build workflow, with byte, TBT and CLS budgets set just above today's numbers.

### Changed
- `/stats/` Lighthouse: the latest run as tiles (sparklines appear once there are two runs) and a per-page table, replacing the 2025-10-04 manual desktop figures. Scores are mobile emulation, so they read lower.
- `lighthouserc.cjs`: three runs per URL, adds the gpt-oss post, and warns on LCP, CLS and TBT.

### Fixed
- Changelog parser: the section regex ended in `\z`, which JavaScript reads as the letter z, so any entry containing a "z" was cut mid-word and the rest of its section dropped (539 of 935 entries rendered).
- Changelog git history: the cutoff used the newest CHANGELOG date instead of the oldest, so git months duplicated documented ones.

## [2.8.2] - 2026-10-17
### Added
- Shared `enabled` filter: any entry in bookmarks, projects, uses, quotes, now highlights and updates, or random facts can carry `enabled: false` to stay in its data file as a draft without rendering. Entries without the flag keep showing, so no data file changed. Counts (bookmarks, projects, uses categories) respect the flag. Now-page items accept plain strings or `{ text, enabled }`.

## [2.8.1] - 2026-10-17
### Added
- Bookmarks: 88×31 retro button shelf featuring Fediring and Geekring webring buttons, classic web buttons ("Viewable with Any Browser", "NeoCities"), and a custom pixel-drawn 88×31 button for `carteakey.dev`.
- Bookmarks: Interactive one-click copyable HTML embed box for the `carteakey.dev` 88×31 button so other sites can link back.
- CSS: Added `.pixelated` and `.micro-button` utility classes for crisp integer pixel scaling and subtle button hover states.
- Post: added high vs low sample photos gallery to "Has My Photography Gotten Better?" draft, contrasting outdoor scenery with utility snapshots without including people.
- Skill `dataviz`: comprehensive documentation for build-time SVG charts (`{% chart %}`, `chartSvg()`, `utils/charts.mjs`), "ink and dots" grammar, and all 8 chart types.

### Changed
- Stats: brought `/stats/` to visual parity with `/data/` and `/listening/` using `cb.stat_tile` with sparklines, build-time SVG bar chart for posts per year, and design tokens for authorship and Lighthouse metrics (ratcheting design baseline down 12 items).

### Fixed
- Shortcuts: Replaced inline styles on the keyboard shortcuts overlay with semantic classes (`.shortcuts-dialog-*`, `.shortcuts-kbd`) conforming to the dense `.surface` design language. Fixed dark mode where the container stayed white while title text rendered white-on-white. Added redirects from `/shortcuts` and `/shortcuts/` to `/#shortcuts` and hooked hash/query handling so visiting directly opens the overlay.

## [2.8.0] - 2026-10-17
### Added
- Collection engine (`components/collection-index.njk`): Writing, Feed, Notes, Lexicon, Snippets, TIL, Quotations, and Reviews now share one toolbar, grouping, and view renderer built from the Writing list. Every row and card goes through `feedCard`; grids use the shared masonry.
- Collection registry (`src/_data/collectionViews.yaml`): each collection page's views, controls, and a one-line reason, including the 34 pages that stay bespoke (Folio keeps its per-folio colours on purpose). `npm run check:collections` fails when a page declares `collectionArchetype` without an entry; `check:content` now reads its archetype list from the same file.
- `static/js/collection-index.js`: search, type chips, authorship, and Saved snippets filter in one pass, hide year headings with no matches, and show an empty state.

### Changed
- Snippets: Writing-style rows (newest first, tags, authorship badge, Saved) with the grid view removed; the old page listed oldest first.
- Notes: stream and list only (wall removed). Lexicon, TIL, and Quotations: a single view with no toggle; TIL and Quotations drop search at their current size. TIL rows no longer show a source link (entry pages still do; no TIL sets one today).
- Collection search matches title, summary, tags, language, and the first 160 characters of the body on every engine page (Feed previously searched titles only).
- Writing and Feed: the view toggle moved to the right of the toolbar and now persists (`blog-view`; Feed keeps `feed-view`). Wall cards and stream entries show the same date the list sorts by.
- Feed type chips now cover every type with items (TIL, Folio, and Now added); Feed declares `collectionArchetype: index`.
- Snippet and TIL feed items carry their tags; snippet tags link to `/snippets/tags/`.
- Reviews: Writing-style rows with the review's stamp; rating and price paid show beside the tags when set. The house-philosophy note stays above the list.

### Fixed
- Feed no longer scrolls sideways at phone width (the toolbar overflowed by 93px).
- Reviews are now feed items, so a review appears on its tag pages (`/tags/reviews/`, `/tags/hobbies/` listed nothing for it) and in `/feed/` with a Reviews chip.
- Engine pages read before JavaScript: only the default view renders until Alpine loads, instead of every view at once.

## [2.7.48] - 2026-10-17
### Changed
- About random facts moved from `randomFacts.js` to `src/_data/randomFacts.yaml` with an `enabled` flag per fact. The five existing facts stay enabled; about 30 drafted candidates (from posts, the Between Two Worlds speech, public data, the vault, and repos) are stored disabled with their source, ready to switch on.

## [2.7.47] - 2026-10-17
### Added
- Charts: `{% chart %}` renders every data figure as SVG at build time (`utils/charts.mjs`). Types: line, bars, ranked rows, heatmap, waffle, small multiples, steps and sparkline. The grammar is "ink and dots": grey context, one accent, halftone fills, Fraunces notes on a hand-drawn leader, and a footer with source, n and range plus a collapsible data table and query. Documented in `docs/BLOG_POST_FEATURES.md`.
- `/lab/charts/` (hidden): every chart type on real cartebase data, with `?chart=plain|ink|dots` variants that follow you around the site.
- Draft post (hidden) "Has My Photography Gotten Better? Asking Apple's Aesthetic Score", the first in a new `cartebase` series.
- Skill `aesthetic-gallery-import`: shortlist top-scoring Apple Photos via cartebase, export with osxphotos, pick by hand, import to `/gallery/`.
- Gallery: `aestheticScore` shows in the lightbox caption, and the intro says how many photos were shortlisted this way.
- `bulk-add-photos.mjs`: `--max-edge` (resize, re-encode without metadata, so no GPS ships) and `--meta` (merge a cartebase manifest).

### Changed
- `/data/` and `/listening/` use `{% chart %}` instead of Chart.js. The rainbow stacked area is replaced by small multiples, and the bar lists by ranked rows. Stat tiles get sparklines. `/data/` adds the Apple aesthetic score distribution.
- `{% progression_chart %}` now renders through the same renderer (same options).
- Post body paragraph and h3 styles no longer apply inside chart figures.

## [2.7.46] - 2026-10-17
### Changed
- About: added a random fact ("Elden Ring has eaten 233 hours of my Steam library.").

## [2.7.45] - 2026-10-16
### Changed
- `/now/`: first written update since June (site type refresh, Strata benchmarks, GPU clock cap, L3MS, Sortling, Glowdesk). The outgoing page had no written items, only activity feeds, so there was nothing to archive.
- Bookmarks: Merged `/blogroll/` into `/bookmarks/` with dedicated sections for Personal Blogs (RSS feeds), Classic Essays & Artifacts, and Webrings (Fediring, Geekring, HTML Energy, Bucket Fish); added 301 backwards-compatibility redirects.

## [2.7.44] - 2026-10-16
### Added
- Note: "Taking Care of the Silicon You Already Own" (`src/notes/2026-10-16-gpu-longevity-and-clock-capping.md`) logging 1 Hz NVML telemetry across RTX 4070 power and clock boost profiles during local LLM decode.
- Snippet: "Persistent NVIDIA Power and Clock Cap on Linux and Windows" (`src/snippets/nvidia-gpu-power-and-clock-cap.md`) with systemd oneshot unit and live profile switching commands.
- Hardware log: Updated Yeti device log with 165 W / 2610 MHz tuning entry.
- Data: Updated cartebase photo aesthetics metrics snapshot.

## [2.7.43] - 2026-10-16
### Added
- Guidelines: a "Protected Personality" section in `docs/DESIGN_LANGUAGE.md` and rule 7 in `AGENTS.md` list the elements cleanups must route around (pixel name and typewriter, halftone avatar, footer scene, masonry home feed, sketches, post toys, grain, the type trio, the jokes in the copy, the slashpages). Removing one needs an explicit request.

### Changed
- Colophon: current fonts with roles, imagery and personal-data rows, updated design rules (Fraunces, Iosevka Aile, Ioskeley, one colour), current data sources, redesign era #7, and a note on keeping agents from tidying away the personality.

## [2.7.42] - 2026-10-16
### Changed
- Post endings: the reading tracker and upvote now share one row instead of two stacked strips; on phones the buttons sit together under the tracker text.
- Mobile posts: the outline is a collapsible block above the post body instead of sitting below the comments.
- `/listening/` heatmap: square cells in one cobalt hue, five steps from light to strong, with a legend, replacing the size-scaled circles. The caption now reads "Stronger blue" so it holds in dark mode.
- `/now/`: the moon card hugs its content instead of spanning the page.

### Fixed
- `/blog/`: Pinned and year headings hide when the authorship filter leaves them empty.

## [2.7.41] - 2026-10-16
### Changed
- Notes & Lexicon: Removed verbose explanatory subtitle ("Choose the reading rhythm that fits...") and right-aligned the view toggle toolbar cleanly.
- AI page (`/ai/`): Removed redundant "AI Writing" section and post links to keep the page focused strictly on subscriptions, daily stack, prompts, and skills.
- More page (`/more/`): Redesigned as a continuous editorial directory with four subtle section kickers (Writing, Homelab & Code, Media & Life, Site & Meta) and high-density two-column route rows.

## [2.7.40] - 2026-10-16
### Fixed
- Post byline: the halftone avatar is larger (6rem on desktop, 4.5rem on phones) and vertically centred, so it reads as a face instead of static.
- Section headings on plain pages such as `/about/` now use Fraunces like post headings; classed component headings (card titles) are unchanged.

## [2.7.39] - 2026-10-16
### Changed
- Typography: Iosevka Aile is now the body, card, and list title face, and Fraunces now sets every page title and post `h2`/`h3`, matching the "Aile + Fraunces" font lab variant. Iosevka Aile is self-hosted and subset to about 33 KB per weight (from about 1.2 MB upstream); the 400 weight is preloaded instead of Plus Jakarta Sans.
- Font lab: "Current site" now describes Aile + Fraunces; added a `jakarta` variant to compare against the previous look.

### Removed
- Plus Jakarta Sans font files and `@font-face` rules.

## [2.7.38] - 2026-10-16
### Added
- Hidden font lab at `/lab/fonts/` (noindex, kept out of collections, sitemaps, and search). Any page takes `?font=<id>` to preview a type direction, which persists for the tab until `?font=off`. Variants live in `src/_data/fontLab.yaml`: Fraunces titles, Aile + Fraunces, Etoile headings + Aile content, Etoile everywhere, and Ioskeley everywhere.

## [2.7.37] - 2026-10-16
### Fixed
- Light mode paper grain was nearly invisible (the same noise that reads on the dark background is under 1% contrast on the paper colour). Light mode now uses a grayscale, higher-contrast grain matched to dark mode by perceived lightness; dark mode is unchanged.

## [2.7.36] - 2026-10-16
### Changed
- Header: the compass icon is now a plain "More" link beside About, Writing, and Now (also in the mobile menu). The global funnel dropdown is gone.
- Authorship filter now lives on `/blog/`, `/feed/`, and `/search/` as an `All · No AI-gen · Human only` control next to search. It only hides items on those pages, so nothing vanishes elsewhere without a visible control.

### Fixed
- The "items hidden" notice no longer counts the inactive list or grid copy on `/blog/` and `/feed/`.

## [2.7.35] - 2026-10-16
### Added
- Font: Installed and integrated Ioskeley Mono (`v2.1.0`) as the site-wide default monospace and code font, with preloading and updated colophon attribution.
- View counters: Standardized view counter markup and hydration across all content pages (posts, snippets, notes, lexicon, TILs, agent skills, and devices) via shared `.post-meta-chip` and namespaced Redis counter keys.

### Fixed
- Content width: Constrained full-width content pages (single notes, single lexicon entries, and single TIL entries) to `.note-content` (`52rem`), and constrained stream/list layouts on `/notes/` and `/lexicon/` while preserving the full 3-column wall grid.

## [2.7.34] - 2026-10-16
### Changed
- Post pages: replaced the left-rail "About the author" card with an end-of-post byline using the halftone avatar, so it also shows on mobile.
- Type badges (Post, Note, Snippet, Lexicon, and so on) are now one neutral style; the accent is kept for state (Pinned, Hidden, Featured). Featured star and authorship badges use the accent instead of amber, green, blue, and purple.
- Authorship badges now appear only on single post, note, TIL, and snippet pages, not on feed cards, list rows, or the reviews list. `data-authored-by` stays, so the authorship filter still works.
- Homepage dek no longer repeats the typewriter's topic list.
- Uses page: folded in Hardware & Devices Spec Sheets directory (`#hardware`) and Personal Tools & Utilities list (`#tools`), adopted standard shared page-header macro, and removed fake terminal window controls.

### Fixed
- Footer navigation: restored Skills link to point directly to `/skills-radar/` under About Me column.
- `/blog/` rows under a year heading show the day (`Oct 14`) instead of an ambiguous `Oct 26`; other lists show `Oct ’26`.
- `shortDate` used local time and could print the day before the date shown on cards.

### Removed
- Floating Subscribe button, which covered body text on mobile. The homepage subscribe block and `/newsletter/` remain.

## [2.7.33] - 2026-10-16
### Changed
- Nested agent skills (`/skills/` -> `/ai/skills/`) and prompt library (`/prompts/` -> `/ai/prompts/`) under `/ai/` route.
- Streamlined `/ai/` ecosystem hub layout with clean two-column skills and prompts directory and subscriptions table.
- Added 301 backwards-compatibility redirects for `/skills/` and `/prompts/` routes in `_redirects`.
- Updated breadcrumbs navigation to label the `ai` path segment cleanly as `AI`.
- Cleaned up footer navigation: removed top-level Prompts and Skills links in favor of unified `/ai/` link under Explore.

## [2.7.32] - 2026-10-15
### Added
- Author `/ai/` ecosystem hub (ledger archetype) linking subscriptions, homelab hardware specs, active model rankings, and research series.
- Self-referencing against the Artificial Analysis Intelligence Index v4.3.2 in `models.yaml` and `update-model-list` skill.
- Note on Georgi Gerganov dogfooding Qwen3.8-Flash-Next on llama.cpp.
- Optional local `Humanizer-12B` probe script (`probe_humanizer.py`) in `human-writer` skill and R2 image-hosting architecture notes (`docs/ideas/image-hosting-r2-worker.md`).

### Changed
- Calibrated model rankings: added GPT-6 Astra (Tier S+ #1), Claude Fable 5.1 (Tier S+ #3), Gemini 3.8 Flash (Tier S #2), GLM-5.3 Flash (Tier A #2); moved GPT-6.1 Sol to Tier S #3; removed discontinued GPT-6 Terra.
- Added `/ai/` links to footer Explore section and `...More` directory.
- Updated local inference posts with Strata v0.1.44.1 refresh benchmarks, ISTA-DASLab GSQ-RCO quant ladder, and plain engine/model labels instead of artificial tier names.

## [2.7.31] - 2026-10-12
### Added
- Sortling reorganization: grouped WhatsApp Unforwarder posts into `src/posts/sortling/`, added 301 redirects in `_redirects`, and added the draft post `Goodbye Unforwarder, Hello Sortling` with a hand-drawn monochrome sketch thumbnail of the Sortling mascot.
- Dedicated `Pinned` section in `/blog/` archive list and jump navigation bar, keeping yearly sections strictly reverse-chronological.
- `pinnedPosts` collection in `eleventy.config.mjs`.

### Changed
- Streamlined `Unforwarder v2` post to remove code filenames and implementation jargon in favor of clear user experience and rationale.
- Cleaned up pinned indicator on feed list rows to show a crisp accent bookmark icon without redundant right-side badge clutter.
- Normalized small text utility sizes across template files to the editorial standard `text-[0.78rem]`.
- Removed homepage `.dot-divider` element and cleaned up related CSS.
- Consolidated media routing and ingestion into a single unified skill (`media-import`) powered by Sortling local decision models, removing the redundant `downloads-media-router` skill and legacy Swift script.
- Consolidated writing skills into a single unified skill (`human-writer`): combines the author's calibrated voice fingerprint (Part 1) with the upstream `blader/humanizer` v3.1.0 engine (Part 2), adding clear instructions on refreshing both sections.

## [2.7.30] - 2026-10-10
### Added
- Live halftone scenes: message in a bottle bobbing on the coast's sea on `/newsletter` and washed ashore on `/newsletter/success`, tonight's real moon phase on `/now` ("Tonight in Toronto"), and an old reel projector with a dusty cone beam on `/watching`.
- Shared `dotProgress` component macro (`dot-progress.njk`) for halftone progress rows on `/reading` and `/learning`.
- Tapered halftone dot divider on the homepage.

### Changed
- Converted GitHub contributions grid and listening heatmap from off-palette emerald/teal blocks to halftone accent dots.

## [2.7.29] - 2026-10-10
### Fixed
- Dependency audit: remediated 21 of 23 GitHub Dependabot advisories across build-time tooling (including critical `shell-quote` command injection, high severity `sharp`, `source-map-js`, `brace-expansion`, and `js-yaml` advisories, and 10 `undici` advisories) via direct dependency bumps (`sharp`, `markdown-it`, `js-yaml`) and `pnpm-workspace.yaml` overrides (`undici`, `shell-quote`, `source-map-js`, `postcss-selector-parser`, `brace-expansion`, and major-version scoped `js-yaml`). The two remaining advisories (`braces <= 3.0.3` and `sprintf-js <= 1.1.3`) are build-time only with no patched releases published yet upstream.

## [2.7.28] - 2026-10-10
### Changed
- The homepage renders with Nunjucks instead of WebC; it used no WebC features. `AGENTS.md` is now titled "Contributor playbook".
- "Working with Copilot and Codex" links `docs/prompt.md` and `docs/instructions.md` at a fixed commit instead of the `sonnet` branch, so the move cannot break them.

### Removed
- `@11ty/eleventy-plugin-webc`.
- One-off docs (`prompt.md`, `instructions.md`, the two overfit-inference reviews) moved to `docs/history/`.

## [2.7.27] - 2026-10-10
### Changed
- Redrew the footer as a bespoke lighthouse coast in the hero portrait's halftone: orthogonal accent dots sized `0.6 × pitch × √coverage` on a 6% tint, sampled once per displayed dot instead of resampling a 200 × 100 character field into a squashed panorama. The result is crisp in place of blurry and striped.
- The same coast appears in both themes: a solid sun, gulls, and ink glitter by day; a moon, stars, a sweeping lighthouse beam, and light on the water by night. The scene carries the hero's slow breath and its cursor swell.
- Footer stills are now build-time halftone SVGs per theme (about 27 kB gzipped) for the no-JS fallback; the caption credits ascii.rest's night coast as the inspiration.
- The coast follows Toronto's seasons: snow on the headland, pines, roof, and peaks with falling snow (December–March); a blossoming tree shedding petals (April–May); a full canopy and fireflies over the headland at night (June–August); a thinning tree dropping leaves (September–November). Preview another season with `?season=winter`.
- Halftone playback: the cursor swell redraws cached dots at display rate (one rAF-gated redraw, never a scene recompute, including under reduced motion); the ink color is read once per build instead of every frame; the coast's cloud field refreshes at 4 Hz, halving frame cost at 400 × 100 dots. Stills are built for each layout's ratio (desktop and phone, footer and 404) and the canvas fades in over them, so the swap no longer jumps. The footer's modules are preloaded in parallel. The crosshair cursor appears only once a scene is live.

### Added
- A shared halftone mount (`halftone.js`, `halftone-scenes.js`) and `components/halftone.njk` macro, so any page can place a live scene with build-time stills.
- 404: the same coast with the lighthouse beam searching the bay, day or night — "You've drifted past the lighthouse."
- Guestbook: a Souls-style bonfire, a coiled sword in the ash with flames and drifting embers — "Rest at the bonfire, leave a note."
- Support: a steaming cup of coffee beside "Buy the next coffee".
- Listening: a record turning at 33⅓ under its tonearm beside Now playing.
- Status: a recent-builds strip, one halftone dot per recorded build from the persisted build history (full: clean, small: warnings, ring: errors).

### Removed
- The vendored ascii.rest scenes, the character player, and the ASCII fallback data. `docs/ASCII_RENDERING.md` became `docs/HALFTONE_SCENES.md`.

## [2.7.26] - 2026-10-10
### Changed
- Social preview convention: retain transparent on-site sketches and automatically build uncropped, opaque 1200 × 630 previews on paper for social sharing. Documented in the contributor playbook, design language, image guide, and sketches skill.

### Fixed
- Open Graph and Twitter: transparent black sketches no longer disappear against dark preview backgrounds. Both platforms receive the same opaque image, with content-hashed URLs, alt text, and dimensions taken from the actual asset.
- Preview verification: check every built blog post for opaque social artwork, matching platform URLs, accurate dimensions, and generated-card size.
- Design checks: normalize both YAML dates before comparing `date` and `updated`, avoiding false changelog warnings when they are identical.

## [2.7.25] - 2026-10-08
### Fixed
- Version the footer entry script and every imported scene/renderer so returning visitors receive updates despite the existing year-long asset cache. Refresh unversioned scripts and styles in the service worker while retaining offline fallback.
### Changed
- Render footer landscapes with smooth, continuous halftone dots like the hero portrait, replacing the striped four-size character screen during playback.
- Give daytime its own paper sky, drifting clouds, flying birds, and visible lake reflections; preserve static fallbacks and reduced-motion support.

## [2.7.24] - 2026-10-08
### Changed
- Added an alpine dawn footer for light mode and retained the moonlit coast for dark mode, with compact sizing and the active accent in both.
- Documented inverted character density for daytime illustrations and theme-aware playback.

## [2.7.23] - 2026-10-08
### Changed
- Shortened the ASCII footer into a 5:1 desktop panorama and a 3:1 mobile strip while keeping the complete frame visible.
- Restored the active accent color to the scene, mixed with white for visibility on its dark ground in both themes.

## [2.7.22] - 2026-10-08
### Fixed
- Made the ASCII footer fill the site's full content width with a complete 2:1 scene instead of inheriting capped figure widths and oversized code-block text.
- Kept the night scene's dark ground and light marks in both themes; restored normal caption typography.

### Added
- A reusable ASCII animation player and a guide to frame generation, character geometry, scene contrast, performance, and reuse.

## [2.7.21] - 2026-10-08
### Changed
- Replaced the Toronto halftone footer with a self-hosted ASCII lighthouse scene by @bas3line (ascii.rest, MIT), with a build-time fallback and reduced-motion, off-screen, and hidden-tab pauses.
- Added a restrained ASCII field-notes divider to the homepage.
- Repo hardening follow-ups closed out with measurements recorded in `docs/TODO.md`: Prettier stays tooling-only after a content trial touched 73 posts, notes, snippets, and TIL files and rewrote Markdown tables, emphasis markers, and code inside fenced blocks; the `/quotes/` vs `/quotations/` overlap is written up with a suggested merge; the R2 image-hosting trigger check records `.git` at 531 MB and `src/static/img` at 244 MB after the PNG pass.

### Fixed
- Preserved generated image variants in `.cache/image-output` across clean builds and Netlify deploys; CI restores that cache with a shallow checkout. Only images referenced by the current build are copied into the publish directory.
- Constrained embedded note and lexicon artwork in mobile feed cards while preserving the full image and desktop layout.
- Restored the original `verification-expiring.png` from Git history so the TPS over Quality note can render again.
- Guarded image-zoom initialization when its external script is unavailable.
- Applied existing Prettier rules to the two files that failed CI formatting.

## [2.7.20] - 2026-10-05
### Fixed
- Credited u/netherreddit prominently and within the adapted sections of the overfit inference essay; acknowledged the meme sharing account and community feedback.
- Removed blanket claims of original ideas and research from the AI authorship notices.

- Clarified the correction to reflect an independent initial thought followed by LLM-assisted research that relied heavily on the source. Added a source-verification and attribution checklist to AGENTS.md.

### Added
- Frontmatter-driven adaptation credit and Sources and acknowledgements in the post layout, with template examples, CMS fields, and documentation.
- An editorial comparison documenting the substantial argument/structure overlap and the essay's additional material.

## [2.7.19] - 2026-10-03
### Added
- Excalidraw hand-drawn architecture and workflow diagrams (black ink with cobalt accent, transparent alpha): `diagrams/sol-luna-terra-routing.excalidraw` in `configuring-sol-luna-terra-agent-team.md`, `diagrams/tailscale-funnel-local-llm.excalidraw` in `exposing-local-llms-to-the-internet.md`, and `diagrams/copilot-codex-loop.excalidraw` in `working-with-copilot-codex.md`.
- Excalidraw hand-drawn diagrams (black ink with cobalt accent, transparent alpha) replacing rigid screenshots, memes, and SVGs across posts: `diagrams/gpt-oss-120b-acceptable-tps.excalidraw` in `optimizing-gpt-oss-120b-local-inference.md`, `diagrams/quant-eval-stack.excalidraw` in `local-llm-optimization.md` and `local-llm-optimization-v2.md`, `diagrams/frontier-model-cycle.excalidraw` in `cost-effective-coding-agents.md`, and `diagrams/gpt-oss-attractive-quadrant.excalidraw` in `optimizing-gpt-oss-120b-local-inference.md`.
- Dedicated single lexicon entry layout (`src/_includes/layouts/lexicon.njk`) with breadcrumbs, copy markdown, source/author attribution, and reading typography tailored to definitions and parables.
- A separate Strata benchmark draft with the expert cache policy, corrected measurements, reproduction notes, and experimental gaps.

### Fixed
- Standardized the Flash-Next and Strata post titles at 176B parameters and clarified that this excludes the additional MTP head.
- Corrected the Strata draft's bandwidth inference, expert hit-ratio interpretation, batched compute explanation, and sampled acceptance wording; added the retained 90.2 tok/s burst log to its evidence extract.
- Fact-checked the overfit inference engines post against local Strata source, raw server logs, saved benchmark output, and primary references. Corrected cache semantics, memory accounting, prefix reuse, hit rates, and retrieval reporting; separated measured setup speedups from causal and quality claims.

### Changed
- Overhauled `/lexicon/` collection page (`src/lexicon.njk`) into a standard multi-view index (`list`, `stream`, `grid`) with workbench design language, eliminating raw card styling and utility text drift.
- Updated `feed-card.njk` to support summaries and tags on compact list rows, and routed lexicon entries away from the full blog post layout.
- Split the Strata post's opening log excerpt into short metric lines for readability.
- Lightly softened the overfit engines essay's codebase characterization while keeping its argument about specialization.
- Readability pass: post prose is 1.1rem (was 1.04rem). Every label, meta and caption size below 0.78rem (about 11px, previously down to 8.6px because the root is 90–92.5%) now has a 0.78rem floor, in both `tailwind.css` and template `text-[…rem]` utilities. Light-mode `text-gray-400` text is `text-gray-500` (dark mode keeps 400) for contrast; search icons are unchanged.
- Kept the overfit engines essay focused on its observation and axioms; moved technical detail and the labeled throughput comparison into the new Strata draft.

## [2.7.18] - 2026-10-01
### Added
- `utils/compress-pngs.mjs` (`npm run images:optimize`, `npm run images:check`): lossless PNG recompression that only rewrites a file when the result is smaller.
- `.github/workflows/build.yml`: lint, build, and verify on every pull request and every push to `main`. It runs with no secrets so credential-free builds stay proven.
- `utils/check-version.mjs` (`npm run check:version`): `package.json` and `versions.json` must agree. Runs in `prebuild` and the pre-commit hook.
- `npm run check`: runs `check:content`, `check:design`, `check:version`, then `verify` against `_site/`.
- Prettier with `npm run lint` / `npm run format`, scoped to root config, `utils/`, `netlify/functions/`, and `src/_data/`.
- `collectionArchetype` front matter on all 38 collection pages, enforced by `check:content` and documented in `docs/DESIGN_LANGUAGE.md`.
- Legacy `/posts/llm-benchmarks/...` asset redirects in `src/_redirects`.
- Draft skills (status noted in each): `visual-check` (headless Firefox light/dark/mobile screenshots with a tested `shoot.sh`), `dev-server`, `gpu-handoff`, `commit-batches`, `dependency-audit`, `publish-post`, and `update-now-page`.
- `approve-newsletter-submissions` skill: approves spam-flagged newsletter signups (Netlify `ham`) so they receive the digest, then deletes the unapproved ones behind a dry run and an exact `--confirm-delete` count. Emails are masked and never written to the repo. Includes a mock-Netlify self-test.

### Changed
- Post attachments copy once into `_site/blog` instead of being duplicated into `_site/posts`, and the copy now follows the configured output directory. Eleventy data templates such as `src/posts/posts.json` are no longer shipped as assets.
- `src/skills.njk` renamed to `src/skills-radar.njk` to match its `/skills-radar/` permalink.
- Benchmark screenshots recompressed (farewell board 2.9 MB -> 1.1 MB, camping checklist 2.8 MB -> 1.1 MB, trivia 125 KB -> 32 KB) and the two space-in-URL PNGs renamed.
- Lossless PNG pass over `src/static/img`: 389 MB -> 241 MB across 291 files, verified pixel-identical.
- Tag hygiene: prompts, quotations, and the post template now carry 1-2 Title Case tags.
- Completed audit docs, the resolved Nunjucks async-macro report, and the finished local LLM guide roadmap moved to `docs/history/`.
- `CLAUDE.md` now points at `AGENTS.md`; its frontmatter reference moved to `docs/POST_FRONTMATTER.md`.
- Removed the unused `@netlify/functions` dependency, `src/_archive/`, and the `utils/syndicate-note-to-x.mjs` shim.
- `package.json` author email corrected to `carteakey.dev@gmail.com`.

### Fixed
- `twitter:card` fell back to `summary` on posts because the condition referenced the removed `ogImage` variable; posts now emit `summary_large_image`.
- `utils/verify-ui.mjs` asserted pre-shared-view markup (`sm:flex-row`, `projects-collection-list`, `notes-view-*`) that no longer exists. Assertions now check the shared `feed-list-row-thumb` rows and the `collectionView` mode lists, and all 37 checks pass on a credential-free build.

## [2.7.17] - 2026-09-30
### Added
- `utils/prepare-diagram.mjs`: ink-on-transparent cleanup for generated diagrams (un-mattes against white; the old `prepare-sketch.mjs` key missed Qwen's cooler paper colour and left a ~96% semi-transparent haze).
- Merged `sketches` skill (`.agents/skills/sketches/`) replacing `blog-sketches` and `inline-diagrams`, with separate Thumbnail (A) and Diagram (B) rules, a review rubric, and a corrected ComfyUI workflow.
- Shared `.data-card` / `.chart-*` post primitives in `tailwind.css`.
- AGENTS.md rule 5: the style guide is binding; no invented post elements; ASCII diagrams become sketches.
- Hand-drawn diagrams for the overfit-engines post (regenerated), the backlog Creator/Reviewer/Burner loop, and the unforwarder v2 pipeline.
- `src/static/js/ink.js` + CSS: three hand-drawn touches. The homepage halftone avatar breathes and swells under the cursor. `{% annotate %}` marks highlight and write themselves in on scroll. Diagrams with class `sketch-draw` wipe in left to right. All are static with no JS or `prefers-reduced-motion`.
- `sketch-draw` class: one class for the diagram dark-mode treatment and ink wipe, replacing hand-written `dark:invert dark:hue-rotate-180`.
- Thumbnails (Qwen-Image-2.1, monochrome, transparent, neutral gray) for the overfit-engines, backlog Creator/Reviewer/Burner, Notes on AI, Sol/Luna/Terra, Qwen3.8-27B local, 27B vs Flash-Next, and MarioBench posts.
- `{% gallery [...] %}` shortcode and `.post-gallery` styles: a dense, uncropped masonry of post images (wall archetype), used for the MarioBench screenshots and the CRTBench genre previews. Documented in `docs/BLOG_POST_FEATURES.md`.
- `utils/check-design.mjs` (`npm run check:design`): a ratchet lint with a baseline (`utils/design-baseline.json`) that fails on new design drift, invalid `authored_by`, oldest-first or stale changelogs, and unregistered tags. `check:content` and `check:design` now run in `prebuild` and in a git pre-commit hook (`.githooks/`, installed by `npm install`).
- `update-skill` skill: the workflow for refreshing a vendored skill from upstream (clone, check license and local edits, replace pristine) and for recalibrating a personal-voice skill against the author's posts.
- `humanizer` skill replaced with upstream v3.1.0 (blader/humanizer, MIT; 26 patterns in six sections, no-fabrication rule), copied directly with its LICENSE. `human-writer` skill recalibrated against 45 human-authored posts (zero em dashes, high contraction and first-person rate, about half the AI bold rate, rare `---` and conclusion headings) with a re-runnable `scripts/calibrate.py`.
- Thumbnails are now required: AGENTS.md rule 5 and a `check:content` rule fail on a post with no `image`, no `imageAlt`, or a missing image file (the template is exempt).
- CRTBench follow-up post (hidden draft) with its own thumbnail, split out of the MarioBench draft.
- `sketches` skill Part C (Excalidraw: pinned `mcp-excalidraw-server@2.0.0`, headless-Firefox workflow, librsvg font caveat, `utils/chart-to-excalidraw.mjs`), plus notes on the `llama-swap` :8080 port clash and orphaned `llama-server` processes.

### Changed
- Overfit-engines post: voice pass (no em dashes, straight quotes, contractions, far less bold, no thematic breaks, sentence-case headings), blockquote-as-quote and raw-HTML caption fixed, overclaims softened, engines linked, changelog added. The IQ3_S tier and NAS-archive notes moved to the Flash-Next post.
- MarioBench and CRTBench posts use a trailing `## Changelog` table (newest first, matching the template and other posts) instead of `{% update %}` blocks.
- MarioBench draft now covers only the five Mario implementations. The CRTBench tracks, Blind Vibe Arena, and community examples moved to the new post. The seam heading is gone, the method hedges are one callout, and the post history uses `{% update %}`. Tags are `AI` + `Games`.
- `progression_chart` now renders through the shared primitives: square, flat, single accent, no gradient or rainbow.
- Replaced ~230 lines of inline Tailwind/Alpine in the Qwen 27B vs Flash-Next post with two tables.
- Removed `rounded-*` / `shadow-*` classes from post images.
- NEAT framework post: dropped the ASCII architecture block in favour of the existing hand-drawn sketch.

### Fixed
- Frontmatter and changelog consistency: Qwen 27B vs Flash-Next `authored_by: hybrid`, three posts whose `updated` did not match the newest changelog row, and the Flash-Next changelog's row order.
- Feed cards: images in compact lexicon and note cards are no longer cropped by a 12rem cap; only the text after the image is clamped. Stream-card overflow is re-measured after images load. Images with no class no longer render `class="undefined"`.
- Lexicon entries no longer show the internal `lexicon` routing tag (also hides `til` and `now`).
- Note "Science is the History of Compression Progress": invalid `authored_by` (rendered Unclassified), 4 non-conforming tags, quote attribution, and two factual wording fixes.
- Overfit-engines post: wrong bandwidth arithmetic (75 GB/s ÷ 0.77 GB is ~97 tok/s, not 20), double-counted cache and MTP gains, DDR5/SSD spec mismatches, a `file:///` link, and several unsourced claims now hedged.

## [2.7.16] - 2026-09-29
### Added
- Snippets: Added missing Codex model troubleshooting for a lingering old app server, with version checks, restart commands, and model cache notes.

## [2.7.15] - 2026-09-28
### Added
- Uses: Added workstation desk station mapping to CasaKey homelab: Arch-Nemesis (Steam Deck, FX505, Yeti) and Big mAc (M1, M2, M3 Pro).
- Uses: Tagged homelab hosts with their assigned physical desk station badges.

## [2.7.14] - 2026-09-26
### Changed
- Guestbook: Upgraded sticky-note wall to dense masonry layout using `feed-masonry` and `feed-card` with 8px track granularity, eliminating stretched cards and uneven row gaps.
- Guestbook: Preserved paragraph breaks in notes using `white-space: pre-line`.
- Masonry: Enhanced `feed-masonry-script` to initialize immediately when DOM is interactive/complete and trigger layout on `document.fonts.ready`.

## [2.7.13] - 2026-09-25
### Added
- Blog: Published "Notes on AI (Unsorted)" (`src/posts/2026-09-25-notes-on-ai-unsorted.md`) with embedded images from the vault.
- Lexicon: Added "Sisyphean" definition, commentary, and editorial sketch illustration (`src/lexicon/sisyphean.md`).
- About: Added "Not writing down thoughts means starting all over." and "Goal in life is to be net positive." to Things I've Learned.
- About: Adopted Kepano's (@kepano, based guy) "Write once, publish everywhere / your personal site should be the source of truth" and "There are many like it, but this one is mine" as the site's foundational philosophy, and linked the NEAT stack post.

### Changed
- Blog: Formatted "Notes on AI (Unsorted)" as proper unordered bullet lists rather than collapsed blockquotes.
- Colophon: Kept the colophon strictly technical and craft-focused by keeping the personal writing philosophy exclusively on the About page.

## [2.7.12] - 2026-09-24
### Changed
- Notes: Refined Opus 5.5 note structure to keep only the `/wait-what` introduction and the concluding punchline on Claude's verbosity around the screenshot.
- Syndication: Enhanced thread paragraph-to-sentence splitting in `utils/syndicate-to-x.mjs` to strictly enforce the 280-character post limit across all sub-tweets.

## [2.7.11] - 2026-09-24
### Changed
- Notes: Distilled the Opus 5.5 note (`src/notes/2026-09-24-opus-5-5-and-wait-what.md`) to the author's direct verbatim take and concise human voice.

## [2.7.10] - 2026-09-24
### Added
- Syndication: Added `twitter-api-v2` integration and live OAuth 1.0a dispatch to `utils/syndicate-to-x.mjs` for thread publication, media upload, and automatic frontmatter linking.

## [2.7.9] - 2026-09-24
### Added
- Navigation / Footer: Added direct link to X profile (`https://x.com/krtychn`) with native SVG mark to the site footer alongside GitHub and LinkedIn, as well as to the single post author sidebar.
- Metadata: Updated Twitter/X creator and site meta tags to `@krtychn`.

## [2.7.8] - 2026-09-24
### Added
- Notes: Added a note on Claude Opus 5.5 replacing the `/wait-what` skill through higher communication density and leading directly with dollar impacts and root causes.
- Notes & Blog Posts: Added unified outbound syndication tooling (`utils/syndicate-to-x.mjs`, `npm run syndicate:note`, `npm run syndicate:post`) to preview/publish notes and blog posts as X threads or announcement tweets, with automatic canonical permalink embedding and media attachment.
- Notes: Added manual tweet ingestion tooling (`utils/ingest-tweet.mjs`) to fetch tweets, download media to `src/static/img/notes/`, and format standard linked markdown notes.
- UI: Added `tweet_url` external link support to single note headers and stream/list/wall card footers.
- SEO / Social Cards: Added 1200x630 Open Graph & Twitter card generator utility (`utils/generate-og-card.mjs`, `npm run og:card`) that composites dark editorial cards with uncropped monochrome sketches and typography. Updated `base.njk` with `ogImage` support and smart `twitter:card` fallbacks.
- Collection views: Added a shared accessible view toggle and persistent layout helper for collection pages.
- Notes: Added stream, compact list, and masonry wall views while keeping one semantic copy of every note.

### Changed
- Projects: Reworked the selected-project archive into a default masonry wall with a compact list alternative.
- Design language: Defined index, wall, shelf, and ledger page archetypes, documented when multiple views are warranted, and added the rules to the contributor playbook and UI smoke checks.
- Notes: Returned titles and note copy to the documented display-and-serif editorial type roles.

## [2.7.7] - 2026-09-24
### Changed
- Homepage: Renamed the activity section to “From the workbench” and the newsletter label to “Occasional notes.”

### Fixed
- Theme: Matched the light browser chrome color to the cobalt site accent.
- UI verification: Matched the homepage portrait check to the new halftone image.

## [2.6.17] - 2026-09-18
### Added
- Posts: Added a hidden draft tracing MarioBench to CRTBench, with eight game images, four genre tracks, initial Mario findings, local quantized Qwen context, community references, and evaluation/provenance limits.

## [2.6.16] - 2026-09-14
### Fixed
- Syntax highlighting & tables: Eliminated "black on black" inline code rendering in dark mode. Modernized `prism-twilight.css` by removing legacy TextMate inset box shadows, pitch-black `#141414` backgrounds, blurry text shadows, and awkward inline code wrapping. Updated inline code and table cell styles in `tailwind.css` to use elevated zinc surfaces with clean borders, completely unboxed table header code, and unboxed row header identifiers in table first columns.

## [2.6.15] - 2026-09-14
### Added
- Work-in-progress pages can now opt into a compact, corner-mounted construction notice with `underConstruction: true` frontmatter; `/uses/` is marked while it is being completed.
- The Uses page now has an image-based Fastfetch machine grid and a compact CasaKey homelab map.

### Fixed
- The mobile subscribe button now remains above iOS Safari's bottom browser controls.
- Homepage activity cards now stay within the mobile content column instead of creating horizontal page overflow.

### Changed
- Posts: Marked the three Qwen 3.8 local inference posts (August 19, 27, and 31, 2026) as draft.

### Fixed
- Tables: Fixed dark mode table rendering by adding explicit dark surface backgrounds and borders, aligning cell dividers with the zinc palette, refining subtle alternating row striping, normalizing inline code inside table headers to prevent button-pill wrapping, and tuning code badge contrast inside table cells.

## [2.6.14] - 2026-08-12
### Added
- Skills: Added a searchable publishing section for skill-file links, descriptions, provenance, tags, and personal notes.
- Notes: Added a comparison of the new Muse, Luna, and DeepSeek coding prices, including current subscription deals and an accompanying panic-button illustration.

### Changed
- Skills radar: Preserved the existing data-career visualization at `/skills-radar/` so `/skills/` can become the skill library.

## [2.6.13] - 2026-08-12
### Changed
- Status: Kept the public health summary focused on useful source availability and removed credential, runtime, cache, and raw error details.
- Quotes: Removed the internal fallback-provider label and corrected the page description.
- Footer: Made the copyright year follow the build year automatically.

### Fixed
- Build: Clean `_site` before production builds so removed and renamed routes cannot linger as ghost copies.
- Page list: Exclude non-rendered, hidden, template, and future-dated entries from the public URL inventory.
- Page list: Render stable titles for archived Now snapshots instead of exposing template expressions.
- Projects: Fetch up to 100 public GitHub repositories instead of silently truncating the table at 30.
- Status: Count the same explicitly tracked in-progress books shown on the Reading page.

## [2.6.12] - 2026-08-12
### Added
- Newsletter: Added a weekly, new-post-only digest with consented Netlify recipients, Resend delivery, duplicate suppression, test previews, and signed one-click unsubscribe links.

### Changed
- Newsletter: Clarified that quiet weeks produce no email and delivery is capped at one digest per week.

## [2.6.11] - 2026-08-12
### Changed
- Reading tracker: Renamed the learning progress interface and its controls around read and unread states.
- Support: Removed deployment configuration instructions from the public page.

### Fixed
- Projects: Restored the GitHub profile card and sourced contribution activity directly from GitHub when refreshing the cache.
- Bookmarks: Render each entry only in its assigned category instead of repeating every card in every category.

## [2.6.10] - 2026-08-09
### Added
- Blog template: Added a newest-first changelog section for documenting post updates.

### Changed
- Agent IDE post: Added the August 9, 2026 changelog entry alongside the tier-list update.

## [2.6.9] - 2026-08-09
### Added
- Agent IDE post: Added an updated tier list and pros/cons comparison for Ghostty, Zed, cmux, and the other evaluated workflows.

### Changed
- Agent IDE post: Added tier and SSH-support columns to the feature matrix and refreshed the recommendation for August 2026.

## [2.6.8] - 2026-08-09
### Changed
- Fonts: Added the self-hosted Caveat face for handwritten editorial annotations.

### Fixed
- Editorial annotations: Keep wide-screen notes in the text flow so long comments cannot overlap surrounding prose.

## [2.6.7] - 2026-08-09
### Added
- Guestbook: Synced five already-verified submissions and added verified-only and allowlisted approval modes to the guestbook skill.

### Fixed
- Profile image zoom: load a dedicated 1200px headshot when opening the homepage or post byline image, avoiding blurry upscaling of the 400px thumbnail.
- Reading: Accept cached Goodreads date strings, render ratings as stars, show manual start dates, and filter Currently Reading to explicitly tracked in-progress books.

## [2.6.6] - 2026-08-09
### Added
- Skill: Added `approve-guestbook-submissions` for verifying Netlify guestbook submissions and syncing them into the site's YAML data.

## [2.6.5] - 2026-08-08
### Changed
- Centralized hidden/future-content filtering and archive date parsing across Eleventy collections.
- Reused the shared HTML-to-text normalizer for feed summaries and word counts.

## [2.6.4] - 2026-08-08
### Changed
- Simplified external fetching around the Node 26 runtime by removing the redundant `node-fetch` and `axios` dependencies.
- Consolidated the photo importer’s shared AI-description, geocoding, slug, and coordinate helpers.
- Removed unused direct dependencies, the inactive Google Fonts plugin, and a stale Prism passthrough target.
- Kept feed-card styling under its dedicated component rules instead of inheriting a second surface definition.
- Excluded archived templates from Eleventy processing so the retired `/more-card/` page no longer ships or appears in the page inventory.
- Updated the one-off meme parser to write the current `ai-memes.yaml` schema instead of the retired filename and fields.

## [2.6.3] - 2026-08-08
### Changed
- Dependencies: Updated Eleventy Image and Sharp to patched major versions and pinned vulnerable WebC/TOC transitive dependencies to secure releases; the pnpm audit is now clean.

## [2.6.2] - 2026-08-05
### Changed
- Model tier list: Refreshed `src/_data/models.yaml` to the August 2026 lineup — added GPT-5.6 Sol/Terra/Luna, Claude Fable 5, Claude Opus 5, Kimi K3, Grok 4.5, GLM-5.2, MiniMax M2.7, Muse Spark 1.2, Qwen3.7-Max, and Qwen3.6-27B; reworked tier labels (S+ through D); expanded service list to 27 entries with current plan pricing.
- Assets: Mapped provider and service brand SVGs to the refreshed `models.yaml` identifiers so folio icons resolve instead of falling back to initial-letter placeholders.
- Folio: Updated the tier-list card copy from July to August 2026.

## [2.6.1] - 2026-07-31
### Added
- Projects: Added data-driven Current work and Coming soon sections with status cards.
- Projects: Added visual thumbnails and repository artwork for selected projects.

### Changed
- Dependencies: Updated Tailwind, Markdown parsing, OpenAI, and PostCSS, and patched transitive `form-data` and `undici` vulnerabilities.
- Projects: Added the public L3MS, ChirpType, and Assethetic projects; routed cartebase to its public data dashboard; and refreshed the project layout and descriptions.
- Tools: Updated ChirpType's description to include Windows support.

## [2.6.0] - 2026-07-27
### Added
- Support: Added a metadata-driven support page and call-to-action with a safe setup state until an external support URL is configured.
- Newsletter: Added a sticky subscribe action, homepage email form, and privacy-friendly Redis submission metrics.
- Snippets and learning: Added browser-local snippet favorites and learning progress controls.
- Monitoring: Added sampled Core Web Vitals collection and a monthly Lighthouse workflow.
- Internationalization: Added opt-in language metadata and alternate-link infrastructure; the Hindi proof page remains available in source for a future translation pass.
- Verification: Added generated-page UI checks for responsive post lists, easter eggs, metadata, structured data, and social-image integrity.

### Changed
- Home: Simplified Site Index hover states to a quiet title-color shift while retaining a clear keyboard focus outline.
- Internationalization: Temporarily disabled the Hindi proof page and language switcher until fuller translated content is ready.
- Assets: Switched first-party CSS and JavaScript to deterministic content-versioned URLs.
- Fonts: Removed unused font files and preloaded the active face, cutting the custom font payload by 74.5%.
- Local inference guide: Added a symptom-first path and evidence labels, corrected current llama.cpp defaults, trimmed generic material, and documented the research and visual decisions.
- TODO: Completed and reconciled the remaining repository backlog, including duplicate historical entries.

### Fixed
- Local inference evidence: Published complete evidence-shaped L3MS profiles and kept community submissions in a separate unranked schema and view.

## [2.5.1] - 2026-07-22
### Added
- Lexicon: Added "The IKEA Effect" entry with illustration.
- Memes: Imported 6 new AI memes to the folio.
- Vibes: Imported `x-axis-war-crimes` visual.
- Assets: Fetched authentic full-color official brand SVGs for all 11 providers (`src/static/assets/providers/`) and 7 services (`src/static/assets/services/`) with Eleventy passthrough copy to `/assets`.

### Changed
- Refactor: Renamed `src/_data/memes.yaml` to `src/_data/ai-memes.yaml` and updated media-import skill to support Lexicon target.
- Shortcodes: Converted raw markdown image syntax across 9 blog posts to custom Eleventy `{% image %}` shortcodes.
- Folio: Styled Quick answer block matching the reference mockup layout with star header, vertical recommendation list, and link anchor.

### Fixed
- Frontmatter: Trimmed post tags on `unforwarder-v2` and `wikibones` to adhere to the 2-tag max guideline.

## [2.5.0] - 2026-07-11
### Added
- Folio: Agentic Coding Model Tier List — a new folio page at `/folio/model-tier-list/` with tiered model cards, service comparison table, API pricing table, and cost calculator. Driven by `src/_data/models.yaml`.
- Skill: `update-model-list` skill for regenerating model YAML with current research.
### Changed
- Folio index: Updated with the new model-tier-list entry and revised copy.

## [2.4.7] - 2026-07-11
### Added
- Notes: Tightened Codex note with side-by-side screenshots and gateway-drug commentary.
### Changed
- CMS: Reduced blog tag limit from 4 to 2 to match site policy.
- Fonts: Removed remaining Google Fonts CDN links (Bricolage Grotesque, Caveat); switched to self-hosted fallback stacks.
### Fixed
- Config: Removed shadowed duplicate `min` filter in eleventy.config.mjs.

## [2.4.6] - 2026-07-09
### Changed
- Posts: Rebuilt desktop author and outline rails as wider in-flow columns on a dedicated post canvas, preserving a comfortable article measure without viewport overflow. Full-bleed tables now layer over the rails as they pass so the rails can remain sticky.

## [2.4.5] - 2026-07-09
### Added
- Notes: Added note on Codex $20/mo being the best value AI coding plan, with cropped usage screenshots.
### Changed
- Visual polish: Added a consistent accent focus ring, clarified the homepage stats block on mobile, expanded Recent Activity to align with the homepage grid, and strengthened directory-row interaction feedback.
- Reading: Increased long-form post copy size and line-height without changing the denser UI scale.

## [2.4.4] - 2026-07-03
### Changed
- More: Updated the site inventory with Lexicon, Tools, Watching, and the More self-reference while leaving folio subpages and redirect/success routes out.

## [2.4.3] - 2026-07-03
### Changed
- Status: Clarified local secret coverage, fallback-free build wording, full service freshness dates, and added an attention queue for active fallback events.

### Fixed
- Status: Hid the footer now-playing strip on `/status/` so Spotify fallback details are not duplicated below the operations report.

## [2.4.2] - 2026-07-03
### Changed
- Colophon: Refreshed the stack notes with a NEAT Framework post link, current-version copy, moving-parts summary, and removed the internal migration-process reference.
- Now: Split the page into written updates and pulled activity, with Reading and Watching sharing a two-column view capped at three items each.
- About: Reworked the Hobbies text into a scannable bullet list.
- Home: Swapped the At A Glance TIL counter for Snippets and renamed Quotes Saved to Quotations.

### Fixed
- Reading: Matched the manual Dune progress override to its Goodreads ID so current-reading progress renders on `/now/`.
- Now: Keep Workouts and Games visible with compact unavailable states when local API credentials or caches are missing.

## [2.4.1] - 2026-07-01
### Added
- SEO: Added sitemap index output plus separate post, snippet, and page sitemaps with absolute URLs.
- SEO: Expanded BlogPosting JSON-LD with article body excerpts, word counts, and ISO reading durations.
- Docs: Added an internal link audit note for the SEO cleanup pass.

### Changed
- SEO: Added `seoDescription` frontmatter for richer metadata while preserving brief on-page post descriptions, plus canonical/robots handling for draft, hidden, and redirect pages.
- Feed: Render external tool labels as non-link badges so they do not point to missing taxonomy pages.
- Raw exports: Included notes, reviews, and lexicon pages in `raw.txt` generation when they expose the copy-as-markdown control.
- AGENTS.md, CLAUDE.md: Documented the 5-10 commit batch-push cadence to conserve Netlify build minutes.

### Fixed
- Links: Cleaned up stale internal links and missing image requests found during the generated-site audit.

## [2.4.0] - 2026-07-01
### Added
- Status: Expanded `/status/` into a denser reliability dashboard with API coverage, tracked build health, performance metrics, and recent fallback/error logs.
- Logging: Added lightweight build-time status event logging for data fetch fallbacks and structured runtime error logs for Netlify functions.

### Changed
- TODO: Marked the Reliability / Status dashboard and logging items complete.

## [2.3.9] - 2026-06-29
### Changed
- TODO: Added a consolidated canonical backlog merged from the TODO, audit docs, testing notes, and local LLM guide roadmap.

## [2.3.8] - 2026-06-28
### Added
- Status: Added a build-time `/status/` page for external service health, cache cadence, and fallback visibility.
- Newsletter: Added a dedicated `/newsletter/success/` confirmation page.

### Changed
- Newsletter: Redirect successful Netlify form submissions to the confirmation page.
- TODO: Converted the loose Buy Me a Coffee note into a deferred checklist item.

### Fixed
- notes: Capped images on the notes index so inline media stays compact in the archive view.
- post.njk: Exposed upvote loading state with `aria-busy` and disabled duplicate clicks while requests are in flight.
- archive.njk, feed.njk, snippets.njk: Added the shared accent focus affordance to search inputs.

## [2.3.7] - 2026-06-26
### Fixed
- notes: Restored the single-note page title scale by overriding the not-prose heading reset for note entry headings.

## [2.3.6] - 2026-06-26
### Changed
- notes: Added a Simple Analytics migration PS to the small blog spike note.

### Fixed
- note.njk, tailwind.css: Capped note images so screenshots and inline media do not stretch across the full reading column.

## [2.3.5] - 2026-06-26
### Added
- Homepage: Added a restrained live-typing topic line under the intro headline, with reduced-motion and no-JS fallbacks.
- notes: Added a short milestone note about the local LLM post reaching roughly 14k views and the site crossing 5k users.

## [2.3.4] - 2026-06-26
### Fixed
- note.njk, tailwind.css: Restored full-size note entry headings by preventing the generic site-content heading rule from overriding the note title style.

## [2.3.3] - 2026-06-25
### Added
- quant-eval-stack.svg: Added a compact visual for reading quantization metrics from fit checks through workload validation.

### Changed
- 2026-06-12-local-llm-optimization.md: Trimmed the coding-workload section, tightened quant/QAT/iMatrix/IQ guidance with Unsloth Dynamic and ikawrakow notes, and added compressed GLM-5.2 PPL/KLD guidance for quant selection.
- docs/local-llm-optimization-roadmap.md: Added a section-by-section research/image prompt loop to reconcile sources and visuals against the guide before the final brevity pass.

## [2.3.2] - 2026-06-25
### Changed
- 2026-06-12-local-llm-optimization.md: Implemented Phase 2 additions covering coding-workload metrics, n-gram speculative decoding test recipes, controlled ubatch sweeps, ROCm/HIP and dynamic backend builds, CUDA architecture guidance, iMatrix/IQ quant notes, and a multi-GPU primer.
- docs/local-llm-optimization-roadmap.md: Marked Phase 2 guide work complete while keeping unbenchmarked n-gram speedups as pending L3MS evidence.

## [2.3.1] - 2026-06-25
### Added
- Reading and Watching: Added compact book-cover and film-poster thumbnails on `/reading/`, `/watching/`, and the relevant `/now/` snippets, with styled placeholders for manual entries without artwork.

### Changed
- Letterboxd: Parse poster artwork from RSS descriptions so dated diary entries render with visual context.
- Goodreads: Fall back from large cover URLs to standard cover URLs when needed.

## [2.3.0] - 2026-06-24
### Added
- Watching: Added a cached Letterboxd film diary at `/watching/`, plus recent films and ratings on `/now/` with optional manual entries and overrides.

## [2.2.1] - 2026-06-24
### Changed
- L3MS post: Reframed the 12GB benchmark story around the complete download, build, benchmark, serving, TUI/CLI, and dashboard workflow behind the results.

## [2.2.0] - 2026-06-24
### Added
- Reading: Synced public Goodreads shelves into `/reading/` and `/now/` with cached build-time fallbacks and manual additions or overrides.
- Now: Added `nowPage.yaml` as a fill-in-ready source for highlights and updates, and archived the previous page snapshot.

### Changed
- Reading: Made Kindle progress optional so Goodreads books without a manual percentage render cleanly.
- Upper Midrange Is the Place to Be: Corrected the Ars forum attribution and reframed the essay around the RTX 4070, base PS5, Logitech M720, MacBook Air, thrifted Blu-ray player, and cheap-bike learning path.

## [2.1.1] - 2026-06-24
### Fixed
- loganime-test-v1-stamp-trim.png: Replaced the narrow horizontal film strip thumbnail with a square-ish 2x2 contact sheet sketch to prevent it from rendering too small in archive lists.

## [2.1.0] - 2026-06-24
### Added
- Reviews: Added a dedicated `/reviews/` collection and editorial index for product reviews and buying articles.
- Upper Midrange Is the Place to Be: Revived the hidden 2025 draft as the section's opening essay on learning hobbies through cheaper gear and shopping below the flagship tier.
- Netlify CMS: Added review fields for entry type, product, category, price paid, rating, verdict, authorship, and a maximum of two tags.

### Changed
- Navigation: Added Reviews to the site directory and footer, with redirects from the draft's former `/blog/` URL.

## [2.0.38] - 2026-06-22
### Changed
- 2026-06-12-local-llm-optimization.md: Restored the opening statement that the guide's scope is intentionally wide.

## [2.0.37] - 2026-06-22
### Changed
- 2026-06-12-local-llm-optimization.md: Rewrote the Phase 1 corrections in the post's direct, practical voice while keeping the factual fixes intact.

## [2.0.36] - 2026-06-22
### Added
- docs: Added a phased roadmap for testing and extending the local LLM optimization guide.

### Changed
- 2026-06-12-local-llm-optimization.md: Preserved the existing title while narrowing the tested scope, corrected modern mmproj fitting behavior, separated target and draft KV-cache guidance, removed the stale `LLAMA_SET_ROWS` recommendation, and made CUDA graph optimization an explicit A/B test.

## [2.0.35] - 2026-06-22
### Fixed
- eleventy.config.mjs, tailwind.css: Keep Markdown tables using native table layout on mobile and move horizontal scrolling to an accessible wrapper, preventing columns from collapsing into unreadable slivers.

## [2.0.34] - 2026-06-22
### Fixed
- eleventy.config.mjs, feed-card.njk: Generate optimized feed thumbnail assets asynchronously in the feed collection, then render their metadata through a synchronous shortcode so Nunjucks macros cannot corrupt surrounding card markup.

## [2.0.33] - 2026-06-21
### Fixed
- tailwind.css: Narrowed the picture centering CSS rule to match only post-body or site-content article containers (such as TILs and Notes), resolving unintended 1.5em margins on thumbnails in blog post lists.

### Changed
- 2026-06-12-gemma-4-26b-qat-mtp.md: Moved the Gemma 4 QAT + MTP post to the `local-inference/` series directory.
- src/_redirects: Configured 301 redirects to map visitors from the old blog post URL `/blog/gemma-4-26b-qat-mtp/` to the new series folder URL `/blog/local-inference/gemma-4-26b-qat-mtp/`.

## [2.0.32] - 2026-06-21
### Changed
- folder.njk, tags.njk: Migrated from raw styling headers to the shared page-header component to standardize eyebrow text, title sizes, description styles, and item count badges.
- posts: Condensed ik_llama.cpp section in the local LLM reference guide to a brief advanced disclaimer.
- docs: Checked off all completed tasks across audit files and organized lists to bring unchecked items to the top.

### Fixed
- postslist.njk: Aligned the folder and tag list views with the main archive list layout. Updated list items to use standard typography classes (`editorial-title-link`, `editorial-support-compact`), correct date formatting filters (`readableDate`, `htmlDateString`), correct responsive grid breakpoints, and featured badges.

## [2.0.31] - 2026-06-21
### Changed
- 2026-06-12-local-llm-optimization.md: Added a problem-based reading map, centralized safe starting profiles, and a consolidated warning for vision headroom, CUDA graphs, Intel E-cores, and MTP KV precision.

### Fixed
- 2026-06-12-local-llm-optimization.md: Corrected the dense-model jump from section 10 to section 11.

## [2.0.30] - 2026-06-21
### Changed
- netlify.toml: Switched build command to `npm run build`. This completely bypasses the Corepack `pnpm` EACCES permission issue, while still using the dependencies installed by `pnpm` during Netlify's initial setup phase.

## [2.0.29] - 2026-06-21
### Fixed
- package.json: Remove redundant `pnpm exec` from scripts, referencing binaries like `eleventy` and `tailwindcss` directly. This prevents `npm-run-all` from attempting to spawn nested `pnpm` processes that trigger EACCES permissions issues with the Corepack cache on Netlify.

## [2.0.28] - 2026-06-21
### Fixed
- netlify.toml: Enable corepack and prepare/activate pnpm@11.5.0 in the build command to prevent permission denied errors during Netlify build.

## [2.0.27] - 2026-06-21
### Fixed
- eleventy.config.mjs, post listing templates, tailwind.css: Generate responsive AVIF/WebP post thumbnails at their rendered sizes instead of downloading full-resolution source images, while preserving the homepage thumbnail layout through the generated picture wrapper.

## [2.0.26] - 2026-06-21
### Fixed
- tailwind.css: Let table columns size to their content while keeping headers and first-column labels or dates on one line, preventing clipped headings and wrapped changelog dates.


## [2.0.25] - 2026-06-12
### Fixed
- postslist.njk: Restored post thumbnails (sketches) in folder and tag views.

## [2.0.24] - 2026-06-12
### Added
- battle-of-the-image-generators-stamp-trim.png: Generated and normalized transparent monochrome sketch thumbnail for the "Battle of the Image Generators" post.
- loganime-test-v1-stamp-trim.png: Generated and normalized transparent monochrome sketch thumbnail for the "I Tried to Ghiblify a Trailer - Loganime" post.

### Changed
- 2026-05-17-battle-of-the-image-generators.md: Wired the new scoreboard sketch.
- 2026-05-17-loganime-test-v1.md: Wired the new Ghibli film strip sketch.

## [2.0.23] - 2026-06-12
### Added
- running-gemma-4-mtp-locally-stamp-trim.png: Generated and normalized transparent monochrome sketch thumbnail for the "Running Gemma 4 MTP locally on 12GB VRAM" post.
- gemma-4-26b-qat-mtp-stamp-trim.png: Generated and normalized transparent monochrome sketch thumbnail for the "Gemma 4 26B QAT + MTP" post.
- the-12gb-vram-miracle-l3ms-stack-stamp-trim.png: Generated and normalized transparent monochrome sketch thumbnail for "The 12GB VRAM Miracle" post.
- ultrafast-gemma-4-12b-stamp-trim.png: Generated and normalized transparent monochrome sketch thumbnail for the "Ultrafast Gemma 4 12B QAT + MTP" post.

### Changed
- 2026-06-12-local-llm-optimization.md: Linked the existing `local-llm-optimization-stamp-trim.png` thumbnail sketch.
- 2026-05-17-running-gemma-4-mtp-locally.md: Wired the new MTP network nodes sketch.
- 2026-06-12-gemma-4-26b-qat-mtp.md: Wired the new speedometer and GPU card sketch.
- 2026-06-12-the-12gb-vram-miracle-l3ms-stack.md: Wired the new warped server rack sketch.
- 2026-06-12-ultrafast-gemma-4-12b.md: Wired the new lightning microchip sketch.

## [2.0.22] - 2026-06-12
### Changed
- the-12gb-vram-miracle-l3ms-stack.md: Hidden the post from public collections and feed by setting `hidden: true` in the front matter.

## [2.0.21] - 2026-06-12
### Added
- local-llm-optimization-stamp-trim.png: Generated and normalized transparent monochrome sketch thumbnail for the "Local LLM Inference Optimization: The Complete Guide" post.

### Changed
- startHere.yaml: Swapped "The NEAT Framework" featured post on the homepage with the new "Local LLM Inference Optimization: The Complete Guide" post.
- local-llm-optimization.md: Wired the newly generated sketch image and alt description into the post front matter.

## [2.0.20] - 2026-06-12
### Fixed
- startHere.yaml: Fixed featured post thumbnail for the AI writing tool post to display the sketched monochrome stamp instead of the page screenshot.

## [2.0.19] - 2026-06-12
### Added
- robots.txt.njk: Created dynamic robots.txt template to prevent crawler indexing waste on utility/archive pages.
- Frontmatter descriptions: Added unique description metadata to top-level pages (index, projects, gallery, cv, vibes, quotes, now, games, workouts, tools).

### Fixed
- versions.json: Fixed version mismatch by aligning JSON version metadata with the latest release.
- newsletter.njk: Fixed trailing stray markup fragment (pt>) at the end of the template file.
- steam.js, strava.js: Implemented resilient cache-fallbacks in case API tokens are missing or remote requests fail.

## [2.0.18] - 2026-06-12
### Added
- fetchWithFallback.js: Created a centralized API fetching utility under `src/_utils/` that enforces timeouts and gracefully recovers expired cache or fallback data.
- stats.njk: Introduced an authorship statistics block and a chronological timeline of recent writings to show the breakdown of human vs. AI-assisted vs. AI-generated contents.

### Changed
- eleventy.config.mjs: Registered the new `computeAuthorship` and `writingsTimeline` Nunjucks filters.
- spotify.js, steam.js, strava.js, github.js: Refactored remote data modules to fetch through the centralized `fetchWithFallback` utility.
- post.njk: Enhanced next/previous navigation to be series-aware, navigating within the current series collection (e.g. `agents`) when applicable.
- breadcrumbs.njk: Restored breadcrumbs on mobile views with smart ellipsis truncation (`... > Parent > Current`) and title overflow safety.
- base.njk: Added keyboard navigation (left/right arrows) and visible focus outlines to the desktop theme picker slider, and added tap-to-cycle labels to the mobile picker.

## [2.0.17] - 2026-06-12
### Changed
- gemma-4-26b-qat-mtp.md: Added "Testing the QAT Compromise: Upcoming Benchmarks" section to outline plans for comparing the QAT model's accuracy/constraint-following against standard quants using the new acrostic sonnet and chessboard SVG tests.

## [2.0.16] - 2026-06-12
### Added
- Created `src/prompts/acrostic-june-sonnet.md` to document the Shakespearean June Sonnet test prompt (evaluating AI reasoning and creativity under acrostic, rhyme scheme, and line count constraints).

## [2.0.15] - 2026-06-12
### Changed
- feed-card.njk: Moved type/hidden/authorship badges to the trailing (right) column in the `list` variant so they no longer interrupt the title; updated the grid to `[date] [title] [badges]` order.
- tailwind.css: Changed `.feed-list-row` grid columns from `4rem 8.75rem 1fr` to `4rem 1fr auto` and set `align-items: center` to vertically center the badge column alongside the title.

## [2.0.14] - 2026-05-17
### Added
- Added generated transparent monochrome thumbnail sketches to the remaining non-template blog posts.
- Added posts for the image-generator comparison and Loganime still-frame trailer experiment.

### Changed
- post.njk: Reduced hero/sketch image max-height from `30rem` to `18rem`; switched to `w-auto` so images scale to content rather than stretching full-width; tightened top margin from `mt-4` to `mt-2`.
- tailwind.css: Prose body image constraints moved out of `@layer components` so they win the CSS cascade; `max-height: 20rem` caps tall images while wide/landscape images can fill up to `44rem`; removed border from prose images to eliminate the double-line caused by image border + `hr.divider-gradient` stacking; cut `figure` vertical margin from `2.5rem` to `0.75rem`.

## [2.0.13] - 2026-05-16
### Removed
- Deleted stale one-off refactor, scratch migration, and GitHub probe scripts.

## [2.0.12] - 2026-05-16
### Changed
- Flattened the site background to a cleaner bone-white paper color and removed the light/dark gradient and noise overlays.
- Shifted homepage, page headers, notes, post pages, navigation/footer spacing, and shared surfaces toward a denser Plus Jakarta Sans/JetBrains Mono editorial pass.
- Updated the homepage eyebrow and bio copy around analytics, local AI, homelabs, and internet archives.
- Simplified the homepage below the hero by removing duplicate featured and popular-post modules while keeping Featured Posts, Site Index, Recent Activity, and Quote of the Day.
- Renamed the homepage Start Here section to Featured Posts, added unframed right-aligned thumbnails to those curated links, and restored Quote of the Day as the final homepage block.
- Tightened the homepage Site Index two-column layout by keeping counts close to their labels.
- Reused the existing feed grid card view for the capped homepage Recent Activity section.
- Improved mobile table rendering with horizontal scroll, tighter cells, edge hints, and sticky first columns for comparison tables.
- Replaced emoji status markers in the Agent IDE comparison table with inline Feather icons.
- Updated the post template with the Feather status-icon pattern for future comparison tables.

## [2.0.11] - 2026-05-08
### Added
- Added generated transparent monochrome thumbnail sketches to 22 existing posts.

## [2.0.10] - 2026-05-07
### Fixed
- Filtered out private repositories natively from `github-card.js` and `github.js` data fetches to prevent them from inflating GitHub Card statistics or appearing in the "Projects on GitHub" feed when built with an authenticated token.
- Removed manually curated private repositories (`truthshield` and `muninn`) from `projects.yaml` to prevent them from publishing to the Projects list.

## [2.0.9] - 2026-05-07
### Changed
- Renamed the "Grandiloquent" section to "Lexicon" everywhere: directory (`src/grandiloquent/` → `src/lexicon/`), page (`/grandiloquent/` → `/lexicon/`), data file, feed collection variable, item type string, CSS badge class (`badge-type-grandiloquent` → `badge-type-lexicon`), feed filter button, footer nav link, and all template references.

## [2.0.8] - 2026-05-04
### Added
- Added a unique transparent monochrome thumbnail sketch for the draft Wikibones post.

## [2.0.7] - 2026-05-04
### Changed
- Humanized the draft Wikibones post by tightening generated-sounding phrasing and bumping its updated date.

## [2.0.6] - 2026-04-30
### Added
- Added editorial post shortcodes for semantic callouts, dated inline updates, definition popovers, and true sidenotes.
- Added `docs/BLOG_POST_FEATURES.md` as the canonical feature inventory for future post-authoring and agent cleanup work.

### Changed
- Migrated obvious legacy blockquote callouts in existing posts to the new editorial callout/update primitives.
- Removed stale unused annotation/margin-note CSS utilities and the obsolete `statblock` documentation reference.
- Updated the design language guide with the current post-level editorial primitives.

## [2.0.5] - 2026-04-30
### Added
- Added Markdown footnote support for inline references (`[^id]`) and definitions (`[^id]: note`) with compact endnote styling in the site's editorial typography layer.

### Changed
- Hidden content now renders in local/dev builds with explicit "Hidden" labels in post pages, archive listings, feed cards, tag pages, and search.
- Production builds continue to exclude `hidden: true` content from page output, collections, tags, search, and raw text exports.

## [2.0.4] - 2026-04-25
### Added
- Created `src/notes/_template.md` for standardized note creation with `hidden: true` by default.

### Changed
- Standardized frontmatter across all existing notes (layout, authored_by, permalink, date format).
- Updated `eleventy.config.mjs` to include `description` and `tags` in the note feed mapping for consistent card rendering.

## [2.0.3] - 2026-04-25
### Fixed
- Fixed the masonry layout in the unified feed's grid view by restoring the missing `feed-masonry` class to the grid container and ensuring all items possess the `.feed-card` class required by the layout script.
- Standardized `feed-card.njk` class names to match existing `tailwind.css` tokens (`feed-card-full`, `feed-card-stream`).

## [2.0.2] - 2026-04-25
### Added
- Added a unique monochrome hero sketch for "What Obsidian Shouldn't Be" following the blog-sketch editorial workflow.

## [2.0.1] - 2026-04-25

### Changed
- Standardized content attribution across the site by moving manual attribution HTML into frontmatter metadata (`author`, `source`) and natively rendering it in the post layout and feed cards (matching the Quotations style).
- Refined the "Grandiloquent" list page by tightening whitespace and integrating the new dynamic attribution rendering.
- Renamed the "Grandiloquent" filter pill to "Lexicon" in the feed UI to match the card badge text.
- Filtered out the internal `grandiloquent` tag from rendering visibly in post metadata.

### Fixed
- Fixed an issue where `/now/` updates and notes were appearing as empty blocks in the stream feed by correcting how Eleventy passes their `templateContent` in the data cascade.

## [2.0.0] - 2026-04-24

### Added
- Docs: Added a repeatable workflow for bringing older pages onto the new design language without one-off typography patching.

### Changed
- `colophon.njk`: Rewrote the colophon around the current archive/workbench design language, updated the stack/fonts notes, and added an explicit redesign history that tracks this release as major redesign #6.
- Promoted the ongoing redesign line to `2.0.0` to mark the archive/workbench reset as a fresh visual baseline rather than another incremental polish pass.

## [1.9.30] - 2026-04-24

### Changed
- Added reusable editorial typography primitives for section labels, titles, support copy, meta links, footer navigation, and `/now/` prose so broader cleanup passes stop depending on one-off utility stacks.
- Carried the new type layer through `archive.njk`, the footer mega nav, and the `/now/` page plus its workout/game snippets so those sections no longer fall back to the older default UI text treatment.

## [1.9.29] - 2026-04-24

### Added
- `docs/DESIGN_LANGUAGE.md`: Added a working design-language guide covering typography roles, density, surfaces, anti-patterns, and implementation rules for future redesign passes.

## [1.9.28] - 2026-04-24

### Changed
- Promoted the homepage Recent Activity block from utilitarian feed rows to a denser editorial contents list by giving entries stronger display typography, better vertical rhythm, and less truncation.
- Carried the same typography system into the notes index and note layout so `/notes/` and individual note pages no longer fall back to the older plain UI text treatment.

## [1.9.27] - 2026-04-24

### Changed
- Applied the editorial type layer more broadly across post-page support chrome: breadcrumbs now use the mono uppercase header treatment, and draft/AI notices, sidebar copy, outline links, and conversation prompts now inherit the same serif support-copy styling as the rest of the redesign.

## [1.9.26] - 2026-04-24

### Changed
- Carried the homepage editorial type system through the remaining support copy so selected-work notes, featured descriptions, and site-index descriptions no longer fall back to the plain UI sans.

## [1.9.25] - 2026-04-24

### Changed
- Reworked the lower homepage into a cleaner four-block grid so featured writing, recent activity, quote of the day, and popular posts each get their own space.
- Renamed the user-facing “Blog” section to “Writing” across homepage labels, navigation, breadcrumbs, footer links, and the archive page while keeping the `/blog/` URL stable.
- Tightened the homepage site index to six more intentional sections and moved its labels onto the display type so it stops falling back to the older UI font.

## [1.9.24] - 2026-04-24

### Changed
- Swapped the ruled notebook treatment for a lighter textured-paper background that feels closer to an archive page than a startup landing page.
- Reworked the editorial typography stack so display headings use `et-book`, body copy uses `Crimson Pro`, and shared page headers/posts inherit the same print-like hierarchy.
- Renamed the homepage featured/collection language from “Essay” to “Blog” and restored the shorter personal bio copy on the homepage.
- Brought `post.njk` further into the new system with squarer author/media chrome, flatter comment and reaction controls, and cleaner next/previous navigation.

## [1.9.23] - 2026-04-24

### Added
- `startHere.yaml`: Added a curated homepage canon used by the new Selected Work index section.

### Changed
- Reworked the shared site design language away from rounded glassy cards toward sharper, denser editorial surfaces with mono labels, flatter controls, and paper-like ruled backgrounds.
- Rebuilt the homepage as an index of work and thinking: denser intro, at-a-glance counts, Selected Work, Site Index, Featured Blog, Recent Activity, and Signal/Popular sections.
- Tightened navigation and footer chrome to match the new archive/workbench feel instead of app-style controls.

### Fixed
- `feed-card.njk`: Removed a duplicated macro tail that was breaking Nunjucks parsing for `/feed/` during Eleventy builds.

## [1.9.22] - 2026-04-24

### Fixed
- Converted `about.md`, `more.md`, `colophon.md`, `now-archive.md`, and `folio/radiohead/links.md` to `.njk` - the markdown processor was wrapping Nunjucks-rendered `page-header` HTML in invalid `<p>` tags, causing horizontal indentation on the heading.
- feed-card.njk: Loosened quotation clip threshold from `max-h-32` to `max-h-44` so more quote text is visible before the fade overlay.

## [1.9.21] - 2026-04-24

### Added
- cv.njk: Full page redesign using site-consistent `.surface` cards, `page-header` component, feather icon section headings, tech/domain badge pills, and contact strip - replaces raw HTML tables and inline styles.

### Changed
- base.njk: Rebalanced footer mega-menu - moved Games, Workouts, Listening, and Life in data from the overloaded EXPLORE column into ABOUT ME for even distribution.
- base.njk: Changed Vibes nav icon from `music` to `image` (visual/meme collection, not music).
- post.njk: Moved AI Assisted / AI Generated notice banner from below the copy-markdown button to immediately after the Draft notice, grouping all post-status notices together at the top of the article header. Uses `.surface surface-compact` styling for visual consistency.

### Fixed
- feed-card.njk: Fixed quotation author/source attribution being clipped by `overflow-hidden` in grid view. Quote text now clips independently in its own `max-h-32` container while author name and source are always visible below it.

## [1.9.20] - 2026-04-24

### Changed
- Standardized the visual language of remaining legacy custom box containers (Newsletter form, Guestbook submission, Search results, 404 hints, EthicalAds wrappers, and Post sidebar boxes) to use the cohesive `.surface` component design system (glassmorphism backgrounds, standard rounded borders, and subtle box-shadows).

## [1.9.19] - 2026-04-24

### Added
- Added a distinct `.badge-featured` utility class utilizing an amber color palette to visually separate the "Featured" post from standard "Pinned" posts.

### Changed
- Replaced the text "Pinned" and the unicode star (★) with a `bookmark` Feather icon across all pinned badges to visually distinguish them from Featured items.

### Fixed
- Resolved an Eleventy data cascade collision where the global `featured.js` object erroneously shadowed boolean `featured` frontmatter flags, restoring correct Featured post selection and styling on the homepage.
- Renamed the global `featured.js` data file to `featuredItems.js` to avoid namespace collisions with local post fields.

## [1.9.18] - 2026-04-22

### Changed
- Refactored `/folio/ai-memes` to be fully config-based, migrating hardcoded grid cards to a dynamic Eleventy loop driven by `src/_data/memes.yaml`.
- Updated `media-import` skill to append AI meme configurations sequentially to YAML rather than directly injecting HTML blocks.

## [1.9.17] - 2026-04-22

### Changed
- Introduced a shared `page-header` component and applied it across major archive, collection, utility, and project pages to unify section intros.
- Standardized badge and metadata styling across blog, feed, snippets, TIL, quotations, workouts, and project listings with reusable badge primitives.
- Consolidated card/surface styling around shared surface classes so featured modules, feed cards, side panels, and GitHub sections feel visually related.

## [1.9.16] - 2026-04-22

### Added
- Added a monochrome Notion-style blog sketch image pack under `src/static/img/blog-sketches/`.
- Added `docs/BLOG_SKETCH_IMAGES.md` documenting a unique transparent per-post image workflow.
- Added `.agents/skills/blog-sketches/` with a reusable style guide and transparent sketch prep helper.
- Added optional post image rendering for article lead images, feed cards, featured posts, and blog archive thumbnails.


## [1.9.15] - 2026-04-19

### Added
- Added manual guestbook entries to the `guestbook.yaml` data file.

### Changed
- Updated `cost-effective-coding-agents` post with 2026 market changes (Opus 4.7, Qwen Code OAuth, Amp status) and added Stack Blueprints and Routing Rules.
- Grouped all local AI inference and benchmark posts under a new `local-inference` series folder. Added backward-compatible 301 redirects to `src/_redirects` to retain their original URLs.
- Established `agents` and `homelab` series folders, grouping related posts. Added `giscusTerm` frontmatter overrides to retain original discussion threads.
- Dismantled broad `tech` and `personal` folders into standalone tagged posts.
- Added `docs/TAXONOMY.md` to formalize the difference between Series (folders) and Tags.

## [1.9.14] - 2026-04-04

### Added
- 4 new quotes added to the Quotes collection (Anonymous, David Foster Wallace, Nassim Nicholas Taleb, Douglas Adams).
- 10 new Agent Tick (AI memes) cards added to the folio.
- 9 new vibes screenshots added to the vibes collection.
- 4 original local photos imported with accurate EXIF tracking and metadata.

### Changed
- Unified media ingestion skill (`.agents/skills/media-import/SKILL.md`) established, defining standard pipeline logic for processing raw files from the `inbox/` into `photos.yaml`, `vibes`, and `ai-memes`.
- Enforced MD5 hashing for photography imports to deduplicate uploads against previously ingested local photos.
- Radiohead visual archive imagery fully migrated from root images folder directly into `src/static/img/folio/radiohead/` for better isolation.

### Added
- Created Prompt Library page (`/prompts/`) with prompts collection for testing language models.
- Added first prompt: "Bouncing Balls in Spinning Heptagon" - complex physics simulation challenge.
- Added short introduction to Gemma 4 26B-A4B post highlighting key features and model capabilities.
- Added folio page dates documentation in `docs/instructions.md` to clarify that dates are permanent and manually controlled.

### Changed
- Moved utility scripts (`add-photo.mjs`, `bulk-add-photos.mjs`, `check-engagement-merge.mjs`, `remove_em_dashes.py`) from root to `utils/` directory.
- Updated package.json script references to point to new `utils/` location.
- Updated documentation references in `.github/copilot-instructions.md` and `AGENTS.md` to reflect new script paths.
- Linked bouncing balls prompt from Gemma post benchmarks section.

## [1.9.12] - 2026-03-24

### Changed
- Agent Tick folio caption QA pass: refined several meme titles/captions for clearer, less generic copy while preserving the original tone.
- Improved Agent Tick meme media accessibility by tightening alt text wording and adding an explicit `aria-label` on the video card.

## [1.9.11] - 2026-03-23

### Added
- Search page now supports type/tag/year filters with URL state sync and sort controls (relevance/newest/oldest).
- Home page now shows a “Popular posts” section based on Redis-backed upvote totals.
- Blog archive now includes year jump links with grouped year headings for easier browsing.
- Added print-focused styles to improve readability and remove non-essential UI in printed output.

### Changed
- Search index payload was reduced by truncating embedded content in the client-side index.
- Search result tag links now route snippet tags to `/snippets/tags/{slug}/` and post tags to `/tags/{slug}/`.
- Theme-color handling is now centralized to one dynamic meta tag synced with accent color and dark mode.
- Steam and Strava data fetch modules now use quieter logging and cleaner cache-read handling.

### Fixed
- Strava cache reads now await `AssetCache.getCachedValue()` for both token and activities, preventing stale/invalid-cache flow issues.
- Removed unused legacy `src/_data/stats.js` module to avoid stale estimate-based data paths.

## [1.9.10] - 2026-03-23

### Changed
- GitHub repos data fetch now persists successful responses to Eleventy `AssetCache` and falls back to cached data when live fetches fail.
- Spotify and QOTD data modules now use quieter, safer logging (no token/payload dumps), while preserving existing data fallbacks.
- Aligned top-level `sharp` dependency to `^0.33.5` to match `@11ty/eleventy-img` and reduce duplicate libvips runtime warnings.

### Fixed
- Prevented accidental generation of the placeholder `/now/archive/YYYY-MM-DD/` page by disabling permalink output in `src/now/archive/_template.md`.
- Removed stale `.DS_Store` artifacts from `src/folio` source tree.
- Synced `docs/TODO.md` status for already-implemented items: stats density updates, lazy image loading, post TOC, and blog post JSON-LD.

## [1.9.9] - 2026-03-18

### Changed
- Pinned post indicators are now icon-only (★) across blog archive list view, blog grid view, and feed cards (list/grid), removing the extra `Pinned` text label.

## [1.9.8] - 2026-03-18

### Added
- Agent Tick folio now tracks and displays a live visitor view counter using the existing Netlify `upvote` function (`trackView=true`), aligned with the Radiohead folio pattern.

## [1.9.7] - 2026-03-18

### Changed
- Agent Tick UI copy now uses a terminal prompt glyph (`❯`) instead of `//`, and the main header title now includes a tick icon next to `TICK`.

### Fixed
- Deduplicated AI meme media by file hash and removed older long-caption duplicate cards/assets.

## [1.9.6] - 2026-03-18

### Changed
- Hidden `Unforwarder v2: Kill the Noise, Save the Memories` from public collections/feed while keeping its direct URL accessible.

## [1.9.5] - 2026-03-18

### Added
- AI memes folio: 11 new memes added (total: 14 entries)
- Video support for folio memes with inline playback (click to play/pause)

### Changed
- AI memes folio: Updated permalink from `/folio/ai-memes/` to `/folio/agent-tick/`
- AI memes folio: Improved captions - replaced text-copying descriptions with concise, witty titles

### Fixed
- Folio index now points to the Agent Tick canonical URL (`/folio/agent-tick/`) and legacy `/folio/ai-memes/` links redirect correctly.
- GPT-OSS optimization post cleanup: removed leaked merge-conflict markers (`<<<<<<< HEAD` / branch tail) from the published content.

## [1.9.4] - 2026-03-17

### Added
- `/folio/ai-memes/` - "Agent Tick ✓": a visual chronicle of AI absurdity featuring memes about vibe coding, ChatGPT, Claude, prompt engineering, and the agent era
- Terminal-meets-editorial design: Playfair Display headlines + IBM Plex Mono metadata, terminal green (#00ff87) accent, the ✓ as brand glyph
- Random meme button with scroll + highlight animation
- Source attribution links for meme origins
- First 3 memes: XKCD-style agent/vibe coding + prompt engineer dating

## [1.9.3] - 2026-03-13

### Added
- Added `npm run metrics:merge-check` admin utility to compare old/new slug Redis counters and print expected merged totals for both `upvotes` and `views` (supports optional namespace, e.g. snippets).

## [1.9.2] - 2026-03-13

### Added
- Snippet pages now track and display per-snippet view counts using namespaced keys (`snippet:{fileSlug}`) to avoid collisions with post counters.

### Fixed
- Expanded slug transition merging for engagement counters so legacy and canonical keys are summed for both `upvotes` and `views`, including historical draft→final renames and space→hyphen slug transitions.

## [1.9.1] - 2026-03-13

### Fixed
- Preserved engagement continuity for renamed posts by merging legacy Redis upvote/view keys into canonical slugs (including `optimizing gpt-oss-120b-local inference` -> `optimizing-gpt-oss-120b-local-inference`).
- Restored the existing GPT-OSS post discussion thread after slug rename by allowing a post-level Giscus term override.

## [1.9.0] - 2026-03-03

### Added
- `/folio/` section: themed standalone web pages for personal obsessions - each with its own design, fonts, palette
- `/folio/radiohead/` - first folio: a curated web archive of Radiohead's internet presence, archive maze sites, essential albums, B-sides, fan databases, and personal notes
- Folio link added to footer navigation (Explore category) and `/more/` page

## [1.8.5] - 2026-03-01

### Added
- uses.yaml: Audio section with AirPods Pro 2, Sennheiser HD 4.50 BTNC, Crinacle Zero 2, Moondrop Chu 2, Moondrop Quarks DSP

### Changed
- uses.yaml: Updated peripherals - Dell P3424WEB, Apple Magic Keyboard, Redragon Kumara, Logitech M720 Triathlon, Akai MPK Mini
- uses.yaml: Retired Dell U2722D, Keychron K2, Logitech MX Master 3, Sony WH-1000XM4

## [1.8.4] - 2026-02-28

### Changed
- uses.yaml: Renamed Productivity → Organize section; added all devices (Mac Work/Personal, Windows PC, Asus FX505, Raspberry Pi); switched password manager to Bitwarden + Apple Passwords + Microsoft Authenticator; switched browsers to Safari/Edge/Firefox; added Raindrop.io + Hoarder bookmarks; added Apple Notes, Google Calendar, Apple Reminders; replaced GitHub Projects with Notion for project tracking
- uses.yaml: Retired Arc Browser and 1Password

## [1.8.1] - 2026-02-28

### Changed
- Stats page (`/stats/`) full redesign: Dense Editorial layout, row-item stats, posts-per-year CSS bar chart, real word count (summed from rendered post content), avg words/post - removed card grid and fake estimated word count

### Added
- `sumWordCounts` filter: sums word counts across a posts collection using actual rendered content
- `countByYear` filter: groups collection items by year, returns `{ year: count }` map
- `wordCount` filter: strips HTML and counts words in a content string
- `numberString` filter: formats numbers with thousands commas (e.g. 12,345)
- `merge` filter: merges two objects (used in template data building)

## [1.8.0] - 2026-02-28

### Added
- `/colophon` page: stack, design philosophy, AI-assisted dev disclosure, source link; linked from footer
- `/now/archive/` redesigned: timeline with vertical line + accent dots replacing flat link list
- Now page: "Past updates →" link next to /now description
- `/til/` collection: Today I Learned entries with layout, list page, search, feed integration (yellow dot)
- `/reading/` shelf page: Currently Reading (with CSS progress bars), Read (star ratings), Want to Read
- `/changelog/` page: visual timeline parsed from CHANGELOG.md - version badges, Added/Changed/Fixed/Removed sections color-coded
- `src/_data/changelog.js`: parses CHANGELOG.md into version objects for the changelog page
- `src/_data/reading.yaml`: book data structure for reading shelf
- TIL type added to feed collection (yellow dot, "TIL" badge)
- Colophon link added to footer credit line

## [1.7.2] - 2026-02-27

### Added
- Notes: `src/microposts/` renamed to `src/notes/`; "micropost" → "note" everywhere (type, badge, filter)
- Notes: each note now has a permalink at `/notes/{slug}/` and renders via `layouts/note.njk`
- More page: proper h1 + description line below title (matches other listing pages)

### Fixed
- Nav: font bumped to `text-base` on title + links; `gap-1` added to icon list for mobile breathing room
- Mobile footer: 2-col categorized grid with icons (Read + Explore) instead of unstructured flat list
- Profile image: `items-center` on mobile flex column; text block `text-center sm:text-left`
- Feed list on mobile: date column hidden below 480px (3-col grid: dot + type + title); visible on wider screens



### Fixed
- Homepage feed grid: add `data-feed-masonry` + masonry script include so grid cards have true dynamic heights (matching feed page)
- Mobile slider: replaced w-20 touch-hostile range input with a tap-to-cycle colored dot on xs screens; full gradient slider remains on sm+
- Footer mobile: replaced 2×2 grid (ugly) with flat wrapped inline link list on mobile; 4-column categorized grid retained for md+



### Changed
- Navbar: About/Blog/Now text links hidden on mobile (sm: breakpoint) - compass + slider + dark mode remain; no more squished nav
- Homepage feed view toggle: replaced custom active state with `view-toggle` CSS + feather icons (consistent with blog/snippets)
- Feed page: search moved into header row alongside view toggle (like blog); view toggle uses `view-toggle` CSS + icon-only feather icons; h1 now matches blog sizing; item count shown inline



### Changed
- Default accent color changed from amber to teal (`#14b8a6`)
- Feed grid on homepage now uses `items-start` for dynamic card heights (matches other grids)

### Removed
- Dead CSS: `.card-elevated`, `.card-glass`, `.intro-block` blocks removed from tailwind.css
- Service worker: replaced stale `prism-coy.css` cache entry with `prism-light.css`

## [1.6.8] - 2026-02-27

### Changed
- base.njk: Accent slider moved from extended footer (required scrolling ~1300 lines into page) into the nav bar, between the compass icon and dark mode toggle - now always visible on every page
- base.njk: Slider redesigned as a compact inline gradient bar (w-20/w-28) with a white hairline indicator; no thumb ball needed (gradient itself shows position)
- base.njk: Site title unified to "carteakey.dev" on both desktop and mobile - removes "Kartikey Chauhan" desktop variant and the `font-et-book` (Latin serif) font
- base.njk: Nav `py-3` → `py-3.5` (slightly taller for consistency with body text size)
- base.njk: Old footer slider block removed



### Fixed
- tailwind.css: Moved `.title-hover:hover` completely OUT of `@layer components` - in Tailwind v4, `@layer utilities` always beats `@layer components` regardless of specificity, so hover color was always overridden by `text-gray-900 dark:text-gray-100`. Unlayered CSS beats all layers. Added `!important` as belt-and-suspenders.
- base.njk: Accent slider thumb was invisible - Tailwind v4 only scans static HTML class names; dynamic Alpine `:class="themes[currentIndex].color"` bindings like `bg-amber-500` are never included in generated CSS. Fixed by switching to `:style="background-color: ${themes[currentIndex].hex}"` with hex values embedded directly in the data object (matching the `ACCENT_COLORS` map in theme.js).
- base.njk: Slider label now uses `x-text="themes[currentIndex].name"` (was `.label` - removed unused label field from theme data).



### Fixed
- tailwind.css: Added `.site-content .title-hover:hover` (specificity 0,3,0) alongside `.title-hover:hover` (0,2,0) - Tailwind's `dark:text-gray-100:is(.dark *)` also has 0,2,0 and wins by cascade order when equal; the higher-specificity rule now correctly applies accent color on hover in blog/snippets list rows
- base.njk: Accent slider `updateTheme()` now calls `window.setAccentTheme()` explicitly instead of bare `setAccentTheme()` - Alpine.js component scope doesn't reliably fall through to window globals, causing the slider to move visually but not update the CSS variable



### Fixed
- snippets.njk: Added `| reverse` to both list and grid loops - snippets collection is oldest-first by default (unlike posts which has an explicit sort); now shows newest snippets first, matching blog behavior



### Changed
- snippets.njk: Full rewrite to match blog (archive.njk) exactly - same inline h1+count header, same search field style, list view as default, list button first then grid, same list row design (date col + title + language tag), same grid card design (feed-card-full style with purple dot). Removed page-header component and wrapping max-w div.
- index.njk: Homepage feed now shows list toggle FIRST, then grid toggle (consistent with blog/snippets). Removed redundant "→ Feed" footer link (was duplicate of "All →" in header). Grid bumped to 3-col (lg:grid-cols-3). Shows 9 items.
- index.njk: Feed default is now list view (localStorage key h-feed-view), matching editorial density preference.

### Fixed
- index.njk: "All →" and "→ Feed" both linking to /feed/ (duplicate). Kept only "All →" in the section header.



### Fixed
- tailwind.css: Links are now gray (color: inherit) with underline by default, accent color on hover - removes all accent-as-default link color. Works consistently in both prose and not-prose contexts
- tailwind.css: Removed `!important` from `.not-prose a` reset - no longer needed since content links don't set accent by default
- tailwind.css: `.site-content picture` centering now scoped to `article picture` only - fixes profile avatar being pushed/clipped by `margin: 1.5em auto`
- tailwind.css: `.not-prose picture` reset added - avatars/icon images in UI components no longer affected by post-image centering rules
- feed.njk: Description changed from "/now snapshots" to "and updates"

### Changed
- index.njk: Homepage feed section now defaults to grid view (2-col compact cards); list toggle added; view persisted to localStorage key `h-feed-view`

## [1.6.2] - 2026-02-27

### Added
- base.njk: Global code block copy button - clipboard SVG icon appears on pre:hover, turns accent on hover, switches to checkmark on success
- tailwind.css: `.copy-code-btn` styles - positioned absolute, dark semi-transparent background, accent on hover

### Fixed
- base.njk: "More" (compass) nav icon now uses accent color
- tailwind.css: `.site-content .not-prose a` reset uses `!important` to definitively prevent accent color from leaking into feed cards and UI components
- archive.njk: Removed `| reverse` from both list/grid loops - `collections.posts` is already sorted newest-first in eleventy.config.mjs; `| reverse` was making it oldest-first
- snippets.njk: Grid cards switched from `card card-hover card-compact` to flat `border border-gray-200` style; list view rewritten as `divide-y` rows with date col + title + language tag (matches blog list design)
- tailwind.css: `.site-content picture` and `.site-content picture img` rules added - images in post content are now centered with `margin: auto`
- picture CSS: Added `text-align: center` and `display: inline-block` on img for proper centering



### Added
- src/static/css/prism/prism-light.css: New clean GitHub-inspired light syntax theme (replaces broken prism-coy)

### Fixed
- index.njk: Homepage footer → "→ Feed" (single clean link)
- index.njk: Profile avatar wrapped in constrained `w-20 h-20 rounded-full overflow-hidden` div - fixes blurriness and gradient ring
- eleventy.config.mjs: Image shortcodes now use `widths: [400, 800, 1200, "auto"]` with proper `sizes` (was `["auto"]` = single size only); removed `style="max-width: 100%; height: auto;"` inline style override
- tailwind.css: Added `picture { display: block }` + `picture img { max-width: 100%; height: auto }` global rules
- projects.njk: Removed `intro-block` card wrapper → plain text description; GitHub table redesigned as clean bordered table with `title-hover` links and `meta-text` dates; description column hidden on mobile
- gallery.njk: Removed `intro-block` card wrapper → plain text description
- theme.js / base.njk: Switched default Prism theme from `prism-coy` to `prism-light`



### Added
- stats.njk: Hero callout strip with 4 large accent-colored numbers (Posts, Snippets, This Year, Tags)
- feed.njk: List/grid toggle, type filter chips, inline search - list view defaults to homepage activity style
- base.njk: Footer nav links now have feather icons (clock, activity, edit-3, code, box, image, music, etc.)
- base.njk: Site title now shows accent color always (not just on hover)
- base.njk: Dark mode toggle icon uses accent color
- index.njk: Profile avatar larger (w-20 h-20) + conic gradient ring restored
- index.njk: Homepage footer link text cleaned up ("Blog · Snippets · Feed · Search")
- feed-card.njk: Pinned star icon (★) shown in list variant when item is pinned

### Changed
- theme.js: Exposed `setAccentTheme`, `isDarkMode`, `switchPrismTheme` as `window.*` globals - fixes accent slider in Alpine.js context
- tailwind.css: Code block background mode-aware - light gray in light mode, dark navy in dark mode; removed `!important` overrides
- package.json: Bumped all dependencies to latest (eleventy 3.1.2, tailwind 4.2.1, 11ty-img 6.0.4, sharp 0.34.5, etc.)

## [1.5.8] - 2026-02-26

### Changed
- post.njk: Post navigation redesigned - "Next →" / "← Previous" labels with title-hover links



### Fixed
- tailwind.css: `.site-content a` link styling scoped to `:is(p, li, blockquote, td, th) a` - prevents accent-color from applying to UI/nav/card links inside site-content
- base.njk: Added `not-prose` to `<nav>` and `<footer>` elements to isolate them from content typography styles
- tailwind.css: Added TOC (`<nav class="toc">`) styles - no disc bullets, clean link style with accent hover
- post.njk: Avatar hover glow → accent CSS variable gradient (removes hardcoded amber-400)



### Changed
- page-header.njk: h1 `text-2xl` → `text-xl` for density consistency
- 404.md: h1 `text-4xl/5xl` → `text-3xl/4xl`, cards flattened (removed bg+shadow), text-lg → text-sm, amber hover links → `title-hover`, py-20 → py-16
- quotes.njk: h1 `text-3xl` → `text-xl`, quote cards `card-padding` → `card-compact`, `text-base` → `text-sm`
- skills.njk: `text-lg` → `text-sm` on breakdown heading
- stats.njk: card padding `p-5 sm:p-6` → `p-3 sm:p-4`, tag icon bg → accent color via CSS variable
- guestbook.njk: headings `text-lg` → `text-sm`
- newsletter.njk: headings `text-lg` → `text-sm`
- blogroll.njk, bookmarks.njk: headings `text-lg` → `text-sm`
- postslist.njk, archive.njk: Pinned badge → accent CSS variable (removes hardcoded amber)
- post.njk: avatar hover glow → accent CSS variable gradient (removes hardcoded amber)
- base.njk: skip-link `focus:bg-amber-500` → `style="background: var(--accent-color)"`
- tailwind.css: `.badge-count` → accent CSS variable (removes hardcoded amber); `.tag-interactive:hover` → accent CSS variable; `color-mix` for consistent theming



### Changed
- base.njk: Drop Tailwind prose entirely - replaced with custom `.site-content` typography class; body set to `text-sm` (14px); nav links tightened to `text-sm` (no md:text-base); site title reduced to `text-base`
- tailwind.css: Added comprehensive `.site-content` typography block (~200 lines) - 0.9375rem base, 1.65 line-height, all HTML elements styled. `.not-prose` escape hatch fully defined. Removes dependency on `@tailwindcss/typography`
- eleventy.config.mjs: `readableDate` filter changed from `DATE_FULL` to `MMM d, yyyy` (e.g., "Feb 26, 2026")
- theme.js: Fixed accent slider - removed `.prose` class manipulation from `updateAccentClasses` (only `setAccentVariables` needed)
- post.njk: Post article spacing tightened (`space-y-8` → `space-y-6`, header `space-y-5` → `space-y-3`); description `text-lg` → `text-sm`; sidebar headings `text-lg` → `text-sm`
- feed-card.njk: Removed `prose-sm dark:prose-invert` - replaced with `not-prose` to use site-content typography
- search.njk, uses.njk, newsletter.njk, guestbook.njk, stats.njk, quotes.njk, bookmarks.njk, blogroll.njk: Replaced `text-lg`/`text-xl` headings with `text-sm`/`text-base` for density consistency

## [1.5.3] - 2026-02-26

### Changed
- stats.njk, guestbook.njk, newsletter.njk: Replaced heavy glassmorphism `cardShell` (shadow-lg + bg-gray-100/80) with clean flat `border` cards - consistent with new dense editorial design language.
- post.njk: Sidebar author/TOC cards replaced `card-elevated` with flat border. Upvote/reaction active states now use `var(--accent-color)` via inline style instead of hardcoded amber classes.
- comment-pointer.njk: Replaced `card-elevated` with flat border card.
- snippet-tags.njk: Full rewrite - flat `divide-y` row list matching snippets.njk list view. Added breadcrumbs.
- newsletter.njk: Input focus rings use `accent-field` class. Icon circles simplified (no amber background). Removed `hover:shadow-lg`.
- guestbook.njk: Form inputs use `accent-field`. Header aligned with other pages.
- stats.njk: postsThisMonth counter uses `var(--accent-color)`. Tag icon no longer hardcoded amber.
- page width: Stepped down one Tailwind size at each breakpoint (md:2xl, lg:3xl, xl:4xl).


### Fixed
- index.njk: Featured section `★ Featured` label and `Read →` link now use `var(--accent-color)` instead of hardcoded amber, respecting the accent theme switcher.
- now.njk: Removed `cardShell` variable, tightened layout, date in `meta-text` style. `not-prose` wrapper around snippets avoids prose override.
- workouts-snippet.njk, games-snippet.njk: Replaced `cardShell`+shadow cards with `feed-card-full` style. Hover colors use `var(--accent-color)`. Reduced padding.
- tags-list.njk: Tag links now use `accent-link` class (respects theme switcher) instead of hardcoded `text-amber-600`.
- search.njk: Result title hover and loading spinner use `var(--accent-color)` instead of hardcoded amber.
- snippets.njk: Arrow link on list-view items uses `var(--accent-color)` on hover.
- base.njk: Restored `prose-lg` for comfortable reading line height.


### Changed
- UI: Second-pass redesign - coherent design language built from the ground up.
- feed-card.njk: New `list` variant for homepage (single-row grid layout: date · dot · type · title). `full` variant now uses `feed-card-full` (flat border card, no shadow) for the /feed page grid.
- index.njk: Full homepage rewrite. Clean hero (avatar + name + bio + quick links inline). Featured post as minimal text block. QOTD as bare blockquote. Feed section replaced masonry grid with a scannable `feed-list` single-column chronological activity log.
- archive.njk (blog): Full rewrite. Default list view (matches postslist.njk style: date left col, title+desc right). Grid view uses `feed-card-full` cards consistent with /feed. Search bar compact and inline with view toggle.
- feed.njk: Cleaned up, removed duplicate inline JS (handled by masonry-script include).
- postslist.njk: Refined layout - `md:w-36` fixed date column, tags below date on desktop, description `text-sm`, consistent with blog page.
- tailwind.css: Added `.feed-list`, `.feed-list-row`, `.feed-list-dot`, `.feed-list-date`, `.feed-list-type`, `.feed-list-title` for homepage activity list. Added `.feed-card-full` for grid cards. Removed heavy `.card-hover` box-shadow - now border-color transition only.



### Changed
- UI: Full "Dense Editorial" redesign - higher text density, flat list rows, less visual noise.
- base.njk: Reduced nav padding (`py-8` → `py-3`), smaller site title, border-bottom separator on nav.
- base.njk: Switched `prose-lg` → `prose-base` for tighter body typography.
- base.njk: Spotify now-playing rendered as compact inline text row instead of glassmorphism card.
- base.njk: Footer nav stripped of Feather icons for cleaner density; compressed spacing.
- base.njk: Footer bottom bar collapsed into single row (tagline + theme picker + copyright).
- index.njk: Avatar shrunk (`w-32 h-32` → `w-16 h-16`), removed glowing border animation.
- index.njk: Intro block condensed to two tight lines.
- index.njk: QOTD rendered as left-border blockquote, no card shell.
- index.njk: Featured post uses flat bordered box instead of glassmorphism card.
- index.njk: Feed section header and grid tightened.
- postslist.njk: Switched from `card-elevated` cards to flat `divide-y` list rows.
- postslist.njk: Monospace date in left column, smaller title/description text, compact tags.
- feed-card.njk: Removed card shell; now uses bottom-border flat row style.
- feed-card.njk: Badge shrunk to small label (no pill), date inline monospace.
- feed-card.njk: Padding reduced from `1.25rem` to `0.75rem 0`.
- tailwind.css: Added `.meta-text` utility (monospace, small, tracked).
- tailwind.css: Added `.row-item` utility for flat border-b list rows.
- tailwind.css: Reduced `card-elevated` shadow depth significantly.
- tailwind.css: Reduced `card-glass` blur/shadow intensity.

## [1.4.7] - 2026-02-18

### Fixed
- post(2026-02-18-optimizing-qwen3-coder-next-local-inference): Remove `{#...}` Pandoc anchor from heading that was being parsed as an unclosed Nunjucks comment, causing a fatal build error.

### Added
- post(2026-02-18-optimizing-qwen3-coder-next-local-inference): HTML comment stub for a future GPT-OSS-120B vs Qwen3-Coder-Next head-to-head comparison post.
- post(2026-02-18-optimizing-qwen3-coder-next-local-inference): Added `-ctk q8_0` and `-ctv q8_0` parameters to llama-server configuration for KV cache and token vector quantization.

## [1.4.6] - 2026-02-09

### Added
- Guestbook: New sticky-notes design with pastel colors, random rotations, CSS tape decorations, and Caveat handwriting font.
- Guestbook: Data-driven entries from `guestbook.yaml` with Netlify Forms submission and manual curation note.
- Uses page: Neofetch-style ASCII art hardware info block with monospace specs display.
- Uses page: "Retired" section with strikethrough styling and retirement dates for old tools.
- Uses page: "Changelog" section with timestamped tool change history.
- Skills page: New `/skills` page added to footer navigation.

### Changed
- Footer: Reorganized into 4-column categorized grid (Read, Explore, About Me, Meta) with Feather icons on every link.
- Footer: Theme picker moved below navigation, made compact alongside copyright line.
- Projects page: Redesigned cards - switched to `card card-hover` with fixed `h-40` image height, left-aligned text, GitHub icon next to title, `text-sm` descriptions, all tags shown, and image zoom on hover.
- Uses page: Complete overhaul from grid cards to text-based multi-column layout with emoji icons per item.
- More page: Fixed width shrinkage by switching from `layouts/base.njk` to `layouts/home.njk`.
- More page: Removed manual breadcrumbs include (handled by `home.njk` layout).
- Navigation: Replaced `more-horizontal` (•••) icon with `compass` for the More page link.

### Fixed
- More page: Content no longer narrower than other pages due to incorrect layout template.


## [1.4.5] - 2026-02-09

### Added
- Blog page: Search filter (like snippets) with live filtering by title, tags, and description.
- Footer: Social media icon links (LinkedIn, GitHub, Search, RSS, Newsletter) in centered row.

### Changed
- Card component: Updated background to white (`#fff`) in light mode and solid dark gray in dark mode for consistency with feed masonry cards.
- Blog cards: Added data attributes for filtering (`data-title`, `data-tags`, `data-body`).
- Footer navigation: Enhanced with all site links, separators, and "Made with ❤️" section.
- UPDATED labels: Standardized to uppercase format (`text-xs uppercase tracking-wide`) across `/now`, `/bookmarks`, `/feed`, and blog posts.
- Post tags: Now display in uppercase with improved tracking for consistency.
- More page: Updated to 2x2 grid layout with increased spacing.
- npm packages: Updated all dependencies (added 66, removed 73, changed 185 packages).

### Fixed
- Template error: Removed orphaned `{% endif %}` tag in base.njk footer.
- Duplicate footer navigation: Removed duplicate nav section from extended footer, keeping only accent theme slider.

## [1.4.4] - 2026-01-04

### Added
- Post layout: Author profile card in the left sidebar (XL screens) with photo, name, tagline, and social links.
- Swirly arrow annotation CSS component (`.annotate`) for adding handwritten-style margin notes to text.
- Annotation variants: `.annotate-left`, `.annotate-right`, `.annotate-up` for different arrow directions.
- Handwritten note utilities: `.handnote` for inline styled text, `.margin-note` for sidebar notes.

### Fixed
- Navbar: vertical alignment of nav links, "more" dots icon, and dark mode toggle button now properly centered.
- Navbar: replaced `<span>` elements with semantic `<li>` elements for better accessibility.

### Changed
- Comment pointer component: now uses `.card-elevated` styling with accent-colored CTA button.
- Comment pointer component: updated icon from "message-circle" to "arrow-down" for better clarity.

## [1.4.3] - 2026-01-03

### Added
- Visual polish: new `.card-elevated` component with layered shadows and smooth hover lift effect.
- Visual polish: `.card-glass` glassmorphism variant with backdrop blur.
- Visual polish: `.link-glow` animated underline effect for links.
- Visual polish: `.gradient-border` animated gradient border on hover.
- Visual polish: `.text-gradient` utility for accent-colored gradient text.
- Visual polish: `.divider-gradient` refined horizontal rule with gradient fade.
- Visual polish: staggered entrance animations (`.animate-enter`, `.stagger-1` through `.stagger-5`).
- Visual polish: `.btn-shine` shimmer effect for buttons.
- Visual polish: `.focus-ring` refined focus states with accent glow.
- Visual polish: `.accent-glow` and `.accent-glow-hover` shadow effects.
- Visual polish: custom scrollbar styling (light/dark mode aware).
- Visual polish: `.animate-float` floating animation for decorative elements.
- Visual polish: improved `::selection` highlighting using accent color.

### Changed
- Homepage intro: profile photo now has gradient glow halo on hover.
- Homepage intro: name styled with gradient text effect.
- Homepage: Quote of the Day uses glassmorphism card with left border accent.
- Homepage: Feed section header uses gradient text.
- Feed cards: upgraded to `.card-elevated` with refined shadows and hover states.
- Navigation: site title has gradient text effect on hover.
- Navigation: nav links use animated underline (`.link-glow`).
- Navigation: dark mode toggle and "more" button have rounded hover backgrounds.
- Footer: social icons have rounded hover backgrounds with scale effect.
- Footer: Spotify widget uses glassmorphism card style.
- Post layout: title uses gradient text effect.
- Post layout: TOC sidebar uses `.card-elevated` styling.
- Post layout: tags have hover scale animation.
- Post layout: divider uses gradient fade.

## [1.4.2] - 2026-01-03

### Added
- Netlify CMS: "Hidden (Draft)" toggle field for publishing/unpublishing blog posts.

## [1.4.1] - 2026-01-03

### Fixed
- Dark mode toggle now works correctly (fixed syntax error in Prism theme switching).
- Blog page tag filtering uses proper array-based includes check for reliable post visibility.
- Dark mode background color changed from bluish (#0c0c0e) to warm charcoal (#111110) with no blue tint.

## [1.4.0] - 2026-01-03

### Added
- Skip-to-content accessibility link for keyboard and screen reader navigation.
- Service worker for offline reading with cache-first strategy for static assets.
- `/uses` page listing hardware, software, and tools used for development.
- Privacy-friendly view count tracking via Upstash Redis, displayed on blog posts.
- Interactive tag filtering on `/blog/` page using Alpine.js (no page reload).
- Search URL state persistence (`?q=`) with keyboard navigation (arrow keys + Enter).
- Self-hosted Alpine.js, TypeIt, and Prism CSS themes (removed CDN dependencies).

### Changed
- Site background redesigned with softer slate/marble-white gradient and subtle paper grain texture.
- Dark mode background updated to match the cleaner aesthetic.
- RSS feed now includes all posts (removed 10-post limit).
- All email references updated to carteakey.dev@gmail.com.

### Fixed
- Heading hierarchy issues in CV, Newsletter, and Post templates (h1→h3 skips).
- Duplicate filter definitions removed from eleventy.config.mjs (head, uniq).
- Prism theme switching now uses element ID selector for reliability.

## [1.3.20] - 2025-10-12

### Added
- Netlify `_redirects` now covers every legacy `/post-slug` path, bouncing visitors to the new `/blog/` URLs without 404s.

### Changed
- `workouts-snippet.njk` surfaces the three latest Strava activities in responsive cards so desktop layouts form a single row.
- `/now/` adopts the shared card shell, compresses the hero photo, and aligns workouts/games into three-column grids like their dedicated pages.
- `/quotes/` reuses the masonry grid script from the feed/gallery so saved quotes auto-span by height.

### Fixed
- The hero photo on `/now/` now uses the same constrained styling as blog imagery, avoiding the oversized frame on large displays.

## [1.3.19] - 2025-10-11

### Added
- Dedicated `/guestbook` page, each using the shared card shell and navigation breadcrumbs.
- Netlify-backed guestbook form with email and GitHub issue fallbacks for alternative submissions.

### Changed
- Stats intro now owns a self-deprecating data joke, the quotes page moved to the unified card layout, and the blog archive lists every post inside matching cards.
- Bookmarks, blogroll, snippets, and feed cards all reuse the single card shell so surface treatments stay consistent site-wide.

### Fixed
- Steam playtime conversion now emits decimal hours, ensuring recent games display accurate hour counts instead of rounding to zero.

## [1.3.18] - 2025-10-11

### Changed
- Global grain overlay now leans on a gentler turbulence blend with lower opacity so the paper backdrop reads as texture rather than static.
- Homepage feed CTA inherits the active accent palette, and the stats technical details compress into accent-lined columns for quicker scanning.
- Newsletter feature cards adopt badge-style icon caps so headings and glyphs stay aligned.

### Fixed
- Workout widgets on `/now` and `/workouts` now use the shared card shell while respecting Strava map aspect ratios.
- Project gallery and newsletter inputs drop harsh white panels in favour of the gray card tokens, and sitewide `bg-white` utilities were swapped for softer grays.
- Search field border and help links now follow the accent theme, keeping the interface consistent after the amber palette removal.

## [1.3.17] - 2025-10-11

### Changed
- Projects, games, stats, newsletter, and workouts now share the same card treatment as the blogroll/bookmarks layouts for a cohesive surface.
- Newsletter subscribe CTA picks up the active accent palette, and supporting cards reuse the new shell styling.
- Vibes board sizing rules tighten to pack images closer together for a denser collage.

### Fixed
- Featured post selection now honours optional weights and falls back to the most recent flagged entry so the homepage pin reliably appears.

## [1.3.15] - 2025-10-11

### Changed
- Grain overlay now uses a softer fractal noise texture with gentle blending in light and dark themes.
- Post imagery gains tighter max-widths, rounded framing, and tuned shadows for better long-form readability.
- Mobile navigation swaps the lone home icon for a `carteakey.dev` wordmark and centers the hero portrait on small screens.

### Fixed
- Featured posts flagged with `featured: true` finally surface in the homepage callout again.

## [1.3.14] - 2025-10-11

### Added
- Feed page gains a load-more control that reveals timeline items in batches while keeping the masonry layout tidy.

### Changed
- Global backdrop now layers a subtle grain overlay over the existing gradients for a paper-like finish.
- Tailwind theme exposes every bundled font family and drops unused variants so utilities like `font-urbanist` or `font-geist` just work.
- Homepage feed heading includes a direct link to `/feed/` with an arrow affordance for quick access.

### Fixed
- Featured post callout now reliably surfaces the first post marked with `featured: true`.

## [1.3.13] - 2025-10-05

### Added
- About page now surfaces a random fact sourced from a maintainable data list.
- Homepage introduces a featured post card driven by a `featured` front matter flag.
- Feed links now appear in `/more/` via an inline icon and the footer utility row.

### Changed
- Global font sizing scales down to roughly 90% to match the preferred zoom level.

### Fixed
- Quotes and blogroll pages render breadcrumbs again for consistent navigation.

## [1.3.12] - 2025-10-05

### Added
- New meta post “How I Let AI Run Wild on My Blog (with Copilot & Codex)” outlining the current prompt and instructions workflow.

### Changed
- Homepage feed now reuses the masonry grid script from `/feed/` so cards auto-span to their content height.
- Primary navigation drops the dropdown menu in favour of a three-dot icon link that jumps straight to `/more/`.
- Breadcrumbs stay hidden on small screens to free up vertical space while remaining available on desktop.

### Fixed
- GitHub contributions widget ships with a local fallback dataset so the heatmap renders even when the API cannot be reached.

## [1.3.11] - 2025-10-05

### Changed
- Desktop reading frame padding tightened while keeping the notebook frame centered.

### Fixed
- Full-width pages now stretch the main content edge-to-edge while navigation and footer stay centered using the new wrapper utility.

## [1.3.10] - 2025-10-05

### Changed
- Notebook reading frame now uses a translucent panel with squared edges and a softer drop shadow to keep the focus on the page.
- Base layout picks up extra top and bottom padding so the notebook frame sits comfortably within the desktop backdrop.

### Fixed
- Guarded the post layout TOC helper so Eleventy no longer crashes when a post provides no headings.

## [1.3.9] - 2025-10-05

### Added
- Inline critical CSS block in the base layout to style the shell before the main bundle loads.

### Changed
- Global background now uses a subtle gradient treatment tailored for light and dark modes.
- Footer social and utility icons stay on a single line on compact screens while keeping the grouped layout on desktop.
- Bookmarks entries adopt the shared card styling used by blogroll and projects for consistent presentation.
- The feed timeline now uses a masonry grid with ResizeObserver-driven spanning to match the gallery flow.

### Fixed
- Feed cards no longer leave gaps after font or media loads thanks to the new span recalculation script.

## [1.3.8] - 2025-10-04

### Added
- Conversation pointer component that links to `#post-comments`, usable inline or in the sidebar.
- Feed page masonry script to auto-resize cards so the timeline flows like the gallery grid.

### Changed
- Notebook frame widened with square corners, deeper padding, and a gray gradient doodle backdrop.
- Long-form prose now uses the `et-book` family with a slightly wider measure for calmer reading.
- TOC and sidebar callouts share the primary background, pick up extra padding, and adopt the accent-aware controls.

### Fixed
- Feed cards now recalc their spans after fonts and images load, preventing gaps and overlaps in the new layout.

## [1.3.7] - 2025-10-04

### Added
- Post sidebar now has a dedicated "Conversation space" card ready for future inline comments alongside the outline.
- Accent-aware utility classes (`accent-link`, `accent-button`, `accent-button-outline`, `accent-focus`) driven by CSS variables for reusable theming.

### Changed
- Post layout adopts a notebook-style frame on desktop with an off-white surround that stays hidden on mobile and `fullWidth` pages.
- Outline and sidebar styling reuse the accent palette and off-white backdrop to match the refreshed reading frame.

### Fixed
- Bookmarks "Open an issue" CTA and 404 hero buttons now inherit the active accent theme instead of being locked to amber.

## [1.3.6] - 2025-10-04

### Added
- Ambient off-white doodle backdrop using `src/static/img/patterns/hobbies-doodle.svg` and a softened site frame around the reading column.

### Changed
- Feed grids now align cards to their natural height so content length dictates the card size on /feed and the homepage.
- Bookmarks layout refresh adds favicon badges, domain metadata, and breathing room for descriptions.

### Fixed
- "Back to Top" button now honors the active accent theme across light and dark modes.
- Bookmark timestamps reuse the `readableDate` filter for parity with posts and snippets.

## [1.3.5] - 2025-10-04

### Added
- Stats page now reads Lighthouse scores from `_data/lighthouse.json`, exposing the run metadata alongside the four category scores.

### Changed
- Feed page and homepage now share a reusable card component with styling that matches other site cards and uses denser typography.
- Snippets index adopts the site card grid, refreshed search UI, and inline metadata chips for languages and tags.
- Base layout typography tightened across the site to increase information density without sacrificing readability.

### Fixed
- Footer icon set now stays on a single row on mobile viewports.

## [1.3.4] - 2025-10-04

### Added
- Projects page now renders a cached GitHub contributions heatmap backed by the new `githubContributions` data source.
- Floating "Back to Top" control appears on scroll with reduced-motion friendly smooth scrolling.

### Changed
- 404 page adopts the main layout with curated fallback links and contact prompts.
- Bookmarks view uses the same card grid styling as Blogroll/Projects, with per-category counts and anchors.

### Fixed
- Feed, homepage, and GPT-OSS benchmark comparison images now go through the Eleventy image pipeline for responsive, optimised output.

## [1.3.3] - 2025-10-04

### Added
- Post reactions: emoji-based feedback bar backed by a new Netlify function (`reactions.js`) and Upstash hashes, including localStorage safeguards.
- Documentation refresh: `docs/instructions.md` now captures the full Copilot/Codex playbook alongside the active `docs/prompt.md` brief.
- Meta: "Working with Copilot & Codex on carteakey.dev" post covering the agent workflow and release loop.

### Changed
- Bookmarks page now surfaces totals, per-category anchors, sorted entries, and three new resources across architecture, career, and systems operations.
- Eleventy build adds an output transform that normalises relative asset links inside posts and rewrites legacy `/posts/` URLs to `/blog/`.
- TODO tracking reorganised with an auto-archived "Completed TODOs" section to keep the active list focused.

### Fixed
- Relative links to assets stored beside posts now resolve correctly in the generated site while maintaining the same repo-friendly paths.

## [1.3.2] - 2025-10-01

### Added
- Feed: extended unified timeline to include photos, vibe board entries, microposts, snippets, blog posts, and /now archive updates with per-type metadata.
- Blog folders: automatic `/blog/{folder}/` listing pages generated from the posts directory structure, with breadcrumb-aware pagination.
- Post asset pipeline: copies allowed files stored alongside posts into the matching `/blog/` output path so relative links (e.g., `./diagram.png`) work out of the box.
- Documentation: EthicalAds setup guide at `docs/ETHICAL_ADS_SETUP.md` detailing configuration steps.

### Changed
- Homepage and `/feed/` cards restyled to match site card design and retitled from "Recent Activity" to "Feed" everywhere.
- Primary blog index now lives at `/blog/` (with legacy `/posts/` redirect) and sample posts moved under `/blog/tech/` and `/blog/personal/` to demonstrate folder routing.
- Posts referencing the GPT OSS benchmarks bundle now use relative asset links (`../gpt-oss-benchmarks/...`) to align with the new asset pipeline.

## [1.3.1] - 2025-10-01

### Added
- Micropost collection with inline-only entries feeding the unified activity stream.
- EthicalAds placement for posts and snippets, backed by a reusable sidebar component and global script loader.
- Gradient KC logo (`src/static/img/logo.svg`) now displayed in the site navigation.

### Changed
- Restyled the feed page and homepage activity cards for type-aware badges, improved spacing, and better responsiveness.
- Homepage "Recent Activity" now lives beneath the Quote of the Day and surfaces six latest items across all content types.
- Documentation housekeeping: developer guides (e.g., Copilot instructions) now live under `docs/` for a single source of truth.

## [1.3.0] - 2025-09-30

### Added
- **Stats Page**: Dedicated Lighthouse Performance section with all 4 categories (Performance: 94, Accessibility: 95, Best Practices: 100, SEO: 91)
  - Visual progress bars for each metric
  - Color-coded cards with gradient backgrounds
  - Individual icons for each category (zap, users, shield, search)
- **Stats Page**: Total words written metric (estimated ~800 words per post)
  - Shows total words in thousands (k) format
  - Displays average words per post
- **Stats Page**: Total visitors count tracked via Redis
  - Real-time visitor tracking from Upstash Redis
  - Integrated with existing analytics infrastructure
- **Stats Page**: Denser, more informative meta information section
  - Now displays 12 technical details in compact grid layout
  - Added: CSS Framework (Tailwind CSS v4), JS Framework (Alpine.js), Hosting (Netlify)
  - Added: Template Engine (Nunjucks), Syntax Highlighting (PrismJS), Comments (Giscus)
  - Added: Analytics (Upstash Redis), Build Time
  - Improved visual hierarchy with uppercase labels and better spacing
- **Feed Page**: New unified activity feed at `/feed/`
  - Combines posts and snippets in reverse chronological order
  - Visual indicators for content type (Post vs Snippet)
  - Color-coded borders (blue for posts, purple for snippets)
  - Displays tags, dates, and descriptions for each item
  - Added to navigation menu (order: 10)
- **Homepage**: Replaced "Recent Posts" section with "Recent Activity" feed
  - Shows latest 5 items from unified feed
  - Includes both posts and code snippets
  - Better visual design with type badges and borders
  - Links to full activity feed, posts, and snippets pages

### Changed
- **Data Layer**: Created `visitors.js` data file for Redis-based visitor tracking
- **Collections**: Added new "feed" collection that merges posts and snippets
  - Each item tagged with `feedType` property for easy filtering
  - Maintains proper date sorting across content types
- **Footer Navigation**: Simplified layout with visual separators instead of categories
  - Removed category headings (Main, Work, Content, etc.)
  - Added bullet point separators (•) between logical groups
  - More compact, less whitespace
  - All links in single flowing row with wrapping
- **More Page**: Changed to alphabetically sorted list
  - Removed category sections
  - Single "All Pages" section with A-Z sorting

## [1.2.0] - 2025-09-30

### Added
- Bookmarks page: New curated reading list of recommended articles and resources
  - Organized by categories (Development, Career, Learning, Communication, etc.)
  - 10+ carefully selected links with descriptions and tags
  - External link indicators for better UX
- Stats page: Total upvotes metric showing aggregate engagement across all posts
- Projects page: GitHub contributions graph visualization
  - Shows yearly contribution activity
  - Integrated using ghchart.rshah.org service
- Footer: Better alt text for Spotify album artwork (accessibility improvement)
- Footer navigation: Categorized site navigation into logical groups
  - Main (About, Now, Blog, CV)
  - Work (Projects, Snippets)
  - Content (Gallery, Vibes, Quotes)
  - Lifestyle (Games, Workouts)
  - Resources (Search, Stats, Blogroll, Bookmarks, Newsletter, More)

### Changed
- Footer: Reorganized icon links into visual groups with separators (no labels)
  - Social icons (LinkedIn, GitHub)
  - Discovery icons (Search, Blogroll)
  - Subscribe icons (RSS, Newsletter)
  - Better mobile responsiveness with flex layout
- More page: Updated to reflect new categorized structure matching footer navigation

### Fixed
- Stats page: Fixed "Days Since Last Post" calculation bug
  - Now correctly uses the latest post date instead of build date
  - Accurate day count display

## [1.1.1] - 2025-01-14

### Changed
- Blogroll: Increased information density with 2-column grid layout and compact cards
- Navigation: Removed Search, Blogroll, and Newsletter from main nav dropdown (now only in footer)
- Stats page: Added Lighthouse performance score card with A11y and SEO metrics

### Fixed
- Stats page: Fixed "Days Since Last Post" bug - now correctly shows days since most recent post instead of first post

### Added
- Footer: Added Newsletter (mail icon) and Blogroll (bookmark icon) to footer icons for quick access

## [1.1.0] - 2025-01-14

### Added
- Search functionality across posts and snippets
  - Full-text search with live filtering
  - Search by title, description, content, or tags
  - Results sorted by relevance
  - Clean UI with result count display
  - Search icon in footer for easy access
- Related posts feature
  - Automatically shows up to 3 related posts based on shared tags
  - Compact design with border accent
  - Displays at the bottom of each blog post
- Loading states for dynamic content
  - Added loading spinner for upvote count fetching
  - Smooth opacity transition during loading
  - Newsletter form submission loading state
- Blogroll page
  - Expanded to 30+ recommended blogs and websites
  - Includes web dev, self-hosting, AI/ML, and data science resources
  - Organized with descriptions and topic tags
  - External link indicators
- Newsletter signup page
  - Email subscription via Netlify Forms
  - Privacy-conscious with consent checkbox
  - Success/error states with clear messaging
  - Honeypot spam protection
  - Links to RSS feed as alternative
  - Focused on AI, data science, and self-hosting topics

### Changed
- Post list layout: date and reading time now stack vertically in left column (desktop)
- Navigation: Added Search, Blogroll, and Newsletter to dropdown menu
- More page: Updated with all new pages including search, blogroll, and newsletter
- Newsletter wording updated to focus on AI, data science, and self-hosting content
- Related posts section made more compact with cleaner design

### Fixed
- Search functionality now properly handles snippets collection
- Search results display correctly with all content types

## [1.0.1] - 2025-01-14

### Fixed
- Easter egg features now working correctly
  - Konami code (↑↑↓↓←→←→BA) key detection fixed with proper case-insensitive comparison
  - Double-click site title detection improved with timestamp-based logic
  - Triple-click footer sparkle mode now properly detects clicks in footer area
  - Shift+click theme slider achievement counter wrapped in DOMContentLoaded
- Reading time layout in post list view
  - Desktop: Date and reading time now displayed in single left column (stacked vertically)
  - Tags moved to separate row below description in left column
  - Mobile: Maintains horizontal inline layout with proper separators

### Added
- Comprehensive testing guide (TESTING_GUIDE.md)
  - Step-by-step instructions for testing all easter eggs
  - Methods to validate JSON-LD structured data
  - Tools and techniques for testing Open Graph and Twitter Card tags
  - Troubleshooting section for common issues
  - Production testing checklist

## [1.0.0] - 2025-01-14

### Added
- Estimated reading time feature for blog posts
  - Added `readingTime` filter calculating based on 200 words per minute
  - Display reading time with clock icon in post layouts
  - Show reading time in post list views (both mobile and desktop)
  - Automatic word count from content with HTML tag stripping
- JSON-LD structured data for enhanced SEO
  - BlogPosting schema for blog posts with headline, description, author, dates, keywords
  - WebSite schema for homepage with SearchAction potential
  - Proper author and publisher information
  - Integration with existing metadata
- SEO meta tags optimization for social media sharing
  - Open Graph meta tags for Facebook and LinkedIn sharing
  - Twitter Card meta tags for enhanced Twitter previews
  - Article-specific Open Graph tags for blog posts (published_time, author, tags)
  - Canonical URLs for SEO
  - Theme color meta tags for mobile browsers
  - Fallback to avatar.png for social media preview images
- Breadcrumb navigation component for better site navigation
  - Added reusable breadcrumbs component (`src/_includes/components/breadcrumbs.njk`)
  - Integrated breadcrumbs into post, snippet, home, and major page layouts
  - Custom `split` filter added to Eleventy config for URL parsing
  - Breadcrumbs show hierarchical navigation with home icon and chevron separators
  - Special handling for known sections (Blog, Now, Snippets, Gallery, etc.)
  - Responsive design with proper dark mode support
- Easter egg features for enhanced user engagement:
  - Konami Code easter egg (↑↑↓↓←→←→BA) triggers floating animated icons and celebratory message
  - Secret message reveal on double-clicking site title/logo
  - Sparkle trail mouse effect activated by triple-clicking footer
  - Secret click counter with achievements (activated by Shift+Click on theme slider)
  - Custom CSS animations for all easter egg effects (float, bounce, sparkle, slideIn/Out)

## [1.8.2] - 2026-02-28

### Added
- `/notes/` list page: all notes sorted by date with inline content + permalink, listed in footer + more page
- Keyboard shortcuts: changed from `g+key` to `Ctrl/Cmd+key` (Mac-aware); visible `? shortcuts` button in footer
- Now archive: shows full entry content inline like changelog (not just link)
- Changelog: extended with git history before first CHANGELOG.md entry, grouped by month, styled as "Commits" with gray dots
- Reading shelf section added to `/now` page (currently-reading books with progress bars)
- Footer Read category: Notes, TIL, Reading links added; Meta category: Changelog, Colophon added
- More page: updated with all new pages (notes, til, reading, changelog, colophon)

### Fixed
- More page: removed duplicate breadcrumbs (home.njk already renders them for non-root pages)
- Stats: posts this year / posts this month counts now correctly use `countInYearMonth` filter (previous `date("Y")`/`date("n")` calls failed silently)
- Stats: Latest post now sorted by date (not pinned order) via `sortByDate` filter; font sized down to `text-xs`
- Stats: Lighthouse section is now 2-column grid on sm+ screens
- `date()` filter: extended to support `"Y"`, `"n"`, `"X"`, `"MMM d"`, `"h:mm a"`, `"YYYY"` format strings
- New filters: `countInYearMonth`, `sortByDate`

## [1.8.3] - 2026-02-26

### Changed
- Keyboard shortcuts: removed all Ctrl/Cmd combos (hijacked browser shortcuts); now bare letter keys (h/b/f/s/n/t/r/d/?/) - no modifier required
- Added `/` shortcut for search navigation

### Fixed
- Changelog: removed 8-entry-per-month cap on git history commits (show all)
- Now archive: images constrained to max-h-48 so they don't dominate the timeline
