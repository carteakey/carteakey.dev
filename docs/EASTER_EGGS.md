# Easter Eggs & Achievements Inventory

## Vision

Secrets on `carteakey.dev` are designed to feel like part of the site rather than generic confetti:

- **Earned, zero-clutter**: Nothing noisy appears until a visitor explores or pokes at the site.
- **Built from the site's visual grammar**: Halftone dot-screens, cobalt ink, monospace metadata, and pixel art.
- **Tied to real site lore**: Bloodborne (Insight & Amygdala), Fallout (`Vault 76`), *The Thing* (1982) (`Outpost 31`), local LLM hardware (`12GB VRAM Miracle`), and `/ask/` (`Escaped`).
- **Opt-out friendly**: Anyone can turn all visual effects, banners, and toasts off from `/colophon/#achievements` (`Disable effects` / `Enable effects`, stored in `localStorage` under `carteakey_secrets_muted`).

## Architecture

- **Registry**: `src/_data/achievements.yaml` defines the 7 Steam-style achievements, their hints, and `hidden: true` flags.
- **Tracker & Effects**: `src/static/js/easter-eggs.js` manages `localStorage` (`carteakey_achievements`, `carteakey_insight`, `carteakey_insight_seen`, `carteakey_vault76`, `carteakey_secrets_muted`), renders the footer counters (`#footer-insight-count`, `#footer-achievements-count`), and reveals background/UI effects.
- **UI Surface**:
  - `src/colophon.njk` (`#achievements`): Full ledger with live `X / 7 unlocked · N Insight` progress, `Hidden achievement` masking, and `Disable effects` toggle.
  - `src/_includes/layouts/base.njk`: Footer pills for Insight (`eye` icon) and `0/7 secrets` next to `? shortcuts`.
  - `src/about.njk`: Links to `/colophon/#achievements` next to Soulsborne, and wires `#outpost31-trigger` on `The Thing (1982)`.
  - `src/static/js/ask-terminal.js`: Hooks `/vim` (`Esc` to escape), `/vault76`, and `/bloodtest`.
- **Halftone Assets**: `src/static/img/amygdala-day.png` and `src/static/img/amygdala-night.png` (900×1200 transparent dot-screen PNGs generated via `.agents/skills/halftone-generator`).

---

## Achievements (7)

| ID | Title | Hint | Trigger | Payoff |
| :--- | :--- | :--- | :--- | :--- |
| `konami` | **Up, Up, Down, Down...** | *Some muscle memory never leaves.* | `↑ ↑ ↓ ↓ ← → ← → B A` anywhere | Floating icons + celebratory banner |
| `grant-us-eyes` *(hidden)* | **Grant Us Eyes** | *Our eyes are yet to open. Keep exploring, or knock at the threshold.* | Reach **20 Insight** (unique page visits or double-clicking `carteakey.dev` in the nav) | Layered Insight world changes (see below) |
| `vault-76` | **Vault 76 Overseer** | *Reclamation Day. Find the vault in the archive, or ask for it by name.* | Visit `/blog/vault-76-my-obsidian-vault-structure/` or run `/vault76` in `/ask/` | Activates Pip-Boy green CRT mode (`--accent-color` + scanlines + `VAULT 76 CRT · exit` pill) |
| `outpost-31` | **Outpost 31** | *Peak cinema, 1982. Run the copper-wire test.* | Click `The Thing (1982)` on `/about/` or run `/bloodtest` in `/ask/` | Corner blood-serum test card, brief screen shake, `· petri_dish_04: assimilated` footer badge, and one nav/footer link impersonating `Totally Human` until hovered |
| `cuda-oom` | **12GB VRAM Miracle** | *Flip the lights fast enough and the 4070 will give out.* | Toggle dark mode (`#toggleDarkMode` or `D`) **10×** within 4s | Escalating VRAM meter (`1.2` → `10.8` → `12.0 GiB OOM`), plus `· rtx_4070: 11.9/12.0 GiB · kv_cache: evicted` footer badge |
| `escaped` | **Escaped** | *One way in, no `:q` out.* | Run `/vim` in `/ask/`, then press `Esc` | Escapes vim (`"Escaped vim. Few do."`) |
| `completionist` *(hidden)* | **Nightmare Slain** | *Every secret on the site, laid bare.* | Unlock all 6 other achievements | Completionist unlock |

## Bloodborne Insight Progression

Insight (`carteakey_insight`) increments by `+1` for each unique pathname visited across the site, or `+1` when double-clicking `carteakey.dev` in the navbar:

- **10 Insight**: The `agentcart` pixel mascot in the navbar reveals a third pixel eye on hover.
- **20 Insight**: Unlocks **Grant Us Eyes** and reveals the large, limb-animated halftone Amygdala (`#amygdala-lurker`, 3 independent `clip-path` layers) in the top-right background.
- **40 Insight**: On `/now/`, the moon phase caption shifts to `"Paleblood Moon · Behold! A Paleblood sky!"`, and hovering `"Made with ❤️"` in the footer whispers `"Fear the old blood."`.
