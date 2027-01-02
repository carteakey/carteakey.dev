# carteakey.dev Design Language

This site is not a product landing page. It should read like a personal notebook, archive, and workbench built by one person who thinks in systems, accumulates artifacts, and publishes in public.

The visual goal is not polish for its own sake. The goal is to make the structure feel authored.

> This document describes where the visual language landed. For the
> rounds that got cut, the reasoning behind specific decisions, and
> technical learnings along the way, see
> `docs/DESIGN_EXPERIMENTATION_LOG.md`.

## Protected Personality

These elements are the site's identity. Cleanup, declutter, and simplification work must route around them, not through them. Removing, replacing, or "toning down" any of them requires the owner to ask for that specific change in the current task. If you are unsure whether something is personality or clutter, ask before touching it.

| Element | Where | Why it stays |
| --- | --- | --- |
| Pixel name "Hi, I'm Kartikey." and the typewriter line | Homepage intro | The site's signature; the owner has explicitly kept the typewriter. |
| Halftone cobalt avatar | Homepage, post byline | The face of the site. Keep it large enough to read (about 6rem or more). |
| Footer pixel landscape, its caption, and the now-playing strip | Every page | The "quiet place at the edge of the internet" sign-off. |
| Masonry "From the workbench" feed with mixed card sizes | Homepage | Varied sizes are the point; do not flatten into rows or a two-column index. |
| Hand-drawn sketch thumbnails and in-post sketches | Posts, lists | Authored artwork, not stock imagery. |
| Post toys: upvote, emoji reactions, reading tracker, Copy as Markdown, comments | End of posts | Small, playful, and personal. Consolidate their layout if needed; never delete them as "widgets". |
| Moon and other halftone pieces | `/now/`, halftone scenes | Part of the duotone/halftone identity. |
| Paper grain in both themes and the single cobalt accent | Site-wide | Texture over gradients; one committed colour. |
| Type trio: Iosevka Aile, Ioskeley Mono, Fraunces titles, Press Start 2P name | Site-wide | Chosen deliberately through the font lab (`/lab/fonts/`). Try alternatives there, not in production. |
| Jokes and asides in copy ("Expert: Procrastination", random facts, "based guy") | About, now, footer | The voice. Do not rewrite copy into neutral product language. |
| Breadth of slashpages (reading, watching, listening, games, vibes, lexicon...) | `/more/` | The archive is the point. Merge or retire pages only when asked. |

What decluttering is allowed to do: remove duplicated content, dead or broken chrome, empty states that say nothing, stale labels, and repeated navigation. The `declutter` branch (October 2026) is the cautionary example: its ideas about duplicate DOM and stray chrome were good, but replacing the typewriter, the masonry feed, and the slashpages with tidy two-column ledgers made the site generic, and most of it was not merged.

## Core Feel

- Dense, but intentional
- Editorial, not corporate
- Squarish, not bubbly
- Archival, not app-like
- Personal, not branded startup clean
- Calm paper/workbench surface with pockets of chaos

The homepage should feel like an index to a body of work. Post pages should feel like reading a page from an active notebook. Collection pages should feel like shelves, ledgers, and folders.

## Basics

