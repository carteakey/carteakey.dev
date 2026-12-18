// LeChat braille mascot, Copyright 2025 Mistral AI, Apache-2.0.
// Source: mistralai/mistral-vibe v3.2.3, vibe/cli-rust/src/ui/banner/petit_chat/frames.data
// and vibe/cli-rust/src/ui/braille_renderer.rs.
// Modifications: prerendered the 26-transition round into 27 Unicode braille
// frames for CSS playback. Dot coordinates and transition order are unchanged.
// See config/licenses/mistral-vibe-NOTICE.txt and mistral-vibe-LICENSE.txt.
import { escapeHtml } from "./text.mjs";

export const VIBE_CAT_FRAMES = [
  "  ⡠⣒⠄  ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡢⣂⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
  "  ⡠⣒⠄  ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡠⣀⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
  "  ⡠⣒⠄  ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡢⣂⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
  "  ⡠⣒⠄  ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡢⣂⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡔⢄⠔⡄   \n ⢸⢸⣀⡔⢉⠱⣃⡢⣂⡣   \n ⠈⠒⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡔⢄⠔⡄   \n ⢸⢸⣀⡔⢉⠱⣃⡐⣔⡣   \n ⠈⠒⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡔⢄⠔⡄   \n ⢸⢸⣀⡔⢉⠱⣃⡐⣔⡣   \n ⠈⠒⠒⠣⠤⠵⠤⠬⠮⠆   ",
  "⢔⡢⡀    ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡐⣔⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
  "⢔⡢⡀    ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡐⣔⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡔⢄⠔⡄   \n ⢸⢸⣀⡔⢉⠱⣃⡐⣔⡣   \n ⠈⠒⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡔⢄⠔⡄   \n ⢸⢸⣀⡔⢉⠱⣃⡐⣔⡣   \n ⠈⠒⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡠⡀⡠⡀   \n ⢸⢸⣀⡔⢉⢑⠇⠨⡠⢇   \n ⠈⠒⠒⠣⠤⠵⠭⠭⠯⠇   ",
  " ⢠⢢    ⡠⡀⡠⡀   \n ⢸⢸⣀⡔⢉⢑⠇⠨⡠⢇   \n ⠈⠒⠒⠣⠤⠵⠭⠭⠯⠇   ",
  "  ⡠⣒⠄  ⡠⡀⡠⡀   \n ⢸⠸⣀⡔⢉⢑⠇⠨⡠⢇   \n  ⠉⠒⠣⠤⠵⠭⠭⠯⠇   ",
  "  ⡠⣒⠄  ⡠⡀⡠⡀   \n ⢸⠸⣀⡔⢉⢑⠇⠈⡀⢇   \n  ⠉⠒⠣⠤⠵⠭⠭⠯⠇   ",
  "  ⡠⣒⠄  ⡠⡀⡠⡀   \n ⢸⠸⣀⡔⢉⢑⠇⠨⡠⢇   \n  ⠉⠒⠣⠤⠵⠭⠭⠯⠇   ",
  "  ⡠⣒⠄  ⡠⡀⡠⡀   \n ⢸⠸⣀⡔⢉⢑⠇⠨⡠⢇   \n  ⠉⠒⠣⠤⠵⠭⠭⠯⠇   ",
  " ⢠⢢    ⡠⡀⡠⡀   \n ⢸⢸⣀⡔⢉⢑⠇⠨⡠⢇   \n ⠈⠒⠒⠣⠤⠵⠭⠭⠯⠇   ",
  " ⢠⢢    ⡠⡀⡠⡀   \n ⢸⢸⣀⡔⢉⢑⠇⠨⡠⢇   \n ⠈⠒⠒⠣⠤⠵⠭⠭⠯⠇   ",
  "⢔⡢⡀    ⡠⡀⡠⡀   \n ⢸⠸⣀⡔⢉⢑⠇⠨⡠⢇   \n  ⠉⠒⠣⠤⠵⠭⠭⠯⠇   ",
  "⢔⡢⡀    ⡠⡀⡠⡀   \n ⢸⠸⣀⡔⢉⢑⠇⠨⡠⢇   \n  ⠉⠒⠣⠤⠵⠭⠭⠯⠇   ",
  "⢔⡢⡀    ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡐⣔⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
  "⢔⡢⡀    ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡐⣔⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡔⢄⠔⡄   \n ⢸⢸⣀⡔⢉⠱⣃⡐⣔⡣   \n ⠈⠒⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡔⢄⠔⡄   \n ⢸⢸⣀⡔⢉⠱⣃⡢⣂⡣   \n ⠈⠒⠒⠣⠤⠵⠤⠬⠮⠆   ",
  " ⢠⢢    ⡔⢄⠔⡄   \n ⢸⢸⣀⡔⢉⠱⣃⡢⣂⡣   \n ⠈⠒⠒⠣⠤⠵⠤⠬⠮⠆   ",
  "  ⡠⣒⠄  ⡔⢄⠔⡄   \n ⢸⠸⣀⡔⢉⠱⣃⡢⣂⡣   \n  ⠉⠒⠣⠤⠵⠤⠬⠮⠆   ",
];

export function renderVibeCat(label) {
  const accessibleLabel =
    typeof label === "string" && label.trim().length > 0
      ? label
      : "LeChat, the animated braille cat from Mistral Vibe";
  const frames = VIBE_CAT_FRAMES.map(
    (frame) => `<pre>${escapeHtml(frame)}</pre>`,
  ).join("\n      ");

  return `<aside class="vibe-cat-easter-egg" role="img" aria-label="${escapeHtml(accessibleLabel)}">
  <div class="vibe-cat-viewport" aria-hidden="true">
    <div class="vibe-cat-reel">
      ${frames}
    </div>
  </div>
</aside>`;
}
