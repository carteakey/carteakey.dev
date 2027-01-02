# Contributor playbook for `carteakey.dev`

You're working at the `carteakey.dev` codebase, a personal blog and portfolio site built with Eleventy, Tailwind CSS, and Alpine.js. This playbook outlines the key guidelines, practices, and workflows to follow when contributing to this project.

The branch is `main`. This is where you should make all your changes.

Read [MANIFESTO.md](./MANIFESTO.md) first. It guides what belongs on the site, from writing and illustration to features and how we use AI. Apply its two questions when deciding what to add, keep, or leave out.

The [Protected Personality](./docs/DESIGN_LANGUAGE.md#protected-personality) list overrides the manifesto's cut question: never remove or tone down anything on it unless the owner asks for that specific change.

## Planning & Workflow Split

- **GitHub Issues** ([carteakey/carteakey.dev](https://github.com/carteakey/carteakey.dev/issues)): Site engineering & maintenance backlog (bugs, UI/CSS, performance/Lighthouse, accessibility, Eleventy tooling). Anything closed by a code commit or PR.
- **Notion (`carteakey.dev` → Publishing Pipeline)**: Editorial & publishing pipeline — post/folio/review ideas, stage tracking (`Idea` → `Outline` → `Hidden Draft` → `Public Draft` → `Preflight` → `Published` → `Distributed`), preflight readiness, cross-platform distribution copy/checklist (X, Substack, Medium, HN/Reddit), and recurring editorial cadence (`/now/`, moderation, `models.yaml`, gallery). Short-form `/notes/` (`notes-twitter-sync`), `/snippets/`, `/til/`, and `/quotes/#passages` (`src/quotations/`) stay git-direct and skip the pipeline DB.
- **Git repository**: Canonical prose, assets, frontmatter visibility (`hidden`/`draft`), media staging (`inbox/`), and parked architectural ideas or owner-decision logs in `docs/TODO.md`. Once a draft enters `src/posts/`, edit prose only in git — Notion links to it via `Repo Path`.
- **Forge (`~/wikis/forge`)**: Private & cross-project context (scratchpads, disclosures, multi-repo decisions). Do not mirror GitHub Issues or the Notion publishing board into Forge.

 ## 📋 PRE-EDIT CHECKLIST

**Adherence to these rules is mandatory, ALWAYS check this file and follow these rules.**

---

## 🧭 Guiding Principles

1. **Simplicity First**: Use a minimal approach. Avoid unnecessary complexity, libraries, or build tools.
   - **New pages are a last resort.** Before adding a page, extend an existing one, add a tag, or add a section. Every page is upkeep, a check target, and one more line in `/more/`; the 2026-11 pruning pass undid a lot of single-purpose pages.
2. **Dense Editorial / Workbench UI**: The site is a personal workbench. Prioritize `.surface` containers, document-oriented typography, mono labels, and high-density layouts over generic "dashboard" cards with heavy shadows and padding.
   - Collection pages must declare a clear archetype from `docs/DESIGN_LANGUAGE.md`: index, wall, shelf, or ledger.
   - Use the shared page header, view-toggle macro, persistent collection-view helper, surfaces, and editorial type primitives before adding local equivalents.
   - Feed-backed index pages render through the collection engine (`components/collection-index.njk`). Each collection page's views, controls, and the reason for them live in `src/_data/collectionViews.yaml`; change the entry, not page-local markup, and keep its `why` accurate. `npm run check:collections` enforces an entry for every page with `collectionArchetype`.
   - Visual exceptions are welcome for authored folios and content-led experiences, but incidental control and typography drift is not.
3. **Date Immutability & Canonical Conventions**: All permanent content (posts, folios, snippets) must have an explicitly declared `date` (and optionally `updated`) in its frontmatter. Never rely on file system modification times. Dates follow three canonical tiers: (1) dense list rows use `MMM d` (e.g. `Oct 16`, `Sep 30`) via `.feed-list-date` without ambiguous month-only or apostrophe years; (2) single pages, stream views, and grid cards use `readableDate` (`MMM d, yyyy`); (3) changelogs and hardware logs use ISO 8601 `YYYY-MM-DD`.
4. **2-Tag Maximum**: Every post must have **exactly 1–2 tags**. Use Title Case (e.g., `AI`, `Self-Host`, `Agents`). Never add a third tag - use a series folder for finer grouping instead.
5. **Every Post Has a Thumbnail**: each post in `src/posts/` must set `image` and `imageAlt` in front matter, pointing at a unique, post-specific sketch in `src/static/img/blog-sketches/unique/` (`{slug}-stamp-trim.png`). Generate it with the `sketches` skill (Part A). No shared category art, no reusing another post's image. `npm run check:content` fails the build on a missing `image`, a missing `imageAlt`, or an image file that does not exist. Only the internal template is exempt.
   - **Owner picks the thumbnail.** Follow the [local A/B review](docs/BLOG_SKETCH_IMAGES.md#local-ab-review) for every new post, including hidden drafts, and when replacing art. Show two distinct ideas and allow Neither. Keep unused candidates out of git. Ordinary edits keep the chosen sketch.
   - **Social preview convention**: keep `image` transparent for the site. The shared layout generates an uncropped, opaque 1200 × 630 PNG on paper (`#f4f3ee`) for transparent local images, and uses it for both Open Graph and Twitter. Never share raw transparent sketches or rely on CSS inversion in a social preview. `ogImage` may select a custom card; dimensions must describe the actual asset. Run `npm run verify` after building to check previews.
6. **Style Guide Is Law (No Invented Elements)**: `docs/DESIGN_LANGUAGE.md` and `docs/BLOG_POST_FEATURES.md` are binding, not suggestions. Where a line is marked *enforced*, it is law. A *judgement* line (see Basics in `DESIGN_LANGUAGE.md`) needs a stated reason to break, not permission.
   - Post content uses only the existing primitives: `{% callout %}`, `{% update %}`, `{% define %}`, `{% sidenote %}`, `{% annotate %}`, `{% wide %}`, `{% analysis %}`, `{% chart %}`, `{% image_cc %}`, `{% gallery %}`, Markdown tables, and fenced code. **Never** write raw `<div>`/`<svg>`/`<table>` blocks or Tailwind utility stacks (`text-sm text-stone-500 dark:...`, `rounded-*`, `shadow-*`, hardcoded teal/emerald/rose colours) inside a post.
   - If something truly needs a new element, **stop and propose it**: add it as a named, shared component (shortcode + semantic class in `tailwind.css` + an entry in `docs/BLOG_POST_FEATURES.md`) *before* using it in a post. Do not ship one-off markup. If a repeated pattern appears twice, give it a named class.
   - Interactivity (Alpine widgets, toggles) in a post needs an explicit reader task it serves. Default to a table.
   - One accent colour (`--accent-color`). No per-component palettes, gradients, rounded cards, or soft shadows.
   - **Sketches where suggested**: a spatial structure (tiers, flows, topologies, comparisons) that is currently an ASCII block gets a hand-drawn sketch via the `sketches` skill (Part B). Copyable text (trees, logs, terminal output, arithmetic) stays a fenced block; rows and columns stay a table; data goes in a chart via the `dataviz` skill (`{% chart %}`, `chartSvg()`, nine types, `/lab/charts/`). Posts may have a thumbnail (Part A) via `image:`; the two kinds of sketch follow separate rules.
   - Before finishing any post edit, check it against the Migration Checklist in `docs/DESIGN_LANGUAGE.md`, and run `npm run check:content`.
7. **Protect the Personality**: the elements listed under "Protected Personality" in `docs/DESIGN_LANGUAGE.md` (pixel name and typewriter, halftone avatar, footer scene, masonry home feed, sketches, post toys, grain, the type trio, the jokes in the copy, the breadth of slashpages) are not clutter. Simplify around them. Removing or replacing one needs the owner's explicit request in the current task; when unsure, ask. "Make it simpler" never means "make it generic".
8. **Design Guard (ratchet)**: `npm run check:design` fails on any *new* design drift (soft radii/shadows, gradients, off-palette colours, utility text stacks, inline styles, raw HTML in posts), invalid `authored_by`, an oldest-first or stale changelog, or an unregistered tag. Existing debt lives in `utils/design-baseline.json` and may only shrink. When you remove debt, run `node utils/check-design.mjs --update-baseline` to lock the gain in. Never raise the baseline to make a check pass: fix the markup, or use `--force` only with a stated reason in the commit message. Adding a tag deliberately means `--update-baseline --force`; first check whether an existing tag fits.
9. **Model-tier intake**: When a new model needs a board or tier placement, ask the owner the chat questions in `.agents/skills/update-model-list/SKILL.md` under “New-model intake”; do not create a public form or worksheet.

---

## Research and Attribution

- Preserve source URLs and author names during LLM-assisted research; don't discard citations when rewriting or proofreading.
- Keep a brief record of your starting idea before research. Distinguish that idea, source arguments, outside evidence, and your own measurements.
- Open and verify each source before citing it. Cite the original author or primary reference, not the LLM's summary or a search-results page.
- Link externally sourced claims near the relevant sentence, using inline links or footnotes. Keep quotations visibly quoted.
- If an argument, structure, analogy, or distinctive example is substantially adapted, use the documented `attribution` callout before the body and acknowledge the relevant sections. A Related Posts link or AI badge is insufficient.
- Populate `sources` with what each source contributed. Credit reused images at the image, distinguishing creators from sharing accounts.
- Before publishing, compare the draft against its main sources for wording and structure. Proofreading alone does not check provenance. If a source cannot be verified, remove the unsupported claim or mark the uncertainty instead of inventing a citation.

---

## ⚠️ Prohibited Practices

* ❌ **No Legacy Code**: Do not use `var`, jQuery, or write code for Internet Explorer compatibility.
* ❌ **Inventing Post Elements**: raw HTML/utility-class blocks in posts, or new components that are not documented in `docs/BLOG_POST_FEATURES.md` (see rule 6).
* ❌ **Hardcoded HTML for Data**: When building lists, folios, or attributions, use YAML data files or Markdown frontmatter. Do not hardcode HTML grids or `<div>` structures in templates.
  - Curated lists (bookmarks, projects, uses, quotes, now highlights and updates, random facts) support `enabled: false` on any entry: it stays in the file as a draft and never renders. Loop through the shared `enabled` filter (`{% for x in list | enabled %}`, and `| enabled | length` for counts) in any new template that renders such a list. Now-page items may be plain strings or `{ text, enabled }`. The repo is public, so a disabled entry is still readable on GitHub.
* ❌ **No Marketing Hype or Tier Branding**:
  - All posts must pass through the `human-writer` skill, even when declared `authored_by: ai-assisted` or `ai-generated`.
  - Models own technical detail, tables, and formatting; the author owns the voice. On story and build-log posts, point at the lines that read like a model and hand them back to the author instead of rewriting them, unless the author asks for a rewrite (human-writer Mode D). Human writing is guided by conventions, not scripts: a checker becomes the target and the voice gets lost.
  - Never invent artificial tier names like "Platinum tier", "Gold tier", or "Gold master". Describe setups plainly by engine and model (e.g. `Strata (dynamic expert cache)`, `llama.cpp plain master`, `llama.cpp + MTP draft`).
  - Avoid AI-generated marketing tropes: "game-changer", "changed the game", "blazing", "holy grail", "shatters the ceiling", or "takes the throne". State measured numbers (tok/s, prefill, VRAM) directly with natural skepticism.

---

## 🔄 Version Control & Commit Workflow

This project uses a manual versioning process. It is your responsibility to keep it accurate.

**Manual Workflow:**

1. **Code**: Make your changes following all guidelines.
2. **Test**: Use Browse MCP for in-browser screenshots, console checks, and interaction tests when it is available; the `visual-check` skill keeps headless Firefox as the fallback. Verify all functionality.

3. **Update `docs/CHANGELOG.md`**:

   * Add a new entry under the current date.
   * Use SemVer headings and clear sections `Added`, `Changed`, `Fixed`.
   * `/changelog/` groups releases by month under a short written summary in `src/_data/changelogSummaries.yaml`. Add the month's entry when a new month starts, and update it when the month's direction changes.

```
## [1.2.3] - 2025-09-11
### Added
- video.js: keyboard shortcut “K” for pause
```

4. **Commit**: Write a short, descriptive commit message (e.g., `fix(nav): correct mobile layout overlap`).

**Pre-commit checklist:**

* `npm run check` passes (`check:content`, `check:design`, `check:version`, then `verify` against `_site/`). A git pre-commit hook and `npm run build` run the checks for you; do not bypass with `--no-verify`.
* Browser tested, no console errors.
* Shortcuts intact.
* `versions.json` bumped correctly.
* `docs/CHANGELOG.md` updated.


5. **Batch Pushes**: Do not push every commit by default. Let roughly **5–10 commits** accumulate and push them together to conserve Netlify free-tier build minutes. After each commit, remind the user what the current unpushed batch contains, how many commits are waiting, and whether the batch is coherent enough to push now. Push sooner only when the user explicitly asks, the change is urgent/hotfix-grade, or the accumulated batch is already a sensible deploy unit.

6. Update the docs/TODO.md file if you added or fixed something that should be noted there.
---



- Site runs on the TEA stack: Eleventy 3 (`eleventy.config.mjs`), Tailwind 4 via CLI (`src/static/css/tailwind.css`), and Alpine enhancements embedded in `src/_includes/layouts/base.njk`.

- Eleventy source lives in `src/`; `_includes/layouts/*.njk` hold page shells, `_data/*.{js,yaml}` feed global data, and build output is `_site/` (don’t hand-edit it).

- Use `npm run start` for live work (parallel Eleventy serve + Tailwind watch). `npm run build` = Eleventy + Tailwind production passes used by Netlify (`netlify.toml`). When starting the local server, ALWAYS report the Tailscale URL alongside localhost (run `tailscale ip -4` to get the IP; the dev server binds to all interfaces, e.g. `http://<tailscale-ip>:8080/`).

- Local-only Eleventy re-run exists via `npm run build:11ty`; VS Code task “Build Eleventy site” wraps that command if you prefer the task runner.

- Collections: blog posts in `src/posts/*.md` (front matter `title`, `description`, `date`, optional `updated`, `hidden`, `tags`); snippets in `src/snippets`; pages like `now/` and `gallery.njk` expect matching data in `_data`. Tags must be **1–2 max**, Title Case (e.g. `AI`, `Self-Host`). Post `description` is the subtitle and feed summary: **120 characters max**, enforced by `check:content`. Visibility and display flags (`hidden`, `draft`, `featured`, `pinned`) are documented in `docs/POST_FRONTMATTER.md`.

- The post layout (`src/_includes/layouts/post.njk`) wires in upvotes, TOC, and Giscus. Keep `page.fileSlug` stable or update `upvotes.posts[slug]` in `src/_data/upvotes.js`.

- Global metadata comes from `src/_data/metadata.yaml`; navigation ordering uses `eleventyNavigation` and the layout menu logic in `base.njk`.

- Templates opt into nav by adding front matter like `eleventyNavigation: { key: 'Projects', order: 5 }`; `base.njk` filters to show About/Blog/Now inline and everything else under the overflow menu.

- Dynamic data modules rely on `@11ty/eleventy-fetch` `AssetCache`: e.g., Spotify (`_data/spotify.js`), Steam (`_data/steam.js`), quotes (`_data/qotd.js`), GitHub (`_data/github.js`). They cache into `.cache/`; keep cacheable fallbacks and guard for missing env vars.

- Public activity feeds: Goodreads (`_data/reading.js`) populates `/reading/` and `/now/` with cover thumbnails; manual books, hardcover entries, cover URLs, notes, and Kindle progress overrides live in `_data/reading-manual.yaml`. The shelf prints covers in one-bit ink from `src/static/img/books/<title-slug>.png`; run `npm run ink:covers` after new books sync, or `npm run ink:covers -- "Title" <file or URL>` for one book. A book without a print shows its plain cover in grey, or its title. Letterboxd (`_data/watching.js`) populates `/watching/` and `/now/` with poster thumbnails parsed from RSS descriptions; its RSS feed includes only films logged as dated diary entries, while optional additions, poster URLs, and overrides live in `_data/watching-manual.yaml`. Both integrations cache for six hours and require no credentials.

- Notes & Twitter/X workflow: Site notes in `src/notes/` are the canonical source of truth. Syndicate notes to X via `npm run syndicate:note <path>` (previews by default; `-- --post` publishes; supports thread splitting, resuming, and `--set-url`). Ingest tweets to notes on-demand via `npm run ingest:tweet -- <url>` (downloads media to `src/static/img/notes/`, sets `tweet_url`). Both directions use `tweet_url` frontmatter to prevent loops and display bidirectional links on single notes and note index cards. Reference skill `.agents/skills/notes-twitter-sync/SKILL.md`.

- Before replacing the editable `/now/` content in `_data/nowPage.yaml`, preserve the outgoing snapshot in `src/now/archive/YYYY-MM-DD.md`. Dynamic Goodreads and Letterboxd sections do not require a new archive snapshot on each feed refresh.

- Data helpers like `src/_data/stats.js` expect Eleventy collections (`data.collections.posts`, `tagList`, etc.); when creating new computed data, follow the pattern of exporting plain objects with functions.

- Required env secrets: Spotify (`SPOTIFY_CLIENT_ID/SECRET/REFRESH_TOKEN`), Steam (`STEAM_API_KEY/STEAM_USER_ID`), Upstash (`UPSTASH_REDIS_REST_URL/TOKEN`), OpenAI (`OPENAI_API_KEY`), OpenRouter (`OPENROUTER_API_KEY`, optional model/site vars), Local LLM (`LOCAL_LLM_URL`, `LOCAL_LLM_TOKEN`), ImgCart (`IMGCART_URL`, `IMGCART_TOKEN`). Load them locally via `.env` before running data-dependent builds or media imports.

- agentcart (`/ask/`, `netlify/edge-functions/ask.js`): the site's terminal Q&A. Its env vars (`ASK_*`, `LOCAL_LLM_*`), routing, limits, corpus rules and local testing live in [`docs/AGENTCART.md`](./docs/AGENTCART.md). New public content is indexed automatically on the next build; hidden pages never are.


- Netlify Function `netlify/functions/upvote.js` powers the upvote widget; GET returns counts, POST increments. Local changes should preserve method handling and JSON payload structure.

- Netlify bundles `netlify/functions/` with esbuild into a **CommonJS** package (`"type": "commonjs"`). Shared code imported from *outside* that directory is shipped as its own module with its original extension, so a `.mjs` helper becomes a `require()` of an ESM file and resolves to an empty module at runtime: the build stays green and the function returns 502 on every request. Keep out-of-directory helpers `.js` (`config/slugs.js`), put function-only helpers inside `netlify/functions/` (underscore-prefixed files such as `_runtime-log.js` are not deployed as functions), and run `npm run check:functions` after touching either side. It bundles like Netlify does, loads every handler, and fails on requires the zip cannot resolve. `npm test` also imports every function module.

- Engagement data lives in Upstash Redis (`upvotes:*`, `views:*`, `reactions:*`, `visitors:total`, `newsletter:*`, `web-vitals:*`). Take a full export with `npm run redis:backup` (writes `backups/redis-<timestamp>.json`, gitignored) and replay one with `npm run redis:restore -- <file>` (`--dry-run` first, `--replace` to delete before rewriting). Restore overwrites strings and merges hashes/sets/lists/zsets, so it is additive for collections.

- Image tooling: ALWAYS use custom Eleventy shortcodes for images rather than standard markdown `![]()` syntax.
  - **Default for all NEW media (`img.carteakey.dev` / R2-first):** Route new photography, vibes, AI memes, post screenshots, GIFs, and infographics through `https://img.carteakey.dev` (edge-cached at Cloudflare PoPs via `caches.default`) instead of committing new binaries to `src/static/img/`. Keep only tiny versioned post thumbnails (`src/static/img/blog-sketches/unique/{slug}-stamp-trim.png`), Excalidraw sources (`diagrams/`), and small inline sketches in git.
  - **Prefix convention on `img.carteakey.dev`:**
    - Photography (`/gallery/`): `carteakey/photos/<slug>.webp` + `carteakey/photos/thumbs/<slug>.webp` → `node utils/drain-imgcart-inbox.mjs upload <file> --slug carteakey/photos/<slug> --max-edge 1600 --webp --thumb-width 480` (strips EXIF/GPS automatically) → prepend `{ path, thumb, width, height, ... }` to `src/_data/photos.yaml`.
    - Vibes (`/vibes/`): `carteakey/vibes/<slug>.webp` → append `{ url, width, height, title, date, enabled: true }` under `remote:` in `src/_data/vibes-manual.yaml`.
    - AI Memes (`/folio/agent-tick/`): `carteakey/ai-memes/<slug>.webp` → set `image: "https://img.carteakey.dev/carteakey/ai-memes/<slug>.webp"` in `src/_data/ai-memes.yaml`.
    - Posts / Notes / Reviews: `carteakey/posts/<post-slug>/<name>.webp` or `carteakey/notes/<slug>.webp` → embed with `{% remote_image %}` or `{% remote_image_cc %}`.
    - Infographics: `infographics/<slug>.png` (or promote directly from `_inbox/` via `node utils/drain-imgcart-inbox.mjs promote <id> --slug infographics/<slug>`).
  - For already-hosted remote images (`https://img.carteakey.dev/...`), ALWAYS use the remote shortcodes so Eleventy does not download and re-optimize them at build time:
    - `{% remote_image "https://img.carteakey.dev/carteakey/posts/slug/example.webp", "Alt text", "optional-css-classes" %}`
    - `{% remote_image_cc "https://img.carteakey.dev/carteakey/posts/slug/example.webp", "Alt text", "optional-css-classes", "Optional visible caption" %}`
  - For existing repo-owned images, sketches, and thumbnails, use project-root-relative paths (e.g., `"./src/static/img/..."`):
    - `{% image "./src/static/img/my-image.png", "Alt text", "optional-css-classes" %}`
    - `{% image_cc "./src/static/img/my-image.png", "Alt text", "optional-css-classes", "Optional visible caption" %}`
  - Legacy local photo scripts (`utils/add-photo.mjs` / `utils/bulk-add-photos.mjs`) still work for local `src/static/img/photography/` imports; prefer `drain-imgcart-inbox.mjs upload` for new additions. GIFs bypass processing via `mapSrcToPublicUrl`.
  - Post attachments are copied once into `_site/blog` by the `eleventy.after` hook, so keep post asset URLs under `/blog/...`. Legacy `/posts/...` asset URLs are kept alive by `src/_redirects`.
  - `npm run images:optimize` losslessly recompresses PNGs in `src/static/img` (only rewrites when smaller); `npm run images:check` reports what is still compressible.

- Styling lives in `src/static/css/tailwind.css` with Tailwind v4 `@theme` tokens and custom fonts copied via passthrough; regenerate CSS through the Tailwind CLI scripts rather than editing `_site/css` directly.
- CMS editing goes through Netlify CMS (`src/admin/config.yml`); any new collection should update both the folder structure and allowed fields there.

- Build ignores: `.eleventyignore` skips `README.md`. Formatting defaults to two-space indent per `.editorconfig` / `.prettierrc`.

- Hosting/automation: Netlify deploys on pushes to `main`; GitHub Action `.github/workflows/main.yml` pings `NETLIFY_BUILD_URL` nightly at 00:00 UTC to refresh dynamic data.
- CI: `.github/workflows/build.yml` runs `pnpm run lint`, `pnpm run build`, and `pnpm run verify` on every pull request and every push to `main`. It sets no secrets on purpose: every dynamic data module must fall back cleanly when its credentials are missing.

- When adding new data files, export plain functions/objects so Eleventy’s data cascade can consume them (`export default async function(data) { … }`). Stick to ESM (`type: "module"`).

- If adding new interactive features, prefer Alpine snippets inside `base.njk` blocks and remember dark-mode + accent-theme helpers already manipulate the DOM on load.

- Keep third-party assets self-hosted when possible (fonts copied via passthrough, Prism theme switched in `base.njk`). Any CDN additions should degrade gracefully during prerender builds.

- Clear the `.cache/` directory if you need fresh API fetches; Netlify plugin `netlify-plugin-cache` persists it between builds, so handle cache busts deliberately.

- Run `pnpm test` (`node --test "test/**/*.test.mjs"`) for publishing unit tests, and sanity-check changes with `npm run build` and spot-verify key pages (`/`, `/posts`, `/now`) in the local server before pushing.