What the site will not do. Adapted from the pledge list on [Back to Basics](https://gobacktobasics.com/) and narrowed to fit this site. Each line has a kind:

- **enforced**: a check fails the build or commit. These are law.
- **monitored**: a check reports but does not block. Treat a regression as a bug.
- **judgement**: no check exists, so the line states its intent instead. Breaking one needs a reason, not permission.

| Line | Kind | What it means here |
| --- | --- | --- |
| No decorative gradients | enforced (`check:design`) | Functional fades stay: scroll-edge fades, the `ink` mask, the grain vignette. Nothing that is there to look glossy. |
| No layout shift | enforced (`check:design`, plus Lighthouse CLS) | Every template `<img>` sets `width`/`height` or an `aspect-ratio`. Async slots (ads, embeds) reserve their height. |
| Not slow | monitored (Lighthouse) | No render-blocking third-party scripts. Scripts are `defer` or `async`, and libraries are self-hosted in `static/js/`, not loaded from a CDN. |
| No reinventing the wheel | enforced (`check:collections`, AGENTS rule 6) | Use the shared primitives and the collection engine before writing page-local equivalents. |
| No junk | judgement | Delete unused selectors, keyframes, scripts and fonts as soon as you find them, then lower the baseline. |
| Test mobile | judgement | Check at 375px before calling a change done. The home feed drops masonry below 768px, so look at it there. |
| Motion has to be the point | judgement | No infinite or attention-seeking animation on icons or chrome. The typewriter and terminal cursor are the exceptions, because they are the personality. All motion respects `prefers-reduced-motion`. |
| Inline before dialogs | judgement | Don't put information in an overlay that could sit in the page. A lightbox is fine where the reader asked to look closer (`/gallery/`). |
| Write with thought | judgement | The `human-writer` pass, and no hype (see AGENTS). |
| Not boring | judgement | See Protected Personality. Subtracting never means making the site generic. |

Deliberately not adopted: "I will not devour details". Density is the point here (see Visual Principles). Progressive blur and liquid glass need no line, because flat surfaces already rule them out.

Last line: **Only what a check can decide becomes a rule.** A taste call stays a guideline with its intent written down. If a guideline keeps getting broken, either write a check for it or rewrite the line.

## Visual Principles

### 1. Density is a signal

Whitespace is allowed, but not as the default answer to every layout problem.

Good density:
- tightly organized lists
- visible structure in the first viewport
- multiple meaningful entry points on the homepage
- rows, indexes, counts, metadata, and cross-links

Bad density:
- giant empty gutters with one small card floating in them
- oversized hero sections
- one item per screen when several can coexist cleanly
- decorative spacing that makes the site feel generic

### 2. Structure should reveal the mind behind the site

The site should expose:
- what gets written
- what gets saved
- what gets built
- what is still unfinished

Pages should feel like curated shelves, not a social feed or SaaS dashboard.

### 3. Squareness wins

Use sharp or nearly-sharp edges.

- Border radius should stay minimal.
- Avoid soft bubble buttons, soft pills, and floating glass cards.
- Lists, panels, and controls should feel flat, printed, and deliberate.

### 4. Texture over gradients

The page background should feel like light textured paper.

- Prefer paper/noise texture
- Prefer subtle tonal variation
- Avoid glossy gradients, blobs, neon glows, and glassmorphism
- Confirmed the hard way: a generative soft-blurred-blob SVG wash tried
  behind the homepage intro read as a generic AI-hero gradient the moment
  it was actually visible enough to notice - removed. Grain and halftone
  dot-screen are textures; soft gradient blobs are not, no matter how
  muted the color.

## Typography System

Typography is the primary design language. If the type is wrong, the page falls back into generic UI.

### Font Roles

#### Display font
Use for:
- major titles
- content titles in indexes
- section names that should feel authored

Tone:
- literary
- confident
- high-contrast

Current role:
- `var(--font-display)`

Examples:
- homepage featured title
- site index section names
- recent activity entry titles
- note titles
- major page titles

#### Serif body/supporting font
Use for:
- descriptions
- supporting copy
- notes/excerpts
- sidebar prose
- status copy
- commentary text

Tone:
- editorial
- readable
- reflective

Current role:
- `var(--font-serif)`

Examples:
- homepage descriptive blurbs
- note index body
- post support copy
- quote/source support text where appropriate

#### Monospace meta font
Use for:
- dates
- labels
- section kickers
- breadcrumbs
- counts
- small navigation metadata

Tone:
- archival
- index-like
- technical

Current role:
- `var(--font-mono)`

Examples:
- `Recent Activity`
- breadcrumbs
- dates
- counters
- small labels like `Writing`, `Notes`, `Outline`

#### UI sans
Use sparingly.

Use only for:
- functional controls that genuinely benefit from a neutral UI tone
- small technical widgets when editorial type would hurt clarity

Do not use it as the default answer for page copy.

Current role:
- `var(--font-sans)`

## Type Rules

### Use semantic classes, not one-off utility stacks

Bad:

```html
<p class="text-sm text-gray-500 dark:text-gray-400 font-semibold">
```

Good:

```html
<p class="home-directory-note">
<a class="feed-list-title">
<div class="note-index-body">
```

Reason: the redesign lives in semantic classes. Utility-only text styling breaks the cascade and causes mixed old/new typography across pages.

### Default mapping

- Titles of things to read: display
- Descriptions of things: serif
- Labels and metadata: mono
- Control-only UI: sans if needed

If unsure, choose serif over sans for content, and mono over sans for metadata.

### Date conventions

Dates follow three distinct, intentional tiers across the site:

1. **Compact list rows (`MMM d`)**:
   Used in `.feed-list-date` across all dense `.feed-list-row` lists (Writing, Series Folders, Tags, Reviews, Snippets, TILs, and the list toggles on Feed and Notes). E.g. `Oct 16`, `Sep 30`. Always includes the day to keep rows distinguishable and fits the `4rem` monospace column. Avoid ambiguous `MMM ’yy` formats (e.g. `Oct ’26`), which readers confuse with the day of the month and which collapse multiple posts in a month into duplicate labels.
2. **Full editorial dates (`MMM d, yyyy`)**:
   Used in single-item page headers (posts, notes, snippets, tils, lexicon, skills), stream views, masonry grid cards, public activity feeds (reading, watching, workouts, status), and `/now/`. E.g. `Oct 16, 2026`. Formatted with `readableDate`.
3. **Technical ledger dates (`YYYY-MM-DD`)**:
   Used in chronological version releases and hardware spec logs (`/changelog/`, `/uses/` changelog, `/devices/` logs). E.g. `2026-10-18`. Formatted as ISO 8601 for strict chronological scanning.

## Layout Language

### Homepage

The homepage is an index, not a hero.

It should include:
- a fast sense of who this is
- entry points into writing, notes, projects, reading, etc.
- a visible current signal
- recent activity that feels important, not leftover

Sections get denser as you scroll, and each has its own visual weight: intro (personality), Start here (three picks with large sketches: one thinking, one building, one experimenting), Now shipping (one strip of marks and names), From the workbench (the masonry, with light frames and unboxed type labels).

It should not feel like:
- a startup homepage
- a portfolio splash screen
- a single-feature landing page

### Collection pages

Collection pages should read like catalogs.

- prefer rows over isolated cards
- keep dates visible
- let titles carry weight
- use description text as editorial support, not filler

Rows are the safe default, not a universal mandate. Choose the shape that best expresses the collection:

- **Index** — writing, snippets, changelogs, and other title-led archives. Default to a compact chronological list.
- **Wall** — projects, mixed feed items, quotes, and other objects whose varied size is meaningful. Default to a dense masonry grid.
- **Shelf** — books, films, games, and other cover-led collections. Use a regular visual grid when equal-sized media matters more than text rhythm. Books may also stand as spines on a plank, with the covers behind the view toggle (`/data/#reading`, `components/book-shelf.njk`).
- **Ledger** — stats, repositories, status, and comparable records. Use aligned rows or a table.

Do not force every collection into the same layout. Cohesion comes from the shared header, type roles, surfaces, metadata, spacing, and controls. Character comes from choosing the right archetype.

Every collection page declares its archetype in front matter so the choice stays deliberate:

```yaml
collectionArchetype: shelf
```

Every collection page also has an entry in `src/_data/collectionViews.yaml`, the collection registry. The entry records the archetype, the page's views and controls, and a one-line `why`, so each shape is visibly a decision, including pages that stay bespoke (`engine: false`). `npm run check:content` verifies that each registered page declares the matching archetype; `npm run check:collections` fails when a page declares `collectionArchetype` without a registry entry, or when an entry is incomplete. Add the entry when a collection is created, and read the `why` before changing one.

### Collection engine

Feed-backed index pages (Writing, Feed, Notes, Lexicon, Snippets, TIL, Quotations, Reviews) render through one engine, `components/collection-index.njk`. The page sets `collectionKey` and includes it after the page header; its registry entry decides everything else:

- **Views** — any of `stream`, `list`, `grid`; the first is the default. One view means no toggle.
- **Rows and cards** — always `feedCard` (`list`, `stream`, or the default card). Writing's list row is the reference row: mono date, optional stamp, title, one-line summary, tags docked right.
- **Grouping** — `year` (sticky year headings, pinned first) or `alpha`, with optional Jump-to pills. Groups apply to the list view.
- **Controls** — search on the left with page filters (`authorship`, `saved`, `type`), the view toggle on the right. Filters register with `static/js/collection-index.js` and apply in one pass, so search, type, and Saved combine; headings with no matching rows hide, and an empty state appears.
- **Grid** — always the shared masonry (`feed-masonry-script.njk`).

Size the controls to the collection. Search, year groups, and jump pills earn their place on long archives; a page that fits on one screen gets none of them. Pages whose items are not feed items (Projects) or whose layout is the content (Folio, Gallery, Vibes, shelves, ledgers) stay bespoke but still reuse the toggle, `collectionView()`, and masonry where they have views.

### Multiple views

Offer multiple views when the same collection supports genuinely different tasks, such as reading full notes versus scanning their titles. A toggle should not exist only as decoration.

- Use the collection engine, or the shared `viewToggle` macro and `collectionView()` helper on bespoke pages.
- Name modes by behavior: `stream`, `list`, and `grid`/`wall`.
- Pick a deliberate default that expresses the page: Projects opens as a wall; Notes opens as a stream.
- Persist the reader's choice in `localStorage` (`<collectionKey>-view`).
- Each view renders its own copy of the items, because a list row and a card are too different to share markup. Keep the copies cheap: summaries in rows and cards, full bodies only in the stream.
- Every view must work at mobile width and without relying on hover.
- The default view must read before JavaScript runs; non-default views carry `x-cloak`. Masonry is progressive enhancement over a plain CSS grid in source order.

### Post pages

Post pages should feel like a reading surface with margin structure.

- use mono for labels and navigation metadata
- use serif for support prose
- keep side panels flat and square
- avoid playful UI treatment around serious writing

#### Two columns (December 2026)

On screens from 1280px, posts and notes keep the text on the left and everything to look at on the right. `config/two-column.mjs` builds the rows; the source order never changes, so phones read one column.

Why: text that isn't interrupted is easier to read and less overwhelming, and a paragraph that only repeats its chart is easy to spot. The text column is close to the phone view, so writing on a desktop shows both.

Rules:

- **No exceptions by taste.** Every image, chart, table, gallery and code block goes right. Moving only some of them is jarring. Tables with more than five columns and `{% wide %}` span both columns. Changelogs are writing, so they stay left.
- **One graphic per piece of text.** `utils/verify-ui.mjs` fails a new post that stacks two. Older posts are listed there; take one off when it is trimmed.
- **A gap on the left is a signal.** It means too much to look at for the words beside it. Edit the post, don't fill the gap.
- **Visuals stay with their section.** Charts, tables and code follow the reader to the end of it. Pictures let go sooner. A bold line on its own counts as a section title.
- **Reorganise, don't reskin.** Moving an element doesn't change its type, colour or border.
- Posts with 12 or more headings keep the outline beside the text whenever no graphic is there (`static/js/post-outline.js`).
- Scribbles (`{% annotate %}`) sit in the right margin level with their phrase, or under the paragraph when something else is there. They are for asides in the author's voice, one or two per post.
- The notes stream follows the same split: text at reading width, one picture beside it.
- An update that opens a post folds to its headline. Corrections never fold.
- `theme: wrap` (year in review) keeps its own rows, the other way round: card left, text right.

What the change removed from posts:

- the outline that stayed on screen for the whole post (kept on long posts, beside the opening on the rest)
- the "Join the conversation" box in the right rail
- the divider under the header
- the editorial layout (`theme: editorial`), with its drop cap and `sidebar:` box, an earlier try at the same idea
- the "AI Assisted" and "AI Generated" badges, because the box above already says it
- the previous and next links under a series box, which repeated it and could be mislabelled
- the longer AI notice, including the line that credits are listed separately

Moved or resized: the header sketch is a thumbnail beside the title; tag links and breadcrumbs are at the end; Copy as Markdown is at the end except on guides.

## Components

### Panels

Panels should feel like framed paper sections, not app cards.

- thin border
- almost-square corners
- no soft shadows unless extremely subtle
- transparent or paper-adjacent backgrounds

### Badges

Badges are metadata, not decoration.

- keep them flat
- keep them small
- mono works best
- reduce badge spam

Every badge needs a job:
- type
- count
- status
- authorship

If it is only there to make the UI feel busy, remove it.

### Editorial Post Primitives

Article-only helpers should feel like flat paper marks, not app widgets.

- Use `{% callout %}` for authored notes, warnings, examples, todos, and asides.
- Use `{% update %}` for dated inline changes inside posts.
- Use `{% define %}` for short term explanations.
- Use `{% sidenote %}` for quiet factual side context.
- Use `{% annotate %}` only for handwritten commentary. Handwriting appears in one other place, links that stand alone (`.link-hand`).
- Use `{% wrap %}` for year-in-review cards only. They pair each card with its own text, separately from the two-column layout. Set `theme: wrap` on the post so the cards have the page to themselves.
- Keep blockquotes for quoted material, not generic callouts.

See `docs/BLOG_POST_FEATURES.md` for the current inventory and syntax.

### Sketches and diagrams in posts

Spatial structure in a post (tiers, pipelines, loops, comparisons) is drawn, not typed. ASCII box art is replaced by a hand-drawn whiteboard sketch made with the `sketches` skill (`.agents/skills/sketches/`, Part B). The sketch is ink on a truly transparent background, black plus the accent blue, placed with `{% image_cc %}`, with no rounded corners, border, or shadow. Text that must stay copyable (file trees, logs, terminal output) stays a fenced block, rows and columns stay a table, and numeric series use `{% chart %}`. Per-post thumbnails are a separate job with their own rules (Part A of the same skill).

Charts and structured figures render through the shared `.data-card` / `.chart-*` classes: flat, square, mono kicker, display title. Do not hand-write them in post markdown. Pages and posts share one renderer, `{% chart %}` (build-time SVG, no Chart.js). Its grammar is "ink and dots": grey context, one accent for the point, hairline axes, halftone dots for areas and heatmaps, and Fraunces italic notes on a hand-drawn leader. The title states the finding, and the footer gives source, n and range. `/lab/charts/` shows every type. The kicker is grey and the title is larger, so the finding is read first and the accent stays with the data.

Hand-drawn Excalidraw charts have their own look: handwritten font, arrow axes, plenty of white space, and friendly Excalidraw colours. Several colours are fine. This is a theme, not a rule set: use a legend, a grid, or a highlighter band when it helps the chart. Charts drawn by `{% chart %}` keep ink plus the accent.

#### Numbers are charts, ideas are sketches

One way to make a chart, so nobody has to choose:

- **Measured or counted numbers use `{% chart %}`.** Benchmarks, polls, time series, shares, all of it. Readers get selectable text, tooltips, the data table and a source line.
- **Ideas and structure use an Excalidraw sketch.** Architecture, decision trees, pipelines, and conceptual curves that have no data behind them.
- **A hand-drawn chart is for when the shape is the argument**: an opening overview or a map across a series, where the reader should remember the picture, not a value. At most one per post, and the exact numbers also appear as a table or `{% chart %}`. If someone would hover it for a value, use `{% chart %}`. `/now/` may use them freely.
- Keep visuals that sit side by side in one medium.

*Enforced* by `check:design` (rules and exceptions in `utils/chart-rules.mjs`):

- A post or note cannot use a drawing that has a `diagrams/*.spec.json` unless `HAND_DRAWN` lists it with a reason. Drawings without a spec are not detected, so judge those in review.
- Every chart in a post or note has a `title` and a `source`.
- No chart sets its own colour, and nothing loads a charting library. The `/cv/` skills radar is the one listed exception.

Each wide chart is drawn twice, and the card's width picks the drawing: under 500px, `steps` becomes one row per step and the others get fewer ticks and readable text. Nothing scrolls sideways.

### Lists

Lists are first-class.

- rows should have rhythm
- titles should be readable and typographically strong
- metadata should align cleanly without overpowering the entry
- avoid making lists look like stripped-down admin tables

### Quotes

Quotes should feel like pinned signals, not testimonial cards.

- strong text
- restrained framing
- clear source
- no quotation widget feel

## Color and Tone

**Revised** (Nous Research pivot - see `docs/DESIGN_EXPERIMENTATION_LOG.md`
for the full history). This section previously said "accent: selective, not
everywhere" and "do not use accent to compensate for weak layout." That was
right for the editorial/archival era of this site and wrong for the current
one - direct feedback was that a scattered, restrained accent read as
indecisive. The fix wasn't more restraint, it was full commitment to one
specific color used confidently and broadly.

- Background: warm paper (unchanged)
- Borders: quiet and visible (unchanged)
- Text: dark enough to read as print, not washed-out SaaS gray (unchanged)
- **Accent: one fixed saturated color, used broadly** - nav, links, borders,
  the avatar's duotone tint, badges. Not a user-selectable palette (there
  was one; it read as "the designer couldn't commit to a color" and was
  removed). Not confined to small restrained touches either - the accent
  should read as a real commitment, not a garnish.

