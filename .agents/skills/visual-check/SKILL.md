---
name: visual-check
description: Screenshot carteakey.dev pages in light, dark, and mobile with Browse MCP and then actually look at them. Use after any template, CSS, layout, shortcode, or component change, before saying a visual change works, and whenever the user asks "how does it look" or reports something cut off, too big, or broken.
---

# Visual check

Passing builds and 200 responses do not prove a layout works. Look at the rendered page. Browse MCP is the default because it can drive the real browser, capture screenshots, read the console, and exercise interactions in one workflow. Headless Firefox through `scripts/shoot.sh` remains the fallback when Browse MCP is unavailable.

## Browse MCP workflow (default)

1. Start or identify the local server with the `dev-server` skill. Do not kill or replace another session's server. Use an isolated Eleventy output and a separate static server when the existing `:8080` server is stale or a build would conflict with it.
2. Call `tools.mcp_browse.status({})` through `run_typescript`. If no browser is connected, follow its `nextStep`; do not claim a browser check ran.
3. Open a named tab with `tools.mcp_browse.tabs({ action: "new", id, group, url, allowedOrigins })`. Use a unique lowercase id and group. `allowedOrigins` must contain the exact local origins and ports the tab may visit; private and loopback addresses need exact entries. Do not use a broad origin rule for a local preview.
4. Drive the tab with `tools.mcp_browse.execute({ tab: id, code, timeoutMs })`. The code is an async function body with a Playwright-style `page`. Use `pageConsole.start()` and `pageConsole.read()` for console checks, and `network.start()` / `network.stop()` for request checks; `page.on("request")` is not supported.
5. Check desktop light, desktop dark, and a 390 px mobile viewport with `page.setViewportSize()` and `page.emulateMedia({ colorScheme: "dark" })` or `page.emulateMedia({ colorScheme: "light" })`. Test a manual theme toggle and reload persistence separately; emulated system preference does not prove a saved toggle works.
6. Capture full-page screenshots and targeted screenshots of changed dialogs, forms, menus, and controls. Pass a relative private name to `files.path()` and use the returned path for `page.screenshot()`. Do not use shared `/tmp` paths. Read each image with `read_file` before reporting the result.
7. Exercise the changed behaviour: open and close dialogs, submit valid and invalid forms, use keyboard-accessible controls, test drag/drop where present, and verify local storage and reset behaviour. Check `document.documentElement.scrollWidth <= window.innerWidth` at each viewport and inspect console errors, failed requests, and missing images.
8. Read console capture before stopping it. Close every tab opened for the check with `tools.mcp_browse.tabs({ action: "close", group })` or `page.close()`, and stop any temporary server you started.

Minimal browser-call shape:

```ts
const status = await tools.mcp_browse.status({});
if (!status.connected) throw new Error("Browse MCP is not connected");
await tools.mcp_browse.tabs({
  action: "new",
  id: "model-tier-check",
  group: "model-tier-check",
  url: "http://localhost:8082/folio/model-tier-list/",
  allowedOrigins: ["http://localhost:8082"],
});
const result = await tools.mcp_browse.execute({
  tab: "model-tier-check",
  timeoutMs: 60000,
  code: `
    await pageConsole.start();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.emulateMedia({ colorScheme: "light" });
    await page.reload({ waitUntil: "load" });
    const path = files.path("model-tier-check/desktop-light.png");
    await page.screenshot({ path, fullPage: true });
    const consoleEntries = await pageConsole.read();
    await pageConsole.stop();
    return {
      path,
      title: await page.title(),
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      console: consoleEntries,
    };
  `,
});
```

Use the actual returned tab id if the browser assigns a numeric one. Locators are strict; prefer `snapshot()` plus `ref()` when a selector is unclear. Avoid declaring `state` or `snapshot` in the execute body because the sandbox provides those globals.

## Firefox fallback

Use only when Browse MCP is unavailable or Firefox is specifically required. The dev server is on `:8081` when `llama-swap` holds `:8080`. `shoot.sh` uses the first of `firefox`, `zen-browser` or `librewolf` it finds; set `VC_BROWSER` to pick another Firefox build.

```sh
S=$SCRATCHPAD/vc            # always the session scratchpad, never the repo
sh .agents/skills/visual-check/scripts/shoot.sh $S newsletter /newsletter/ /now/
```

This writes, per page, `<name>-<slug>-light-desktop.png`, `-dark-desktop.png`, and `-light-mobile.png` (390 px wide). Then **open each PNG with the Read tool**; do not judge from file sizes. Raise `VC_HEIGHT=3000` for long pages (Firefox captures the viewport only), and `VC_BASE=...` for another host. Perform interaction and console checks separately.

### Firefox gotchas

- **Dark mode needs `ui.systemUsesDarkTheme = 1`** in the throwaway profile's `user.js`. `layout.css.prefers-color-scheme.content-override` looks right and does nothing in headless. The site follows `prefers-color-scheme` (`theme.js`) unless `localStorage.theme` is set. If light and dark PNGs are byte-for-byte near identical, the pref did not apply.
- **Always `--no-remote` and a fresh `--profile`** so the user's real Firefox is never touched or locked. `shoot.sh` handles this.
- A dark vertical strip at the right edge of a PNG is the scrollbar, not a bug.
- Lazy images load only if they are inside the window: use a taller window.
- Scroll-triggered effects (`ink.js`: annotation draw-in, `sketch-draw` wipe) arm only below the fold; a tall screenshot shows the finished state. Reduced-motion is not emulated.
- If the Firefox wrapper or WebDriver is broken, report that limitation and use an available browser rather than repeatedly retrying the same failing command or changing system privacy/automation settings without permission.

## What to check

Look at all three renderings of every page you touched.

- Squareness and flatness: no pills, soft shadows, gradients, rounded cards.
- One accent colour (cobalt). No stray teal, emerald, purple.
- Type roles: display titles, serif support copy, mono labels and dates.
- Dark mode: text contrast, borders still visible, images not inverted into negatives, sketches (`sketch-draw`) keep blue ink blue.
- Mobile at 390 px: no horizontal scroll, nothing clipped, form controls usable, columns collapse sensibly.
- Images: whole picture visible, not cropped mid-subject.
- Density: no giant empty gutters or one-card-per-screen layouts.
- Changed dialogs, forms, and controls work with mouse and keyboard, and saved preferences survive reload where intended.

## Pages to cover by change type

- Layout/CSS: `/`, `/blog/`, `/blog/template/` (canonical internal stress-test post for tables, `{% wide %}`, callouts, diagrams, and code), one live post, `/notes/`, `/feed/`, `/newsletter/`.
- Post primitives (callout, gallery, diagram, sketch, table): `/blog/template/` plus the post using it.
- Feed card: `/` and `/feed/` (stream, list, and grid views).
- New collection page: the page plus `/` if it links there.

## Report

Say what you looked at (page, theme, width), what is wrong (specific), and what you could not check. Include interaction and console results. If a screenshot fails, say so; never claim a visual check you did not perform. Close opened tabs and temporary processes before reporting completion.
