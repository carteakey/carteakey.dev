---
name: publish-note
description: Preflight and publish a carteakey.dev note end to end - frontmatter and voice checks, content/design checks, version bump plus changelog, commit, push decision, X syndication with automatic tweet_url backlink, and post-publish verification. Use when a note in src/notes/ is ready to ship.
---

# Publish a Note (carteakey.dev)

Notes (`src/notes/`) are git-direct: they skip the Notion publishing pipeline.
This skill is their equivalent of `publish-post` - one chain from "ready" to
"live on the site and on X".

## The chain

### 1. Preflight the note
- Frontmatter: explicit `date`, `title`, `description` (120 chars max),
  `authored_by`, 1-2 Title Case tags from the registered list, `permalink`.
- Every image referenced by `{% image %}`/`{% image_cc %}` exists on disk
  (`npm run check:content` fails on missing post images; verify note images by
  eye - they live in `src/static/img/notes/`).
- Voice pass per `human-writer`: the author owns openings, endings and jokes.
  Flag model-sounding lines and hand them back; do not rewrite story prose
  yourself. Zero em dashes (spaced hyphen ` - ` is the house dash).

### 2. Run the checks
```bash
npm run check:content
npm run check:design
```

### 3. Version bump + changelog
```bash
node utils/bump-version.mjs patch --entry "Added the <title> note with <what it contains>."
```
This updates `package.json` + `versions.json` together (check:version fails on
drift) and inserts the `## [x.y.z] - <date>` heading with your bullet at the top
of `docs/CHANGELOG.md`. Without `--entry` it prints the heading to paste.
If the month's direction changed, also update `src/_data/changelogSummaries.yaml`.

### 4. Commit
```bash
git add src/notes/<file>.md src/static/img/notes/<images> docs/CHANGELOG.md package.json versions.json
git commit -m "content(notes): <short description>"
```
The pre-commit hook runs the full check suite and build. Never `--no-verify`.
Stage only your own files - other sessions share this working tree.

### 5. Push decision
Repo rule: batch 5-10 commits before pushing to conserve Netlify minutes.
**Exception: push now when a tweet will link to the note** - the canonical URL
only resolves after deploy, and a tweet pointing at a 404 is worse than an
extra build. If you push, say what else rode along (local HEAD may contain
earlier unpushed commits).

### 6. Syndicate to X
See `notes-twitter-sync`. With no API keys in `.env`, use the browse transport:
```bash
# Validate first: fills the composer, attaches images, posts nothing
npm run syndicate:note src/notes/<file>.md -- --via-browse --dry-run --text "<copy>"

# Post for real (writes tweet_url back into frontmatter automatically)
npm run syndicate:note src/notes/<file>.md -- --via-browse --text "<copy>" --reply "<optional reply>"
```
- `--text` is hand-written copy; without it the script auto-threads the note
  body, which splits mid-sentence on long paragraphs - prefer `--text`.
- X weights every URL as 23 chars; the draft printout shows the weighted count.
- Do not click around in the browser while the driver runs (photo clicks knock
  the tab into a lightbox; the driver recovers, but it costs time).
- Commit the `tweet_url` frontmatter change afterwards; it can wait for the
  next batch push (the live note shows the X link only after that push).

### 7. Verify
- Note page renders with images: dev server (`npm run start`) or post-deploy.
- The tweet shows the images and the permalink; the reply (if any) sits under it.
- After the tweet_url commit is pushed, the note card shows `On X ↗`.
- Run `visual-check` if the note introduces new layout or image treatments.