### Halftone imagery

Real photos (the avatar) and the footer coast get a genuine halftone
dot-screen in the accent color - dot *radius* modulated by the source
photo's actual luminance, not a CSS filter approximation (a filter can fake
a flat duotone but not true halftone; see the experimentation log for why
that distinction mattered in practice). Built with a small Node script
(sample source luminance on a grid, draw one SVG circle per cell) rather
than any runtime CSS trick.

The site's own line-art sketch illustrations (post header stamps, feed
thumbnails) are the exception - they stay **plain grayscale, no accent
tint**. Different sketches have different natural ink density, so
recoloring them all to the identical accent made them look inconsistent
with each other ("messy" - direct feedback). Two different problems,
two different fixes: halftone treats real photographs, flat recolor
doesn't work reliably across a set of independently-drawn line art.

Do not stack multiple effects on one image (a mistake made and reverted
earlier this session: the avatar briefly had duotone + grain + pixelation
all at once). Pick the one effect that's right for that image's content -
halftone for photos, plain grayscale for sketches - and stop there.

### Social previews

On-site sketch sources stay transparent. Social previews use opaque artwork:
the shared layout composites transparent local images onto paper (`#f4f3ee`)
at 1200 × 630, with 48px padding and no cropping. Open Graph and Twitter share
the resulting image and its actual dimensions. CSS filters and theme classes
cannot fix a thumbnail inside another platform. An authored `ogImage` can
override the source; it must also render independently of the site's CSS.
See `docs/BLOG_SKETCH_IMAGES.md` for the build and verification convention.

