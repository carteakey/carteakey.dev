# Blog Post Editorial Features

This is the working inventory for post-level writing primitives in `carteakey.dev`.
Future agents should check this file before adding new Markdown syntax, shortcodes, or CSS for article content.

## Current Primitives

### Footnotes

Use for references or small notes that should not interrupt the sentence.

```md
This claim needs a note.[^source]

[^source]: Footnotes can include **inline Markdown**.
```

Rendered by the local Markdown-it footnote extension in `eleventy.config.mjs`.

### Callouts

Use for compact editorial notes, warnings, examples, todos, and asides.
Do not use blockquotes as generic callouts anymore; blockquotes are for quoted material.

```md
{% callout "warning", "RAM ceiling warning" %}
This machine will run out of RAM if all experts are moved to CPU.
{% endcallout %}
```

Supported kinds: `note`, `warning`, `example`, `todo`, `aside`.

### Inline Draft TODOs

Use standard HTML comments to leave unfinished author reminders right inside a draft:

```md
If I have a gripe with it, the ending feels abrupt.<!-- TODO: add second weak point -->
```

- **Local / dev preview (`isDev`):** renders inline as a dashed cobalt `.draft-todo` marker chip, and lists every open TODO in a `.draft-todo-summary` box at the top of the post header.
- **Production builds:** stripped automatically from both rendered HTML and `raw.txt` (code blocks are untouched), so unfinished reminders never leak to readers.
- **When to use the others:** use `{% annotate "to write" %}[...]{% endannotate %}` when you want a visible handwritten placeholder in the prose rhythm (e.g. a visual piece or public `draft: true`); use `{% callout "todo" %}` for reader-facing follow-up tasks that stay published.

### Review Scorecard

Set `rating` (`0`–`10`, supports `.5`) and/or `verdict` in frontmatter (plus optional `category`, `kind`, `pricePaid`) to render the shared `.review-scorecard` block in the post header (Fraunces score numeral, 10-dot ink meter, mono kicker, and verdict line). Feed cards also pick up `rating` automatically.

### Inline Updates

Use for dated changes inside posts that have evolved after publication.

```md
{% update "2026-04-30" %}
Added a new section and clarified the benchmark notes.
{% endupdate %}
```

An update that opens the post folds to its headline, so give it one that says what changed. Corrections and updates further down stay open.

Use frontmatter `updated:` for the post-level modified date; use `{% update %}` for visible inline change notes.

### Definition Popovers

Use for short explanations of terms without adding a footnote.

```md
{% define "viewer", "The app or static site layer that renders the underlying Markdown files." %}
```

Keep definitions short. Longer explanations should be a footnote or sidenote.

### Sidenotes

Use for quiet contextual notes that belong near the sentence but are not handwritten commentary.

```md
{% sidenote "A factual aside that sits in the margin on wide post layouts." %}
anchor text
{% endsidenote %}
```

Sidenotes are distinct from annotations:

- Sidenotes are factual, editorial, and calm.
- Annotations are handwritten, opinionated, or playful.

Put sentence-ending punctuation inside the paired shortcode when the sidenote ends a sentence, so the mobile inline fallback does not orphan punctuation.

### Handwritten Annotations

Use sparingly for personal commentary. Below the fold, the highlight sweeps across and the comment writes itself in on scroll (`src/static/js/ink.js`; static with no JS or reduced motion).

```md
{% annotate "probably for the best" %}sane product manager{% endannotate %}
```

The phrase stays highlighted in the sentence. On wide screens the handwriting sits in the right margin beside it, or under the paragraph when something else is there. On phones it is always under the paragraph.

### Wide Blocks

Use for wide tables or content that should break out of the article measure.

```md
{% wide %}
| Tool    | Notes      |
| ------- | ---------- |
| Example | Wide table |
{% endwide %}
```

### Source / Author Attribution

Use frontmatter for post- or quote-level attribution.

```yaml
author: "Author Name"
authorUrl: "https://example.com"
source: "Source Title"
sourceUrl: "https://example.com/source"
```

This is not a source card. It renders as attribution chrome in layouts and feed cards.

### Sources and acknowledgements

Use `attribution` for substantial adaptation: it renders before the article body. Use `sources` for a linked list after the body. Both use frontmatter data and the existing surface/type styles. Credits remain separate from automated Related Posts, which only matches tags.

