# Post Frontmatter Modes

Flags that control visibility, display, and listing behaviour for content in `src/posts/`.

## `hidden: true`

- **Production builds emit nothing**: no HTML page, no `raw.txt`, and no entry in collections, feeds, tags, sitemaps, or `featuredPost`. The URL 404s in production.
- Local/dev builds still render the page (preview by URL only, unlisted) so the draft can be checked before publishing.
- Shows the hidden-preview banner at the top of the post in dev.
- Use for: fully private drafts you don't want indexed, listed, or shipped.
- Works the same on notes (`src/notes/`). To take a published note down, set it and add a 302 to `/notes/` in `src/_redirects`. The file stays readable in the public repo.

## Future-dated posts (`date` after the build time)

- **Production builds emit nothing**, exactly like `hidden: true`: no HTML, no `raw.txt`, no sitemap or listing entry, no feed entry. The post appears automatically once its date passes.
- Local/dev builds render the page for preview by URL, but it stays out of listings and feeds.

## `draft: true` (public drafts)

- **Included** in the posts collection and writing index - publicly visible, rendered, and listed, with a `raw.txt` companion like any rendered post.
- **Excluded** from syndication (Atom/JSON feeds, newsletter digest) and from all sitemaps.
- **Excluded** from `featuredPost` - won't appear in the homepage featured slot.
- Shows **"Note: I publish drafts even when not complete"** banner at the top of the post.
- Counted separately in `stats.drafts`.
- Use for: works-in-progress you're okay sharing but want to flag as incomplete.

## `featured: true`

- Appears in the **★ Featured** slot on the homepage.
- When multiple posts have `featured: true`, the newest one wins (by `updated` or `date`).
- To control priority explicitly: `featured: { weight: 1 }` - lower weight wins.
- Draft posts (`draft: true`) are excluded from the featured slot even if `featured: true` is also set.

## `pinned: true`

- Floats the post to the **top of the posts listing** (above date-sorted posts).
- Shows a **★** prefix in the feed list and card views.

## `updated: YYYY-MM-DD`

- Sets a "last updated" date shown alongside the post date.
- Used for sorting in the `featuredPost` collection (newer `updated` wins over `date`).
- Is the sitemap `lastmod` in `/sitemap.xml` and every child sitemap (`updated || date`, one rule everywhere).

## Other Useful Fields

| Field                       | Effect                                                                                                                                   |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `description`               | Subtitle shown below title; used as feed summary. **Max 120 characters**, one sentence or two short ones. Enforced by `check:content`.     |
| `excerpt`                   | Alternative summary fallback for feed cards                                                                                               |
| `tags`                      | Array of tags (1–2 max); filtered through `filterTagList` to strip internal tags                                                          |
| `author`, `source`          | Minimal attribution data used for Quotations, Lexicon, and feed cards. Replaces hardcoded HTML callouts.                                  |
| `authored_by`               | Authorship badge: `human`, `ai-assisted`, `ai-generated`. Omit = shows **Unclassified** badge.                                            |
| `image`                     | **Required.** Transparent thumbnail path under `/img/blog-sketches/unique/`; unique per post. Social previews are generated as opaque derivatives. Enforced by `check:content`. |
| `imageAlt`                  | **Required** with `image`. Describes the sketch's content.                                                                               |
| `ogImage`                   | Optional authored social-card source. Overrides `image` for Open Graph and Twitter; transparent local sources get an opaque derivative. See `docs/BLOG_SKETCH_IMAGES.md`. |
| `collectionArchetype`       | Declares the collection page's layout archetype: `index`, `wall`, `shelf`, or `ledger`. See `docs/DESIGN_LANGUAGE.md`.                   |
| `fullWidth: true`           | Lets a page fill the window (gallery, quotes, vibes, walls). Not for posts |
| `theme: wrap`               | Year-in-review posts only. No sidebar, top sketch, outline or copy button; the text column is wider and the AI notice moves to the end (the badge stays on top) |
| `conversationPlacement`     | Where to show comments - `sidebar` (default) or `bottom`                                                                                  |
| `featuredAt` / `pinnedAt`   | Override the date used for featured sort order                                                                                            |
| `rating` / `verdict`        | Optional review score (`0`–`10`, supports `.5`) and one-line verdict; renders the shared `.review-scorecard` header block in `post.njk` and the score badge on feed cards. |

## Key Files

- `config/env.mjs` - visibility predicates: render (production hidden/future suppression), list (`isVisibleContent`), syndicate (`isSyndicatableContent`), and the sitemap `lastmod` rule
- `config/collections.mjs` - collections built on those predicates, including the shared sitemap inventory and `raw.txt` selection
- `eleventy.config.mjs` - collections, filters, plugins
- `src/_includes/layouts/post.njk` - post layout, draft/hidden banner logic
- `src/_data/featured.js` - featured post resolution helper
- `src/_data/stats.js` - site-wide stats (published/draft counts)
- `src/_includes/components/feed-card.njk` - feed list & grid card
- `src/index.njk` - homepage (featured post + recent feed)
- `src/feed.njk` - /feed/ page

## Eleventy Development Tips

- **Tag Visibility**: Internal routing tags (like `lexicon`, `til`, `now`) must be excluded from UI display by adding them to `filterTagList` in `eleventy.config.mjs`.
- **Feed Data Cascade**: When exposing Eleventy items to a feed collection that needs raw body HTML, pass the raw item (`original: entry`) rather than mapping a detached getter for `templateContent`. Detached getters break Nunjucks's ability to render the body for feed views.

## Devices (`src/devices/<slug>.md`)

Each machine or piece of gear is an entity with its own page at `/devices/<slug>/`, listed on `/devices/`.
Link to one from any post or note with `{% device "slug" %}` (renders a small chip with the device's emoji;
`{% device "slug", "label" %}` overrides the text). An unknown slug fails the build. The device page
lists every post/note that uses the shortcode under "Mentioned in".

| Field | Effect |
|---|---|
| `title` | Page title and chip text (e.g. `Yeti`) |
| `emoji` | Icon shown in the chip, page header, and index |
| `aka` | Friendly name shown under the title |
| `kind` | `machine` or `gear` |
| `state` | `active`, `retired`, `sold`, ... shown as a badge. **Not `status`**: `src/_data/status.js` is global data and shadows it, rendering `[object Object]` |
| `role` | One-line role, used as the spec sheet heading and on the index |
| `description` | Intro paragraph |
| `station` | Optional desk/location, shown in the eyebrow |
| `specs` | List of `{ label, value }` rows for the spec sheet |
| `parts` | Optional list of `{ name, note }` shown under the spec sheet |
| `log` | Timeline of `{ date, text }`. **Quote the dates** (`"2026-09-30"`); unquoted YAML dates become JS `Date` objects and print as full timestamps |

The Markdown body is free-form notes (reviews, quirks, history). The `/uses/` host card for a machine links
to its device page via `device: <slug>` in `src/_data/uses.yaml`.

## Attribution and sources

`attribution` displays prominent adaptation credit before the post body; `sources` displays a contribution-specific list afterwards. See [Blog Post Editorial Features](BLOG_POST_FEATURES.md#sources-and-acknowledgements) for the schema. Related Posts is tag-based discovery and does not provide attribution.
