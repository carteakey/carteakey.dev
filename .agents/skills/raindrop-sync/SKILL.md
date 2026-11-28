---
name: raindrop-sync
description: >
  Universal Raindrop.io capture and sync router for carteakey.dev, Notion Publishing Pipeline,
  and Forge. Reads toggleable feature flags from .agents/skills/raindrop-sync/config.yaml to
  selectively import and route highlights, quotes, quotations, bookmarks, articles, notes,
  TILs, lexicon entries, snippets, post ideas, and private Forge references, triage Read Later,
  verify primary attribution, and mark processed items in Raindrop.
---

# Raindrop Sync Skill (Raindrop.io -> carteakey.dev, Notion & Forge)

Use this skill when the owner asks to "sync Raindrop", "import my Raindrop clips", "sync Site Inbox", "drain Raindrop", "triage Read Later", or batch-route saved web highlights, articles, bookmarks, and notes into `carteakey.dev`, Notion, or Forge.

**Feature flags live in [config.yaml](./config.yaml).** Always read `config.yaml` first — only run features with `enabled: true` (unless the user explicitly overrides them for the current run, e.g. *"only bookmarks and post ideas"* or *"skip forge"*).

---

## Feature Configuration & Selective Toggles

1. Read `.agents/skills/raindrop-sync/config.yaml` at the start of every run.
2. Ignore any feature with `enabled: false`:
   - Do **not** query its Raindrop tag.
   - Do **not** select it during auto-routing.
   - If the user asks to enable/disable a feature permanently (e.g. *"turn on app swaps"* or *"disable forge routing"*), edit `enabled:` in `config.yaml` directly.
3. If a feature declares `requires_mcp` (e.g. `notion`, `forge`) and that MCP server is unavailable in the current session, skip that feature and tell the user why rather than failing the whole batch.
4. **Privacy boundary (non-negotiable):**
   - Items tagged `forge` belong strictly to the private Forge vault (`forge` MCP). Never write `forge`-only material into the public `carteakey.dev` repo.
   - An item can legitimately carry tags from **multiple scopes** (e.g. saved in `Site Inbox` *and* tagged `post-idea`). Because each scope uses its own processed tag (`site-imported`, `notion-imported`, `forge-imported`), multi-scope routing works cleanly without blocking other scopes.

---

## Capture Contract (How Clips Enter Raindrop)

- **Default public capture (0 tags):** Highlight a passage or save a link into the **`Site Inbox`** collection. Auto-routes across enabled `auto_route: true` features (`quote`, `quotation`, `bookmark`, `note`), or follows an explicit cue in the Raindrop `note` field (e.g. *"lexicon: Chesterton's fence"*, *"snippet for CachyOS"*).
- **In-place capture (any collection):** Keep a bookmark in `Reference`, `Read Later`, or `Tools` and add `site-clip` (auto-route) or any enabled feature tag:
  - **Public site (`scope: site`):** `site-quote`, `site-quotation`, `site-bookmark`, `site-note`, `site-til`, `site-lexicon`, `site-snippet`, `site-skill`, `site-swap`, `site-media`
  - **Editorial (`scope: notion`):** `post-idea`, `post-source`
  - **Private dev wiki (`scope: forge`):** `forge`
- **Steering via Raindrop `note`:** Any short instruction written in the Raindrop `note` field guides routing, framing, or which project/post an item attaches to.
- **Managed state tags:** `site-imported`, `notion-imported`, `forge-imported`, and `site-skip`.

---

## Workflow

### Step 1 — Load Config & Pull Pending Items from Raindrop MCP