```yaml
attribution:
  title: "Adapted from Author Name's argument"
  text: "Name the borrowed thesis or structure and explain what you added."
  author: "Author Name"
  titleOfWork: "Original work title"
  url: "https://example.com/original"
sources:
  - title: "Original work title"
    author: "Author Name"
    url: "https://example.com/original"
    contribution: "Explain which ideas, evidence, wording, or images came from this source."
```

A source list alone is insufficient for an adapted argument: credit it prominently and in the relevant sections. Mark verbatim wording as quotation. An AI authorship badge describes the writing process; it doesn't establish ownership of the ideas or substitute for source credit. For images, distinguish the original creator from the account that shared them.

### Vibe Cat Easter Egg

Use `{% vibe_cat %}` for a small, transparent LeChat braille cat beside Mistral Vibe work. It has no panel, border, or background. The exact 26-transition round from Mistral Vibe plays once every eight seconds, then rests; `prefers-reduced-motion: reduce` shows the starting pose without animation. An optional string argument overrides the accessible label.

```md
{% vibe_cat %}
{% vibe_cat "Custom accessible label" %}
```

The frame data is Copyright 2025 Mistral AI, Apache-2.0. Source and modification notices live in `config/licenses/mistral-vibe-NOTICE.txt` and `config/licenses/mistral-vibe-LICENSE.txt`. Keep the cat tied to the post's Mistral Vibe work rather than using it as generic decoration.

### Charts

`{% chart %}` draws a data figure as SVG at build time (`utils/charts.mjs`). There is no client JavaScript, it renders in both themes, and feed readers get a readable fallback. It uses the shared `.data-card` frame:

- a mono kicker
- a title that states the finding ("2024 was the loudest year", not "Plays per month")
- the chart
- a footer with `caption`, `source`, `n` and `range`
- a collapsed **Data** table, with the `query` when you pass one

Grammar ("ink and dots"): grey ink for context and the accent for the one thing the sentence is about. Hairline axes, mono labels, and Fraunces italic notes on a leader. Areas and heatmaps use halftone dots. See every type with real data at `/lab/charts/`.

```md
{% chart {
  type: "line",                       // line | scatter | bars | rank | heatmap | waffle | multiples | steps
  data: cartebase.photo_aesthetics.monthly, x: "month", y: "mean",
  kicker: "Apple Photos · mean score by month",
  title: "Winter photos score lower",
  highlight: ["2026-01", "2026-04"],  // line: accent span, rest grey; bars: label(s) or "max"
  notes: [{ at: "2026-02", text: "Jan–Apr only", dx: -40, dy: 40 }],
  ref: { value: 0.427, label: "all-time mean" },
  source: "cartebase · photos_assets", n: 10384, range: "2022 – Apr 2026",
  query: "SELECT ..."
} %}
```

| Type        | For                                               | Key options                                                                                                                                                                             |
| ----------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `line`      | change over time                                  | `area`, `yMin`/`yMax`, `highlight`, `mark`, `ref`, `notes`, `count` (adds n to tooltips)                                                                                                |
| `scatter`   | two measured numbers, or an uneven x axis         | `data` + `x` + `y` + `label`, or `series: [{ label, points: [[x, y, label]], line, highlight }]`; `log`, `xLabel`, `xUnit`, `xMin`/`xMax`, `xTicks` (values), `notes` with `at: [x, y]` |
| `bars`      | magnitude across categories or bins               | `labelAll`, `total` (adds a share), `highlight`, `xTicks`, `ref`, `notes`                                                                                                               |
| `rank`      | top-N lists                                       | `total` (adds a share), `sub` (secondary key), `high` (key for the top of a range), `limit`, `unit`                                                                                     |
| `heatmap`   | two-way rhythm (weekday × hour)                   | `matrix`, `rows`, `cols`, `unit`                                                                                                                                                        |
| `waffle`    | one share out of 100                              | `value` (percent), `label`                                                                                                                                                              |
| `multiples` | several series, one accent                        | `labels`, `series`, `start`, `unit`                                                                                                                                                     |
| `spark`     | trend inside a stat tile (`chartSvg()`, no frame) | `yMin`                                                                                                                                                                                  |
| `steps`     | a few measured values in sequence                 | `points: [{ val, lbl, sub, highlight }]`, `unit`                                                                                                                                        |