### Dark mode: verify, don't assume

Two bugs this round, same root cause - a rule tuned by eye in one theme,
never actually checked in the other:

- **Contrast.** `--accent-color` (`#2323e6`) reads fine on warm paper but is
  genuinely hard to read as body text/links against the dark theme's
  near-black - confirmed with a side-by-side render and an `axe-core` audit,
  not assumed. `.dark` overrides `--accent-color` to a lighter-lightness
  version of the same hue (`#8080ff`, keeping >= 4.5:1 AA contrast even on
  tinted inline chips like `.device-link` and `.data-card-badge`), and sets
  `--accent-solid` (`#3333eb`) for solid white-text accent buttons and active
  pills. Any new saturated color needs its own dark-mode contrast check before
  shipping, not an assumption that one hex works everywhere.
- **Tonal inversion on halftone/duotone images.** These images' "empty"
  regions (no dots, low alpha) are the *source photo's light tones* -
  they need a **fixed backdrop that doesn't change with the site theme**,
  or the dark theme's near-black background shows through them and the
  photo's light areas become the darkest thing on screen (a literal
  negative). Pick a backdrop that fits the image's content - light paper
  for the avatar, dark "night" backdrop for the skyline band - but it
  must be the same color in both themes, not "transparent, whatever's
  behind it."
