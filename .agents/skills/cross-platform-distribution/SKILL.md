---
name: cross-platform-distribution
description: Transforms carteakey.dev blog posts and technical notes into native, high-impact drafts for X/Twitter, Substack, and Medium to expand audience reach and touchpoints while preserving canonical attribution.
---

# Cross-Platform Distribution Skill

Use this skill whenever the author wants to amplify, distribute, or cross-post content from `carteakey.dev` to external audience touchpoints (Twitter/X, Substack, Medium).

## Philosophy
- **Site is Canonical**: All primary writing lives first on `carteakey.dev`.
- **Medium & Substack = Verbatim Cross-Posting**: The content is long-form and technical; both platforms excel at verbatim republishing with canonical attribution.
- **Twitter/X = High-Signal Thread Only**: Verbatim fails on X. Condense the piece into a 4–5 tweet punchy thread focused on the counterintuitive finding, the mechanism, the numbers, and the link.
- **Strictly No AI Slop**: Adhere to `human-writer` rules. No filler phrases, no synthetic transitions, no performative hooks.

---

## Platform Playbooks

### 1. Medium (Verbatim Cross-Posting via Import)
Medium is built specifically for verbatim syndication:
- **Recommended Path**: Use Medium's official **Import Tool** at `https://medium.com/p/import` and paste the post's canonical URL (e.g. `https://carteakey.dev/blog/running-qwen3-8-flash-next-locally/`).
- **SEO Guarantee**: Medium automatically inserts the `<link rel="canonical" href="...">` tag pointing to `carteakey.dev`, ensuring Google attributes 100% of the SEO search ranking to the personal site.
- **Checklist**:
  1. Paste URL into `medium.com/p/import`.
  2. Verify code block highlighting and inline formatting.
  3. Add 5 relevant topic tags (e.g., `Artificial Intelligence`, `Machine Learning`, `Open Source`, `Self Hosting`, `LlamaCpp`).
  4. Publish.

### 2. Substack (Verbatim with Short Opener)
Substack subscribers want the full technical post directly in their reader/inbox:
- **Opener**: Prepend a 1-2 sentence personal context note (*"From the workbench: I spent the last few weeks testing..."*).
- **Eleventy Shortcode Swap**:
  - Replace `{% image "./src/static/img/..." %}` with the direct image.
  - Replace `{% progression_chart %}` with a clean markdown table or progression snapshot.
- **Email Clipping Guard**:
  - If the post is under ~3,000 words: Paste verbatim.
  - If the post is over ~3,500 words: Post the first ~1,500 words (the problem, architecture, and benchmark results) and add a clear button link: *"Read the complete reproduction recipe and exact build flags on carteakey.dev →"* to prevent Gmail's 102KB email clipping.

### 3. Twitter / X (Threads & X Articles)
Since the author has X Premium (verified checkmark), there are two distinct publication paths on X:

#### Path A: High-Signal Thread (Best for quick virality & direct link clicks)
- **Tweet 1 (The Hook)**: The counterintuitive benchmark or result. State it directly without throat-clearing. Attach primary sketch or chart.
- **Tweet 2 (The Mechanism)**: What architectural detail makes this possible (e.g. sparse n-gram SSD lookup vs. active weights in RAM).
- **Tweet 3 (The Concrete Numbers)**: The memory tier allocation (VRAM, RAM, SSD), parameter counts, or throughput.
- **Tweet 4 (The Tuning / Progression)**: Baseline vs. optimized numbers (+218% leap, key flags like `-ncmoe 45`).
- **Tweet 5 (Attribution & Links)**: Canonical link to the post on `carteakey.dev` and any open-source GitHub repo/harness.

#### Path B: X Article (Best for algorithmic reach on long-form)
- **Why use it**: X's algorithm heavily prioritizes native long-form Articles over posts containing external link previews.
- **Workflow**:
  1. Open X → Write → **Article**.
  2. Paste the verbatim markdown or import the draft.
  3. Set the cover image to the generated 1200x630 card (`src/static/img/og/<slug>-og.png`).
  4. Conclude with canonical attribution: *"Originally published with interactive benchmark graphs and code harnesses at [carteakey.dev](canonical_url)."*
  5. Post a short hook tweet linking to the native X Article for maximum feed pickup.

---

## Invocation Output

When the author asks to distribute or cross-post a blog post:
1. Provide the **X / Twitter 4–5 Tweet Thread** (or X Article copy) ready to copy/publish.
2. Provide the **Substack Package** (Subject Line, Subtitle, Opener, and Shortcode-Cleaned Markdown).
3. Provide the **Medium Import URL and 5 Tags** for 30-second verbatim publishing.
4. **Sync to Notion (`Publishing Pipeline`)** when Notion MCP is connected:
   - Data source: `collection://1b256487-c0b4-8188-9fd3-000b79dceddd`.
   - Locate the post's row by `Repo Path` or `Live URL` (create one if missing).
   - Write the generated X, Substack, Medium, and any HN/Reddit copy into the page's `## Distribution Copy` section so it can be copied from any device without committing marketing drafts to git or Forge.
   - Update the `Distribution` multi-select as channels are posted (`X Thread/Article`, `Substack`, `Medium`, `HN/Reddit`, `Newsletter`, or `Skip`). Once distribution is complete (or skipped), flip `Stage` from `Published` → `Distributed`.