Data comes from `data` + `x` + `y` (rows and key names; global data such as `cartebase.*` works) or from `labels` + `values`. Keep it to one or two notes per chart. Never put more than one series in an accent hue: use `multiples` instead. Pass `table: false` only when the figure already prints every value.

Use `{% chart %}` for every measured or counted number, and a sketch for ideas and structure. A hand-drawn chart is for the rare case where the shape is the argument (see `DESIGN_LANGUAGE.md`). Every chart needs a `title` and a `source` (`check:design` fails without them). Narrow cards get their own drawing, so nothing scrolls sideways; if two `notes` would collide there, only the first one is drawn, so list the important one first.

### Wrap Cards

Use for a year in review: one fact per card, drawn in halftone dots at build time (`utils/wrap-cards.mjs`) as 4:5 SVG. The numbers and words live in one data file a year, `src/_data/wraps/<year>.yaml`, so next year needs a new file and no new design.

```md
{% wrap "2026", "commits" %}
## Half the year happened after October

The text sits beside the card on wide screens. A heading that opens the block goes above the card on phones.
{% endwrap %}

{% wrap_card "2026", "cover" %}
```

`{% wrap_card %}` places a card on its own. An unknown year, card, type, tone or scene fails the build, and so does a card without `alt`.

| Type      | Shows                                                    | Row in `data`                                                                | Also takes                                                                    |
| --------- | -------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `cover`   | the year in dots over the footer coast                   | none                                                                         | `season`                                                                      |
| `columns` | one value a month                                        | `[label, value]`                                                             | `per` (units to a dot), `unit`, `highlight` (labels, or indexes from 0)       |
| `tokens`  | one dot per token, a block per row                       | `[month, label, count]`                                                      |                                                                               |
| `stack`   | two kinds stacked by month                               | `[label, filled, open]`                                                      | `legend` (two names)                                                          |
| `screen`  | a television made of `count` dots                        | none                                                                         | `count`, `unit`                                                               |
| `field`   | one field in up to three groups, the last being the rest | `[label, count]`                                                             | `unit`, `suffix`                                                              |
| `lead`    | days between booking and going                           | `[label, days]`                                                              | `note` (handwritten)                                                          |
| `map`     | places on a dot map                                      | `[name, lat, lon, 1 or 0]`: 1 is a trip (big and labelled), 0 is a small dot | `map` (a name in `utils/wrap-maps.json`), `city` (`[name, lat, lon]`), `unit` |
| `list`    | a favorites list with a scene                            | `[name, note, 1 or 0]`: 1 is in, 0 is an open dot (undecided)                | `scene`                                                                       |

Every card also takes `id`, `kicker`, `title` (a list of lines), `source`, `alt` and `tone`.

- **Tones:** `paper`, `cobalt` and `night`. They are fixed and don't follow the theme, like the halftone avatar. Vary them from card to card.
- **Scenes:** `bonfire`, `coffee`, `moon`, `projector` and `vinyl` are the site's own halftone scenes; `graphics-card` is drawn for these cards.
- **Maps:** small dots that would overlap are pushed apart, and a place past the edge gets an arrow that points to it. The data file is public, so list only public places, never a home or a stay.
- **Titles state the finding.** Lines don't wrap by themselves: about 24 characters a line, and look at the card after changing one.

### Remote Post Images

Use `{% remote_image %}` or `{% remote_image_cc %}` for post screenshots already hosted on `img.carteakey.dev`. Pass the intrinsic width and height from the upload manifest so the browser reserves space before the image loads. Existing calls without dimensions keep their original markup.

```md
{% remote_image "https://img.carteakey.dev/carteakey/posts/slug/example.webp", "Alt text", "", 326, 398 %}
{% remote_image_cc "https://img.carteakey.dev/carteakey/posts/slug/example.webp", "Alt text", "", "Optional caption", 326, 398 %}
```

For `remote_image_cc`, width and height come after the caption argument. Do not use Markdown image syntax for remote post media.

### Gallery

Use for a set of related images that should read as one block (screenshots of several runs, a track-by-track preview) instead of one full-width image per section. Dense masonry (the "wall" archetype): flat, square, uncropped, no JS; images keep their own aspect ratio and flow top-to-bottom per column. Each image is optimised and click-to-zoom like `{% image_cc %}`.

