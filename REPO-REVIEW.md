# carteakey.dev repository review

14 December 2026 · Reviewed `main` at `9e0d49e` plus local backlog edits · Site version 2.26.8

**Fix Atom before the next digest.** The production build passed 317 smoke checks and still left eight months of new posts out of the feed the newsletter reads. I would spend the next release on publishing correctness, then remove some unused work. I'd keep Eleventy, the current design and the size of the archive.

I started by asking how many places a writer has to understand to publish one post. The strongest modules let the writer make one decision. A sketch in front matter gets responsive derivatives, a paper-backed social preview and checks against the actual file. The weakest part is deciding where a post belongs. That decision is spread across collections, templates, a plugin default and the digest.

## 1. Get the right posts to subscribers

The two feeds tell different stories in the same clean production build.

| Output | First entry | Newest entry | Entries |
| --- | --- | --- | --- |
| `/feed.xml` | 2021-09-11 | 2026-04-03 | 30 |
| `/feed.json` | 2026-12-14 | 2026-12-14 | 30 |

Only 18 URLs overlap. The Atom feed's own `updated` says December 14, so checking that field alone would pass. Running the real [digest selector](utils/newsletter-digest.mjs#L77) over the built Atom entries with its default eight-day window on December 14 selected **zero posts**. I did not check live subscriber history.

