---
name: notes-twitter-sync
description: Bidirectional workflow between site notes and X/Twitter. Covers outbound POSSE syndication (notes to tweet threads with media) and on-demand inbound manual ingestion (tweets to markdown notes).
---

# Notes ↔ Twitter / X Workflow

This skill defines the workflow for syncing short-form notes (`src/notes/`) with X/Twitter (`@_carteakey`).

## Core Architecture

- **Canonical Source of Truth**: Site notes in `src/notes/YYYY-MM-DD-<slug>.md`.
- **Primary Direction (Site → Twitter)**: Write note locally, syndicate to X as a thread/tweet with images, and record `tweet_url` back in frontmatter.
- **Inbound Direction (Twitter → Site)**: When an author tweets on X first, manually ingest the tweet URL into a note. It extracts text, downloads photos to `src/static/img/notes/`, and creates the note markdown with `tweet_url` prefilled.
- **Loop Prevention**: Both directions check `tweet_url`. If `tweet_url` exists, outbound syndication skips it.

---

## 1. Outbound Syndication (Notes & Blog Posts → Twitter)

### Commands
```bash
# Preview a note (automatically appends canonical permalink); posts nothing
npm run syndicate:note -- src/notes/YYYY-MM-DD-<slug>.md

# Publish it, only after the author has approved the preview
npm run syndicate:note -- src/notes/YYYY-MM-DD-<slug>.md --post

# Preview a blog post announcement (defaults to promo mode: title + desc + link + hashtags)
npm run syndicate:post -- src/posts/agents/YYYY-MM-DD-<slug>.md

# Draft a blog post as a full thread
npm run syndicate:post -- src/posts/agents/YYYY-MM-DD-<slug>.md --mode thread

# Link an already-published tweet URL back to any note or blog post frontmatter
npm run syndicate -- src/notes/YYYY-MM-DD-<slug>.md --set-url "https://x.com/_carteakey/status/<id>"

# Preview with hand-written copy instead of the auto-thread (permalink still appended)
npm run syndicate:note -- src/notes/YYYY-MM-DD-<slug>.md --text "Your tweet copy here"

# Preview with a reply under the first tweet (e.g. "the dashboard is tokemon" + link)
npm run syndicate:note -- src/notes/YYYY-MM-DD-<slug>.md --text "..." --reply "Reply text https://github.com/carteakey/tokemon"
```

### Interrupted threads
- Progress is saved per tweet in `.syndicate/` (gitignored, on the machine that posted). Run the same command with `--post` to resume at the next tweet, using the text saved when the thread started.
- If a tweet's outcome is unknown (timeout, dropped connection, X server error), the script refuses to continue. Check the profile, then run with `--mark-posted <tweet_url>` or `--mark-not-posted`, and then `--post`. Never guess: a duplicate is worse than a gap.
- `--set-url` also discards saved progress, for a thread finished by hand.

### Permalink Behavior
- **Notes**: Automatically appends the canonical permalink `https://carteakey.dev/notes/<slug>/` to the single tweet or as the final link in the thread.
- **Blog Posts**: Automatically resolves the category and slug to `https://carteakey.dev/blog/<category>/<slug>/` and embeds it directly in the promo or thread.

### Automation Credentials (Optional)
If direct API posting is enabled, add to `.env`:
- `TWITTER_API_KEY`
- `TWITTER_API_SECRET`
- `TWITTER_ACCESS_TOKEN`
- `TWITTER_ACCESS_TOKEN_SECRET`

### No API credentials: the browse CLI transport (`--via-browse`)
When the 4 keys are not set, post through the owner's logged-in Chrome via the
`browse` CLI (the same relay the Browse MCP tools use). No keys needed:

```bash
# Fill the composer and attach images WITHOUT posting (validates selectors)
npm run syndicate:note -- src/notes/YYYY-MM-DD-<slug>.md --via-browse --text "..."

# Post for real: compose -> attach images -> post -> find the status URL ->
# write tweet_url back into frontmatter automatically
npm run syndicate:note -- src/notes/YYYY-MM-DD-<slug>.md --via-browse --post --text "..." --reply "..."
```

How it works:
- `utils/syndicate-to-x.mjs` builds the tweet(s), resolves images from the
  `{% image %}`/`{% image_cc %}` shortcodes, copies them into a temp dir (the
  relay only reads files inside its file roots), injects CONFIG into
  `utils/browse-x-driver.js`, and runs `browse execute --file`.
- The driver uses `data-testid` selectors, dismisses password-manager popups
  with a browse-level Escape, and re-navigates if the tab gets knocked into a
  photo lightbox mid-flow (do not click around while it runs).
- The posted tweet is found on the profile timeline by searching for a needle
  of its text (pinned tweets are skipped), and `tweet_url` is persisted even on
  partial failure so a re-run cannot double-post. Re-run needs `--force`.
- Requires: the `browse` CLI installed and the owner's Chrome connected with an
  active X session. If the session is logged out, the driver fails at the
  composer; log in manually and re-run.

---

## 2. Inbound Ingestion (Twitter → Notes)

When you write a tweet/thread on X and want to convert it to a site note:

### Command
```bash
npm run ingest:tweet -- https://x.com/_carteakey/status/<id>
```

Optional flags:
- `--title "Custom Note Title"` (defaults to first line of tweet text)
- `--tags "AI,Agents"` (defaults to `AI`, 1–2 tags maximum, Title Case)

### What it does:
1. Fetches metadata via public syndication endpoint (`api.fxtwitter.com`) — zero API keys required.
2. Downloads attached images to `src/static/img/notes/<slug>-<n>.<ext>`.
3. Formats Eleventy `{% image %}` shortcodes for all media.
4. Generates `src/notes/YYYY-MM-DD-<slug>.md` with `tweet_url` prefilled.

---

## 3. Frontmatter Convention

Notes supporting Twitter linkage include:
```yaml
---
title: "Note Title"
layout: layouts/note.njk
permalink: /notes/{{ page.fileSlug }}/
description: "A brief summary for feed and social cards"
date: 2026-09-24
authored_by: human # or ai-assisted
tweet_url: "https://x.com/_carteakey/status/183884920194819"
tags:
  - AI
  - Agents
---
```

When `tweet_url` is present:
- Single note view renders `· X / Twitter ↗` in the header metadata.
- Note card stream/wall/list view renders an `On X ↗` link in the card footer.