```md
{% gallery [
  { src: "./src/static/img/example/one.png", alt: "What the image shows", caption: "Short mono label" },
  { src: "./src/static/img/example/two.png", alt: "What the image shows", caption: "Short mono label" }
] %}
```

Keep captions to a few words (the name plus one clause); long commentary belongs in the prose. Use `{% image_cc %}` instead for a single image, a diagram, or a sketch.

### Benchmark Tables

Use for structured local-inference benchmark comparisons backed by `src/_data/benchmarks.yaml`. Renders a semantic `.benchmark-table-wrap` workbench table that works with zero JavaScript, and progressively enhances with `src/static/js/benchmark-table.js` for engine/quant/VRAM filtering, numeric column sorting, and 1-click command copying.

```md
{% benchmark_table "rtx-4070-12gb-local-inference" %}
```

Dataset schema in `src/_data/benchmarks.yaml`:

```yaml
dataset-id:
  id: dataset-id
  title: "Table title"
  subtitle: "Short description of hardware and test setup."
  hardware: "RTX 4070 12 GB · i5-12600K · 64 GB DDR5"
  rows:
    - model: "Model name"
      engine: "Engine + version"
      quant: "Quantization"
      vram_gb: 11.4 # optional number (null or omit if not measured)
      pp_tps: 2431 # prefill tok/s (number or null)
      tg_tps: 109.6 # decode tok/s (number or null)
      context: "256k"
      command: "exact launch command" # optional; renders Copy cmd button
      notes: "Short measured aside" # optional
```

Only record measured numbers and exact commands; never invent tier branding or synthetic figures.

### Diagram Sketches

Use for spatial structure that would otherwise be ASCII box art. Made with the `sketches` skill (Part B), placed with `{% image_cc %}` and the class `sketch-draw` (dark-mode treatment plus a left-to-right ink wipe when scrolled into view). Not for file trees, logs, or tables.

For tall flowcharts with small labels, pass `"sketch-draw sketch-tall"` as the class argument to `{% image_cc %}`. This lifts the usual image height limit and keeps the drawing within the text column, up to 36rem wide.

## Deliberately Retired / Avoid

- Raw `<div>`/`<svg>` blocks, Tailwind utility stacks, and Alpine widgets written directly into a post. Use a documented primitive, or propose a new shared one first (AGENTS.md rule 5).

- Generic blockquote callouts using `> :information_source:` or `> :warning:`. Migrate these to `{% callout %}`.
- Old `.annotate`, `.handnote`, and `.margin-note` CSS utilities. The active annotation shortcode uses `.note`; true sidenotes use `.sidenote`.
- `statblock`. CSS comments used to mention it, but no shortcode implementation exists. Do not reference it unless a real implementation is added.
- `{% analysis %}` boxed comparison cards. Retired; use `{% callout %}` for boxed reasoning and a table for comparisons.

## Still Missing

- Source card shortcode for inline references that need richer metadata than frontmatter attribution.
- Pull quote primitive.

## Local inference model cards

The gallery at `/models/` and the inference guides share dated snapshots in
`utils/model-editions/`. Run `node utils/snapshot-models.mjs ../l3ms YYYY-MM-DD origin/main`
from the site root after fetching the public L3MS commit. Append a profile ID
to capture just one model. The script refuses to overwrite an existing date.
Review the pinned settings and benchmark links before committing the JSON.

Add new profiles to the local inference hub and the style map in
`src/_data/modelCards.js`. Use an existing provider SVG with a 24-unit viewBox.
Keep decode and context in the headline. The second row shows input speed,
VRAM and a profile-specific result. Record any extra measured result and its
source in the snapshot script for that edition. Older cards keep their URLs.

The daily **Check qualified model editions** workflow runs at 05:17 UTC.
It creates a review artifact for faster decode results on existing profiles
when L3MS records a passing `cardQualification` for the same profile signature
and speed. See L3MS Dashboard Development for the fields. To reproduce it
locally, fetch L3MS and run `node utils/snapshot-models.mjs ../l3ms --qualified origin/main`.
Review the benchmark and qualification links before committing the new JSON
in `utils/model-editions/`. The workflow never pushes or deploys.