- Pre-baked/rasterized color (the halftone PNGs) can't read CSS custom
  properties, so it won't follow the `.dark` accent override above. A
  known, accepted minor mismatch for now - not worth a second rendered
  asset per theme yet.

### Pixel-accent typography

Press Start 2P (a literal pixel/arcade font) is reserved for the homepage
signature ("Hi, I'm Kartikey." and the typed rotating topic line) and small
post eyebrow stamps - never body prose or long headings. When adjacent
spans share Press Start 2P, keep their `font-size` identical and sit them
on the same `baseline` (drop old optical offsets like `vertical-align: -0.05em`
once a serif/pixel split converges to one font). Because Press Start 2P
lacks Unicode block glyphs like `▌` (`U+258C`), never render a typing cursor
as a text character that falls back to a system font; draw the cursor as a
CSS block sized to the font's 7/8-em cap grid (`height: 0.875em; vertical-align: baseline`)
in an unlayered rule so it beats TypeIt's injected `width: 0`.

### Alignment, Rhythm, and Visual Polish

Lessons distilled from homepage and site-wide visual audits - treat these
as standing layout craft across every page:

- **Break up consecutive boxed bands.** Do not stack three consecutive
  hairline-bordered `.surface` grids (e.g. a 6-card tool strip directly above
  a 3-card shelf directly above a 3-column boxed feed). Alternate boxed grids
  with open hairline-divided shelves (`.home-start-shelf`) or flat lists so
  curated entry points separate visually from chronological feeds.
