---
name: tokemon-shots
description: Capture clean screenshots of the tokemon usage dashboard (token trend, usage by project, available-now quotas) for carteakey.dev notes and posts - login workaround, panel selectors, window selection, scroll/expand recipe, file-roots handling, and where the numbers come from. Use when a note or post needs tokemon dashboard images.
---

# Tokemon Dashboard Screenshots

Recipe for capturing dashboard panels as note/post images. Learned from the
Dec 2026 holiday-binge note; encodes every trap hit along the way.

## Where the dashboard lives
- Server URL is in `~/.config/tokemon/agent.env` (`TOKEMON_SERVER_URL`,
  typically the m1 Tailscale IP, port 18787). The main database is on that
  host at `~/Library/Application Support/Tokemon/tokemon.db`.
- Open it with Browse MCP (`mcp_browse`) or the `browse` CLI - both drive the
  owner's real Chrome through the same relay.

## Login (the popup trap)
1. Navigate to the server URL; you land on `/login`.
2. A password-manager extension popup often covers the page and blocks every
   action. Dismiss it with browse-level Escape presses (not page.keyboard):
   `await browse.press({ key: "Escape" })` two or three times with short waits.
3. Do NOT fill the form with real focus events - focusing the password field
   re-triggers the popup. Instead set values via `page.evaluate` using the
   native input setter + `input` events, then `form.requestSubmit()`.
4. Credentials come from the owner (dashboard user + password). There is also
   a "Sign in with Pocket ID" link if that is configured.

## Window and layout
- Rolling 24h view (hourly buckets, "2 active days" when it spans midnight):
  `/analytics?dimension=projects&period=24h`. Other periods: 7d, 30d, 90d, all.
- Set viewport 1440x900 before capturing: `page.setViewportSize({ width: 1440, height: 900 })`.
- Panel selectors (stable):
  - `section.quota-panel` - "Available now" subscription quotas
  - `article.trend-panel` - "Token trend" stats + hourly chart
  - `article.breakdown-panel` - "Usage by project" table
  - `section.sessions-panel` - "Recent sessions"

## Capture recipe per panel
1. Expand collapsed groups first: click `summary:has-text("Recharging")` (the
   details open state resets on every navigation - re-expand after each goto).
2. Scroll inner tables to the top - element screenshots capture the current
   inner scroll position, and the breakdown table opens scrolled down:
   ```js
   await page.evaluate(() => {
     document.querySelectorAll("article.breakdown-panel *").forEach((el) => {
       if (el.scrollHeight > el.clientHeight + 10 && el.clientHeight > 100) el.scrollTop = 0;
     });
   });
   ```
3. `await page.locator("<selector>").first().screenshot({ path })` after
   `scrollIntoViewIfNeeded()`.

## File roots (the sandbox trap)
Screenshot paths must be inside the browse file roots (default: the temp dirs
`/private/tmp` and the per-user `T` folder). Either:
- Save to `/private/tmp/<name>.png` and `cp` into `src/static/img/notes/`, or
- Set `OPENCODE_BROWSER_FILE_ROOTS` to include the repo, then `browse restart`
  (restarts the relay; agent tabs stay open) so screenshots save directly.

## Naming and embedding
- Files: `src/static/img/notes/tokemon-<slug>-<panel>.png`
  (e.g. `tokemon-binge-trend.png`, `tokemon-binge-quotas.png`).
- Alt text must carry the numbers visible in the panel (window tokens, share
  percentages, quota balances) - it is the accessible summary of the image.
- Embed with the remote/local shortcode convention:
  `{% image_cc "./src/static/img/notes/tokemon-<slug>-<panel>.png", "<alt with numbers>", "border border-surface-border", "<caption>" %}`

## Where the numbers come from
- Prefer the dashboard panel stats over raw SQL. The dashboard dedupes events
  and applies its own pricing/window alignment: for the same window raw SQL
  counted 84 threads while the dashboard showed 74. Quote dashboard numbers in
  prose and alt text so they match the screenshot.
- SSH fallback for breakdowns the panel does not show (e.g. per-tool splits):
  `ssh m1 'sqlite3 "~/Library/Application Support/Tokemon/tokemon.db" "<query>"'`
  against the `usage_events` table (columns: timestamp, project, tool, provider,
  canonical_model, session_id, total_tokens, cache_read_tokens, cost).
- A `tokemon stats` CLI command that mirrors the dashboard window logic has
  been requested (carteakey/tokemon issue); until it exists, the dashboard is
  the canonical source.
