# Blog Post Images

Every post must have a thumbnail, and it must be unique to that post (enforced by `npm run check:content`). Shared category art was useful for exploration, but it reads repetitive in the archive and feed.

For repeated work, use the local skill at `.agents/skills/sketches/` (Part A: thumbnails).

Use `image` front matter for post thumbnails, structured data, and the lead image on the post page:

```yaml
image: /img/blog-sketches/unique/in-search-of-the-agent-ide-stamp-trim.png
imageAlt: Binoculars rest on a map marked with a bar chart and a dotted trail.
```

## Local A/B review

For every new post, including a hidden draft, follow [Sketches, Part A](../.agents/skills/sketches/SKILL.md#part-a-thumbnails) to make two distinct illustrations. Use transparent PNGs, remove any chroma key locally and write alt text from the finished drawings. In batches, match output paths to slugs as they return.

Run from the repo root with the post path and both candidates. The command prepares two stamps and prints a private file link. It never edits a post or the live artwork.

```sh
npm run review:thumbnail -- "$post" "$a" "$alt_a" "$b" "$alt_b"
```

When replacing an existing sketch, supply just B to compare it with the original A. A missing or blank original needs two fresh candidates. Routine prose edits keep the existing choice. Short notes and inline images are separate.

```sh
npm run review:thumbnail -- "$post" "$b" "$alt_b"
```

1. Send the owner the link. Compare the list (44px), card (64px) and larger view on light and dark backgrounds. Click a picture or press A, B or X (Neither). Repeat to clear. Each pair has its own browser-local choice.
2. Take the owner's reply or exported JSON as the decision. Match the slug and pair ID to `~/Downloads/carteakey-proofs/<slug>/<id>/`. The browser does not send picks back. With no pick, leave the post pending. With Neither, draw two different ideas and send a fresh proof. Keep prior proofs until the review is finished.
3. If the original wins, leave it alone. Otherwise copy only the chosen `A.png` or `B.png` into `src/static/img/blog-sketches/unique/<slug>-stamp-trim.png` and set `image` and the matching `imageAlt`. Check for other posts using that path before replacing a file. Keep the other post's art intact.
4. Before committing or publishing, run the content checks and preview `/blog/`, `/feed/`, the post and social card. Only then mark Stamp complete. No new front matter or public review page is needed.

## Social preview convention

Keep `image` transparent for the site. Open Graph and Twitter must use an
opaque image, since social crawlers cannot apply the site's dark-mode CSS.
The shared `social_image_meta` shortcode automatically makes an uncropped
1200 × 630 PNG on paper (`#f4f3ee`) from any transparent local image. It leaves
48px of padding and emits the same URL and alt text for both platforms.

Generated previews live in `_site/img/og/`; do not commit or hand-edit them.
Their URLs include a hash of the source and rendering settings, so changing
the art produces a new URL. No extra front matter or manual generation is
needed for a new sketch. `ogImage` can select an authored card; transparent
local images still get an opaque derivative. Opaque local images keep their
original URL, and metadata reports their actual dimensions. Remote images
keep their URL and omit dimensions that the build cannot verify.

Run `npm run build` and `npm run verify`, then view the generated social image
itself as well as the post in light and dark mode. Never point social metadata
directly at a transparent sketch.

Use the project image shortcode only when you want to place a sketch manually inside post content:

```njk
{% image "./src/static/img/blog-sketches/unique/in-search-of-the-agent-ide-stamp-trim.png", "Binoculars rest on a map marked with a bar chart and a dotted trail.", "" %}
```