- **Fine-grained masonry gutters.** Every `[data-feed-masonry]` wall uses
  `2px` auto-rows with `row-gap: 0` and `align-items: start` in `@layer utilities`
  (so `row-gap: 0` beats Tailwind `.gap-*` utilities), reserving `column-gap`
  inside each card's span and re-laying out synchronously on `document.fonts.ready`.
  Do not add inline `style="--feed-row-height: 16px"` overrides - coarse row
  quanta create uneven vertical gaps across columns.
- **Whole-image previews and flush-left streams.** Never crop screenshots or
  charts mid-subject with a fixed small `height` (like `height: 7rem`); cap
  previews with `max-height` and `height: auto`. Inside left-aligned timeline
  streams (`.feed-card-stream`), keep `figure` and `picture` flush-left
  (`margin-inline: 0; text-align: left`) instead of inheriting centered
  article figure margins.
- **Uniform sibling metadata and level multi-column headers.** Sibling cards
  in a strip must share label casing and typography (for example, uppercase
  mono on every `Now shipping` card, including non-linked `Self-hosted`
  entries). In narrow multi-column cards (like the 5-column `/uses/` homelab
  grid), keep the title on its own non-wrapping line and move secondary
  location/station labels onto the `.meta-line` row below so headers stay
  aligned across the row.
