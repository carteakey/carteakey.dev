---
name: vibe-check
description: Visually audit /vibes/ images using a Gemini 4 Hydrogen worker, disable low-vibe or duplicate entries in src/_data/vibes-manual.yaml (enabled: false), and migrate text-only quote screenshots to /quotes/. Use when asked to vibe-check, rate, curate, or prune /vibes/.
---

# Vibe Check

Audit images in `src/static/img/vibes/` with a read-only **Gemini 4 Hydrogen** worker (`agy --model gemini-4-hydrogen-high`), then hide approved cuts non-destructively via `enabled: false` in `src/_data/vibes-manual.yaml`.

## Steps

1. **Inventory candidate images.** List `src/static/img/vibes/` and read `src/_data/vibes-manual.yaml`. By default audit every currently enabled image; if the user asks for a full re-audit, include disabled entries too.
2. **Dispatch a Hydrogen worker to inspect every image visually.** Write a prompt to `<scratch>/vibes-prompt.txt` listing the exact absolute paths of all candidate images, and run:
   ```sh
   PROMPT="$(cat <scratch>/vibes-prompt.txt)"
   agy --model gemini-4-hydrogen-high --disable-slash-commands -p="$PROMPT" > <scratch>/vibes-report.md
   ```
   The prompt must require the worker to:
   - Read every listed image in parallel batches of 8–10 via its file-reading tool (no guessing from filenames) and edit zero files.
   - Rate each image `YES` (evocative mood/art, iconic internet energy, memorable weird/funny visual find) or `NO` (stale/generic corporate meme, dry text/Twitter screenshot, blurry reaction crop, near-duplicate) with a 1–5 score, type, and 1-sentence visual description + rationale.
   - Flag near-duplicates and text-only quote walls that belong on `/quotes/` instead of `/vibes/`.
   Done when every listed image has a row in `<scratch>/vibes-report.md`.
3. **Present the full table and wait for approval.** Show the summary count, full rating table with clickable `file://` links, strongest vibes, cut candidates, and quote-migration candidates. Wait for the author to confirm before editing anything.
4. **Apply non-destructive curation:**
   - **Disable cuts:** Add `{ file, enabled: false, reason }` entries to `src/_data/vibes-manual.yaml` (keep files on disk in `src/static/img/vibes/`; `src/_data/vibes.js` omits disabled entries from `/vibes/` and `/feed/`).
   - **Migrate text-only quotes:** Read the screenshot directly to transcribe the exact verbatim text, append `{ quote, author }` to `src/_data/quotes.js` (or add a dated entry in `src/quotations/` for multi-paragraph passages), and mark the image `enabled: false` in `src/_data/vibes-manual.yaml` with `reason: Moved to /quotes/ as text.`
5. **Verify.** Run `npm run lint && npm run build && npm run verify`, confirm the active image count in `_site/vibes/index.html` matches the expected `YES` count, and follow the normal changelog/version workflow before committing.