[sortPosts](config/collections.mjs#L25) orders pinned posts first, then newest first. The [Atom registration](eleventy.config.mjs#L103) leaves sorting on the installed plugin's default, which reverses the collection before taking 30. [JSON Feed](src/feed.json.njk#L20) sorts by publication date and skips drafts. Sorting the remaining Atom entries inside the newsletter is too late.

**What I tested in a disposable copy**

- Setting `collection.sort` to `"descending"` restored the SSD wear post to the digest. Atom still had 12 URLs absent from JSON Feed, including public drafts.
- Giving Atom a collection of due, non-hidden, non-draft posts and sorting descending produced the same 30 URLs as JSON Feed. The digest selected the December 14 post.

I'd make that second experiment the permanent design. Give both formats one `syndicatedPosts` collection and one limit. Keep public drafts on the writing index as documented. Excluding them from email is my recommendation based on the JSON feed's existing policy. Test the emitted entries against the newest eligible URLs, including a pinned old post, a draft and more than 30 candidates. Compare the two feeds to each other too.

**Settle what happens to a sixth post.** With six dated inputs I got five on the first run and zero on the second. The selector takes the newest five, then the [scheduled function](netlify/functions/newsletter-digest.mjs#L85) saves the newest timestamp. The sixth is skipped permanently. Before resuming after a gap, preview the selected URLs against the actual last-send date. If five is an editorial cap, say so and link to the remaining posts. If every post should go out, process oldest first and track a stable ID alongside the timestamp for ties.

## 2. Make the production build the publishing test

A plain `npm run build` wrote **452 files** and included the internal template in Atom. With `ELEVENTY_ENV=production` it wrote **370** and omitted the template. [Environment detection](config/env.mjs#L5) explains the difference. The [CI build step](.github/workflows/build.yml#L60) sets no production flag. [Frontmatter documentation](docs/POST_FRONTMATTER.md#L5) also says hidden posts remain reachable by URL, but the [permalink rule](eleventy.config.mjs#L69) suppresses them in production.

**A date alone cannot schedule a post safely.** I changed only the SSD post's frontmatter date to 2099-01-02 in a temporary copy. The production build and all 317 smoke checks passed. The post left the writing index and post sitemap. Its HTML, `raw.txt` and entry in the main sitemap still shipped.

The same split exists today. [robots.txt](src/robots.txt.njk) advertises two sitemap inventories. The single file had 207 distinct URLs and the three child maps together had 204. Three benchmark demos account for the difference. Another 15 shared URLs disagree on `lastmod` because the [single map](src/sitemap.xml.njk#L16) uses the original date and the [post map](src/sitemap-posts.xml.njk#L11) honors updates.

I'd deepen the existing visibility module with one decision per item and build time. Let callers ask whether to render a page, list it, or syndicate it. A public draft can be rendered and listed while staying out of email. A hidden or future post should produce neither HTML nor raw text in production. Keep local preview explicit. Generate one sitemap inventory with one modification-date rule and preserve existing URLs for clients.

### Seven unresolved internal destinations

I scanned 232 production HTML files, resolved local and same-origin URLs, and checked missing targets against redirect rules. These are distinct destinations, so a link repeated on the homepage and in the feed counts once.

| Source | Finding and fix |
| --- | --- |
| [October note](src/notes/2026-10-18-gemini-4-argon-and-the-great-prose-de-stuffing.md#L34) and [November note](src/notes/2026-11-09-prose-de-stuffing-round-two.md#L13) | Both links use dated filenames. The built slugs are `/notes/prose-de-stuffing-round-two/` and `/notes/gemini-4-argon-and-the-great-prose-de-stuffing/`. |
| November note, [Alvidaa](src/posts/alvidaa/2026-10-29-alvidaa.md#L181) and [backlog skill](src/skill-library/backlog-trio.md) | Three links target hidden posts. Leave the prose unlinked until publication. The backlog link was a local edit at review time. |
| [WSL article](src/posts/2023-06-04-remoting-into-wsl2-externally-the-easy-way.md#L28) | Nested Markdown turned an external reference into a relative path. Keep one ordinary Markdown link. |
| [GPT-OSS comparison](src/posts/llm-benchmarks/2025-10-04-gpt-oss-vs-gpt-5-benchmarks.md#L22) | The old root URL misses the redirect under `/blog/`. Use `/blog/local-inference/optimizing-gpt-oss-120b-local-inference/`. |

**Build next** — Extend [verify-ui](utils/verify-ui.mjs#L197) beyond same-page anchors. Check local links against production output and redirects, report the referring page and missing URL, and run the feed assertions above. Run `check:collections` in CI too. Neither the [hook](.githooks/pre-commit) nor `prebuild` runs it today. Keep the network-dependent upstream check separate. This is the highest-leverage addition I see.

## 3. Simplify the implementation

| Priority | Change | Evidence and acceptance test |
| --- | --- | --- |
| High | Use ESM exports for [upvote](netlify/functions/upvote.js#L112) and [reactions](netlify/functions/reactions.js#L32). | Both direct Node imports failed with `exports is not defined in ES module scope`. Four other handlers imported. Switching just the two exports in a copy let both return 400 for missing slugs. Add that test and a successful response test with a fake Redis adapter. Netlify bundling was outside this test. |
| High | Remove [popularPosts](config/feed-collection.mjs#L429) and its import. | Repository search found only the registration. Removing it in a copy reduced the upvote fallback calls from two to one. The build and 317 checks passed, with unchanged blog and feed files. The [data loader](src/_data/upvotes.js#L76) reads all matching keys and fetches each count when credentials exist. |
| Medium | Share slug handling. | The [build](src/_data/upvotes.js#L4) and [function](netlify/functions/upvote.js#L9) duplicate six alias mappings and namespace handling. Give both one pure module for canonical slugs and legacy keys. Test old names with and without a namespace. Keep Redis writes out of that module. |
| Medium | Retire the inactive offline feature unless offline reading is a priority. | Chromium registered [the worker](src/static/js/site.js#L74) under `/static/js/`. It populated a cache but never controlled the homepage or About. Offline reload failed. If retiring it, unregister that worker and clean its own caches. If keeping it, serve it at the root and prove a previously read post reloads offline before expanding the cache scope. |

**Keep the [collection registry](src/_data/collectionViews.yaml).** Its four shared indexes and 28 custom layouts have written reasons. Forcing them all into one renderer would widen the interface. The real duplication is between [the first 45 items](src/_includes/components/collection-index.njk#L127) and [the archive](src/feed-archive.json.njk#L15), which both assemble attributes and options for three views. Give that job to one Nunjucks macro taking an item, view and registry entry. Test the same item on either side of the cutoff.

In Chromium, selecting Posts expanded 135 rendered rows to 417 for 139 items across three views. The archive was 709,838 bytes but only 48,851 bytes gzipped locally. Keep the static first view. Measure filtering on a slower device before introducing client-side rendering or a search library.

## 4. Small reader-facing wins

- **Use the thumbnail already built.** [The latest post on Now](src/now.njk#L44) requests a 387,789-byte PNG for a 104 px slot. [post_thumbnail](config/images.mjs#L145) already made 128 px and 256 px AVIF files of 3,485 and 8,755 bytes. Preserve the sketch, tint and decorative alt. Check the browser's chosen source at both pixel densities.
- **Restore contrast on feed counts.** Axe reported four light desktop counts at 3.97:1. Setting [the count opacity](src/static/css/partials/collections.css#L356) to 1 in a copy cleared all four. Recheck mobile with the drawer open.
- **Give archived Now entries a title.** All eight snapshots lacked an H1. Chromium confirmed this on November 9. Use the [shared header](src/_includes/components/page-header.njk) in an archive layout, leaving historical prose alone.
- **Enforce the thumbnail promise.** [Content checks](utils/check-content.mjs#L109) verify presence and local existence. Four pairs among 85 non-template posts share image paths, including two pairs of public drafts. Report both filenames on duplicate paths and fix the public pairs first.

## Verification record

Reviewed locally on Node 24.19.0 with project pnpm 11.5.0. The working tree included in-progress backlog edits. Experiments were isolated from the checkout. Results describe generated files and local browser behavior. No deployment, email or live Redis operation was used to validate them.

| Check | Result |
| --- | --- |
| `pnpm test`, `pnpm run lint`, `pnpm audit --prod --audit-level=high` | 27 tests passed, formatting clean, audit reported no known vulnerabilities. |
| `npm run build` then `npm run check` | Passed, 482 smoke checks, 32 collection entries, four upstreams current. Design guard retained 468 baseline violations. |
| `ELEVENTY_ENV=production npm run build` then `npm run verify` | Passed, 317 smoke checks. Three Goodreads shelves returned 404 and triggered fallback attempts. Credentialed integrations used fallbacks. |
| `node utils/check-a11y.mjs --all` on production output | Primary checks clean. Secondary scan reported 28 errors and 64 warnings. These need triage, particularly decorative images and embedded demos. |
| `node utils/check-contrast.mjs` with nine public routes | Four failures on Feed across 36 route, theme and viewport combinations. |
| Chromium at 390 and 1280 px | Home, Posts redirect to Blog, Now, an archive, a post and Feed fit both widths. Filtering, zero-result reset, saved view and mobile Escape focus return worked. Static hosting returned expected 404s for the post's two Netlify functions. |
| [Lighthouse CI config](lighthouserc.ci.cjs), one local run per route | No assertion warnings. Performance scores were 76 home, 88 blog, 72 Now and 73 GPT-OSS. Largest paint was text in all four. Treat these as lab samples. |
| `npm run images:check` | 55 PNGs could save 2,047,565 bytes together, 1.5% of scanned bytes. I'd fix the Now request first. |

### Reproduce the digest result without sending mail

The parser sorts entries newest first. This checks the newest available date independently of the order in the XML file.

```sh
ELEVENTY_ENV=production npm run build
node --input-type=module <<'JS'
import { readFileSync } from "node:fs"
import { parseAtom, selectDigestPosts } from "./utils/newsletter-digest.mjs"
const atom = parseAtom(readFileSync("_site/feed.xml", "utf8"))
const json = JSON.parse(readFileSync("_site/feed.json", "utf8")).items
const shared = atom.filter(p => json.some(j => j.url === p.url))
const now = new Date("2026-12-14T22:00:00Z")
console.log(atom[0].publishedAt, json[0].date_published, shared.length)
console.log(selectDigestPosts(atom, { now }).map(p => p.url))
JS
```

I'd call the next release ready when the production link scan is clean, both feeds include the latest eligible post and the local digest preview contains the expected URLs.