- **Boxes are for things you compare or click.** Cards in a wall, a tile that
  links out, a data card. Everything else is open: `.open-list` (hairline-divided
  rows), `.open-panel` (a block between two hairlines) or `.open-cell` (a grid
  cell under one hairline).
- **Page section headings use `.section-title`** (Fraunces, 1.4rem). Row and card
  titles use `.editorial-title*`, which is Fraunces inside a feed card or project
  tile and Iosevka Aile in rows; `.editorial-kicker` is a small label, not a
  section heading, on the pages converted so far.
- **Links that stand alone are handwritten.** "All projects", "Past updates", "How
  they compare": `.link-hand`, plus `.link-hand-out` when it leaves the site. The
  arrow is drawn in CSS, so leave `→` and `↗` out of the label (`pageActions`
  labels are stripped for you). Links in sentences, lists and tables stay plain.
- **One solid blue panel per section, on `/data/` only.** `wrapped_card` draws the
  headline figure white on `--accent-solid` (`.figure-panel-solid`); its smaller
  siblings stay on paper. Don't use it for calls to action.
- **The accent is for links and the point of a chart.** Project status is a
  neutral badge, project authorship is plain text (`.authorship-note`), and tags
  are plain mono text.
- **One frame per table.** A table directly inside `.surface` (or its
  `.overflow-x-auto` child) drops its own margin and border; the surface is the
  frame. Record tables with a prose column use `.ledger-table`, with
  `.ledger-prose` on that column, instead of per-cell utility stacks.

## Anti-Patterns

Do not introduce:
- "cleanups" that remove an element listed under Protected Personality
- rounded dashboard cards
- glossy gradients
- giant marketing copy blocks
- oversized pill badges
- center-aligned landing page composition
- excessive whitespace as default style
- random sans body copy on otherwise editorial pages
- utility-only text stacks for content areas

## Implementation Rules

When building or redesigning a page:

1. Start from structure, not decoration.
2. Assign each text element a font role: display, serif, mono, or rare sans UI.
3. Prefer shared semantic classes in `src/static/css/tailwind.css`.
4. If a new repeated pattern appears twice, give it a named class.
5. Do not solve typography with raw utility chains unless the element is truly one-off and non-editorial.
6. Start collection pages from one of the four documented archetypes: index, wall, shelf, or ledger.
7. Reuse `components/page-header.njk`, `components/collection-index.njk`, `components/view-toggle.njk`, `.surface`, and the editorial type primitives before adding page-local equivalents. Register the page in `src/_data/collectionViews.yaml`.
8. Record intentional exceptions in the template or this document. A visually different folio is character; an unexplained one-off control is drift.