1. Parse `.agents/skills/raindrop-sync/config.yaml` and compute the set of **active features** (`enabled: true`, minus any per-run exclusions, plus any per-run inclusions).
2. If the user asked for a **maintenance workflow** (`read_later_triage` or `unsorted_mining`), jump to [Maintenance Workflows](#maintenance-workflows) below.
3. Resolve `Site Inbox` dynamically via `raindrop:find_collections` (`{ search: "Site Inbox" }`).
4. Query unprocessed bookmarks **only for active scopes/features**:
   - **If any `scope: site` feature is active:**
     - `find_bookmarks({ collection_ids: [siteInboxId], lacks_tags: ["site-imported", "site-skip"] })`
     - `find_bookmarks({ has_tags: ["site-clip"], lacks_tags: ["site-imported", "site-skip"] })`
     - For each active `scope: site` feature's `tag`: `find_bookmarks({ has_tags: [tag], lacks_tags: ["site-imported", "site-skip"] })`
   - **If any `scope: notion` feature is active (and `notion` MCP is available):**
     - For each active `scope: notion` feature's `tag`: `find_bookmarks({ has_tags: [tag], lacks_tags: ["notion-imported", "site-skip"] })`
   - **If `forge` is active (and `forge` MCP is available):**
     - `find_bookmarks({ has_tags: ["forge"], lacks_tags: ["forge-imported", "site-skip"] })`
5. Deduplicate by `(bookmark_id, scope)`. If nothing is pending across active features, report that the queue is empty (listing which features were active) and stop.
6. Fetch highlights for all matched bookmarks via `raindrop:find_highlights({ bookmark_ids: [...] })`.
   - Treat distinct highlights on one bookmark as separate candidate rows (or combine consecutive fragments of one passage and note that in the table).

---

### Step 2 — Verify Primary Attribution & Clean Metadata (Mandatory)

Follow `AGENTS.md` (*Research and Attribution*) for every item with a URL:

1. Call `raindrop:fetch_bookmark_content({ bookmark_id })` to read surrounding context. If Raindrop's cached text is empty or truncated, fetch the live URL directly.
2. **Verify primary attribution:** Never attribute a third party's quote to the blogger or aggregator who shared it (e.g. `"A friend of Scott Aaronson"` quoted in `Shtetl-Optimized`, not `"Scott Aaronson"`).
3. Clean canonical URLs: strip tracking params (`utm_*`, `fbclid`, `gclid`, `ref`, `s`) while preserving meaningful IDs (`?p=10379`, `?v=...`).
4. Deduplicate against existing repo content (`src/_data/quotes.js`, `src/quotations/`, `src/_data/bookmarks.yaml`, `src/lexicon/`, `src/snippets/`) before proposing.

---

### Step 3 — Classify & Present Confirmation Table

1. Read `knownTags` from `utils/design-baseline.json`.
   - Every `src/quotations/`, `src/notes/`, `src/til/`, `src/lexicon/`, and `src/snippets/` entry MUST use **1–2 existing Title Case tags** from `knownTags`. Never invent an unregistered tag without explicit owner approval (`npm run check:design` enforces this).
   - `src/_data/bookmarks.yaml` is not gated by `knownTags`.
2. Route each item using explicit tags first, then Raindrop `note` cues, then auto-routing across enabled `auto_route: true` features:
   - Highlight text present, or quoted passage + URL -> `quotation`
   - Short standalone aphorism / life lesson -> `quote`
   - Bare URL (person/blog homepage vs standout essay/project) -> `bookmark` (`blogroll` vs `artifacts`)
   - URL + personal take/commentary in Raindrop `note` -> `note` (draft `hidden: true`)
3. Present a single concise Markdown table and **wait for confirmation** (`behavior.require_confirmation`):

| # | Feature | Scope | Author / Title | Excerpt / URL | Tags | Notes |
|---|---|---|---|---|---|---|
| 1 | `quotation` | site | A friend of Scott Aaronson | "After years of crackpot..." (`scottaaronson.blog/?p=10379`) | `AI`, `Math` | Quoted in Shtetl-Optimized |
| 2 | `bookmark` (artifact) | site | Example Essay | `https://example.com/essay` | `Systems`, `Web` | Plain 1-line summary |
| 3 | `post_idea` | notion | Local GPU bottlenecks | `https://example.com/gpu` | — | Publishing Pipeline -> `Idea` |
| 4 | `forge` | forge | Tailscale ACL recipe | `https://example.com/acl` | `homelab` | `inbox/tailscale-acl-notes.md` |

Let the owner re-route, edit tags/attribution, or mark rows to skip before executing.

---

### Step 4 — Execute per Feature

#### `quote` (`src/_data/quotes.js`)
Append to exported array; preserve deliberate line breaks with `\n`; normalize curly apostrophes to straight `'`:
```js
  {
    quote:
      "Line one,\nline two.",
    author: "Author Name",
  },
```

#### `quotation` (`src/quotations/YYYY-MM-DD-<slug>.md`)
```markdown
---
author: "Author Name"
authorUrl: "https://author-homepage.example" # optional; omit if unnamed/unknown
source: "Source Title"                       # optional
sourceUrl: "https://canonical-url.example"   # optional
date: YYYY-MM-DD HH:MM:SS
tags: ["TagOne", "TagTwo"]
---
Exact quoted passage without outer quotation marks.
```
No em dashes in `author` or `source`; use `:` or `-`.

#### `bookmark` (`src/_data/bookmarks.yaml`)
Append under `blogroll:` (`name`, `url`, `description`, `tags`) or `artifacts:` (`title`, `url`, `description`, `tags`). Keep `description` to one plain, factual sentence with zero hype or em dashes.

#### `note` (`src/notes/YYYY-MM-DD-<slug>.md`)
Always set `hidden: true` and `authored_by: human` so the owner finishes the voice before publishing:
```markdown
---
title: "Short Title"
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: "Brief one-line summary"
date: YYYY-MM-DD
authored_by: human
tags: ["TagOne", "TagTwo"]
hidden: true
---
```

#### `til` (`src/til/YYYY-MM-DD-<slug>.md`)
Draft with `hidden: true`, `authored_by: human`, `date: YYYY-MM-DD`, and 1–2 `knownTags`.

#### `lexicon` (`src/lexicon/<slug>.md`)
```markdown
---
title: "Concept Name"
date: YYYY-MM-DD HH:MM:SS
description: "One plain sentence defining the concept."
tags: ["TagOne", "TagTwo"]
author: "Originator / Source Author"
source: "Source Title"
sourceUrl: "https://canonical-url.example"
---
Short, plain explanation grounded in the verified source (no AI filler).
```

#### `snippet` (`src/snippets/<slug>.md`)
```markdown
---
title: "Short Imperative Snippet Title"
description: "One plain line describing what it does."
date: YYYY-MM-DD
authored_by: ai-assisted
slug: <slug>
tags: ["TagOne", "TagTwo"]
---
```
Include the clean code/config block and link back to the primary source.

#### `skill` (`src/skill-library/<slug>.md`, disabled by default)
Matches `src/admin/config.yml` `skills` fields (`title`, `description`, `date`, `sourceName`, `fileUrl`, `tags` [1–2], body notes).

#### `app_swap` (`src/_data/lightweightApps.yaml`, disabled by default)
Append a candidate entry with `enabled: false` and `on_my_mac: false` (leave unmeasured `ram`/`disk` fields out until measured locally on the Mac).

#### `media_inbox` (`inbox/`, disabled by default)
Download image URLs from Raindrop bookmarks into `inbox/` with clean kebab-case filenames, then hand off to the `media-import` skill for Sortling classification.

#### `post_idea` (Notion MCP -> `carteakey.dev` Publishing Pipeline)
- Search Notion for the `Publishing Pipeline` database via `notion:notion-search`.
- Create a page via `notion:notion-create-pages` at stage `Idea` containing:
  - Owner's steering note (starting idea recorded verbatim before research, per `AGENTS.md`).
  - Verified source URL, author, and any Raindrop highlights preserved verbatim.

#### `post_source` (Notion MCP or active draft in `src/posts/`)
- If the Raindrop note names an existing draft in `src/posts/`, append the verified entry to its `sources:` frontmatter (`title`, `author`, `url`, `contribution`).
- Otherwise locate the matching card in Notion `Publishing Pipeline` and append the source + highlights there.

#### `forge` (Forge MCP -> `~/wikis/forge`)
- Follow Forge's operating guide: lowercase `snake_case` frontmatter properties, `YYYY-MM-DD` dates, lowercase tags, `type: note`.
- If the Raindrop note links to an existing Forge project (check `forge:list_notes`), write under `projects/<slug>/` with `project: "[[Name]]"`; otherwise write a clean distilled reference note under `inbox/` (`#rough`) via `forge:write`, preserving the source URL and key highlights.

---

### Step 5 — Fast Verification (When `scope: site` Files Changed)

Run the fast gate (~2 seconds):
```bash
npm run lint && npm run check:content && npm run check:design
```
Do **not** run full `npm run build` per snip unless the owner asks or is about to push a commit batch (save `npm run build && npm run verify` for pre-push verification).

---

### Step 6 — Mark Processed in Raindrop

Only **after** writes and checks succeed, call `raindrop:update_bookmarks`:
- Add the corresponding scope processed tag (`site-imported`, `notion-imported`, or `forge-imported`).
- Remove `site-clip` if present and `scope: site` completed.
- For owner-rejected rows, add `site-skip` (and remove `site-clip`).
- Respect `raindrop.keep_in_collection: true`: do **not** move bookmarks into `Reference` automatically.

---

### Step 7 — Commit Guidance

- Routine content snips do **not** require bumping `versions.json` or `docs/CHANGELOG.md`.
- Only commit if `behavior.auto_commit` is `true` or the owner explicitly asks (use `commit-batches` when unrelated files are dirty).
- Respect the site's batched-push cadence (5–10 commits per push).

---

## Maintenance Workflows

### `read_later_triage` (when `features.read_later_triage.enabled: true`)
1. Locate `Read Later` via `raindrop:find_collections` and pull its bookmarks via `find_bookmarks`.
2. Group by topic/theme, flag stale or broken links (`has_broken_link: true`), surface the top 3–5 highest-signal reads with 1-line summaries, and propose actions (keep, archive to `Reference`, promote to `Site Inbox` / `post-idea` / `forge`, or trash).
3. Wait for confirmation before modifying any Raindrop items.

### `unsorted_mining` (when `features.unsorted_mining.enabled: true`)
1. Use `raindrop:find_misplaced_bookmarks`, `raindrop:find_mistagged_bookmarks`, or `find_bookmarks({ collection_ids: [-1], is_duplicate: true })` / `has_highlights: true` in small batches (e.g. 25 items at a time).
2. Propose cleanup or promotion candidates in a confirmation table before changing anything.