## Shared Primitives

These are the current shared typography primitives for sweeping passes:

- `.editorial-kicker`
  - mono uppercase section labels, year markers, mini headings
- `.section-title`
  - page section headings (h2)
- `.editorial-title` / `.editorial-title-link`
  - primary row/item titles
- `.editorial-title-compact` / `.editorial-title-link-compact`
  - tighter card/grid/item titles
- `.editorial-support`
  - normal supporting copy
- `.editorial-support-compact`
  - tighter descriptions/excerpts
- `.editorial-meta-link`
  - small mono links in metadata, such as “Permalink” and “View code”
- `.link-hand`
  - stand-alone links such as “All projects” and “Full reading shelf”
- `.footer-nav-heading`
  - footer column labels
- `.footer-nav-link`
  - footer navigation links
- `.footer-smallprint`
  - footer smallprint / maker note
- `.now-log`
  - serif prose lists on `/now/`

When you find a fallback `text-sm text-gray-500 font-semibold` stack in core content, replace it with one of these first before inventing another page-local class.

## Migration Checklist

Use this when reviewing a page after changes:

- Are titles using the display face where they should?
- Is support copy using serif instead of default sans?
- Are labels/dates/counts mono and uppercase where appropriate?
- Do rows and indexes feel intentional, not leftover?
- Are surfaces square and flat enough?
- Is there any rounded-card or startup UI drift?
- Did any `text-sm text-gray-500` style utility stack sneak back into core content?
- Does the page clearly belong to an index, wall, shelf, or ledger archetype?
- If it offers multiple views, do they serve distinct reading tasks and use the shared controls?
- Do adjacent type spans and pixel cursors share a clean baseline without fallback-font drift?
- Are masonry gutters uniform, stream figures flush-left, preview images uncropped, and sibling card labels consistent in casing and header height?

## Enforcement

The Migration Checklist above is automated where it can be. `npm run check:design` (`utils/check-design.mjs`) is a ratchet: it counts soft radii, pills, soft shadows, gradients, off-palette colours, utility text stacks, inline styles, and raw HTML in posts, compares them with `utils/design-baseline.json`, and fails on anything new. It also validates `authored_by`, changelog order and `updated` date, and the tag registry. It runs in the git pre-commit hook (`.githooks/`, enabled by `npm install`) and in `npm run build`, so a regression cannot reach a deploy. Paying down debt lowers the baseline; it never goes up without `--force` and a reason.

**Rules vs guidelines.** A rule is something a check can decide yes or no; if it has no check, it is a guideline. Each line in [Basics](#basics) says which it is. To promote a guideline to a rule, add the check first (for example, a scan for template `<img>` tags without dimensions), then change its kind. Don't turn taste calls (density, motion, when to use a dialog) into checks: a checker becomes the target, and the site ends up looking like the declutter branch.

## One-Line Prompt Version

If you need a compact instruction for later passes, use this:

> Make this page feel like carteakey.dev: dense editorial/archive design, textured paper background, squarish flat surfaces, display font for titles, serif for support copy, mono for metadata, minimal badge clutter, and structure that reads like an index of a mind rather than a startup UI.

For cleanup work, keep the same principle: converge older pages onto the shared primitives before adding page-local styling.

## Footer scene and ASCII ornaments

Use `.footer-scene` for the shared footer landscape and `.dot-divider` (a halftone dot rule swelling toward a mono label) for a small section break. Keep illustrations decorative and hidden from assistive technology; navigation and content remain ordinary HTML. The footer coast uses the hero portrait's halftone screen: orthogonal accent dots, radius `0.6 × pitch × √coverage`, on a 6% accent tint, sampled once per displayed dot (never resampled or stretched). Day is ink on paper, night is light on a dark ground, and the same coast appears in both. It animates only while visible when reduced motion is not requested, and a build-time SVG is the no-JS fallback. The same screen is used for a few small scenes with a reason to be there (bonfire on the guestbook, coffee on support, a record on listening, the searching lighthouse on 404), placed with `components/halftone.njk`, one per page region. Halftone stays one ink: the accent. Never add a second color to a scene. Avoid introducing extra palettes, remote runtime scripts, or animated decoration to every section.

See [Halftone scenes](HALFTONE_SCENES.md) for sampling, tone, player, and validation rules.
