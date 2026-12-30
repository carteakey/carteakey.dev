// Build-time SVG charts for posts and pages ("ink and dots", docs/DESIGN_LANGUAGE.md).
//
//   {% chart { type: "line", data: rows, x: "month", y: "plays", kicker: "...", title: "..." } %}
//
// One accent for the point of the chart, grey ink for context, mono labels,
// Fraunces italic for annotations. Every mark also carries presentation
// attributes, so the SVG still reads in feed readers without the stylesheet;
// the .chart-* classes in tailwind.css override them on the site and switch
// the ink wobble and halftone fills (html[data-chart], see /lab/charts/).

const ACCENT = "#2323e6";
const INK = "#1c1917";
const DIM = "#78716c";
const RULE = "#d2cdc3";
const WIDE = 720;
const NARROW = 320;
let W = WIDE; // width of the drawing in progress; only responsive() changes it
const FONT_MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const FONT_NOTE = "Fraunces, Georgia, serif";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const r1 = (v) => Math.round(v * 10) / 10;

export function fmt(v, digits) {
  const n = num(v);
  if (digits !== undefined) return n.toFixed(digits);
  if (!Number.isInteger(n) && Math.abs(n) < 1) return n.toFixed(3);
  return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

function niceStep(span, count) {
  const raw = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}

function niceTicks(min, max, count = 4) {
  if (max <= min) max = min + 1;
  const step = niceStep(max - min, count);
  const start = Math.floor(min / step + 1e-9) * step;
  const ticks = [];
  for (let t = start; t < max + step * 0.999; t += step) {
    ticks.push(Number(t.toFixed(10)));
  }
  return ticks;
}

// Pattern + filter, once per chart (see SHARED_DEFS) or multiples panel. The
// repeated ids are harmless, and no chart depends on another being on the page.
const DEFS = `<defs><pattern id="cb-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.2" class="chart-dots-dot" fill="${ACCENT}"/></pattern><filter id="cb-ink" filterUnits="userSpaceOnUse" x="-50" y="-50" width="2000" height="2000"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="1" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter></defs>`;

// Accepts { data, x, y } (rows + keys) or { labels, values }.
function series(opts) {
  if (Array.isArray(opts.data)) {
    const xKey = opts.x || "label";
    const yKey = opts.y || "value";
    return {
      labels: opts.data.map((d) => String(d[xKey])),
      values: opts.data.map((d) => num(d[yKey])),
      counts: opts.count ? opts.data.map((d) => num(d[opts.count])) : null,
    };
  }
  return {
    labels: (opts.labels || []).map(String),
    values: (opts.values || []).map(num),
    counts: null,
  };
}

const tipText = (opts, label, value, count) =>
  `${label}: ${fmt(value, opts.digits)}${opts.unit ? ` ${opts.unit}` : ""}${
    count !== null && count !== undefined
      ? ` · ${fmt(count)} ${opts.countLabel || "rows"}`
      : ""
  }`;

// Year ticks for "YYYY-MM" labels spanning years, otherwise about `want` evenly spaced labels.
function xTickIndexes(labels, want = 7) {
  const years = new Set(labels.map((l) => l.slice(0, 4)));
  if (years.size > 1 && labels.every((l) => /^\d{4}-\d{2}$/.test(l))) {
    const jan = labels
      .map((l, i) => (l.endsWith("-01") || i === 0 ? i : -1))
      .filter((i) => i >= 0);
    const every = Math.ceil(jan.length / want);
    return jan
      .filter((_, k) => k % every === 0)
      .map((i) => ({ i, text: labels[i].slice(0, 4) }));
  }
  const every = Math.max(1, Math.ceil(labels.length / want));
  return labels
    .map((l, i) => ({ i, text: l }))
    .filter(({ i }) => i % every === 0);
}

// Annotation: an ink ring on the point, a leader, and an italic note.
function note(n, p, plot, placed) {
  const lines = String(n.text || "").split("\n");
  const small = W === NARROW;
  const dx = (n.dx ?? (p.x > W * 0.6 ? -64 : 48)) * (small ? 0.5 : 1);
  const dy = n.dy ?? (p.y < plot.t + 60 ? 44 : -36);
  const anchor = dx < 0 ? "end" : "start";
  // On the narrow drawing, keep the whole text inside the frame.
  const tw = small ? Math.max(...lines.map((l) => l.length)) * 6.6 : 0;
  const tx =
    anchor === "end"
      ? Math.min(W - 8, Math.max(8 + tw, p.x + dx))
      : Math.max(8, Math.min(W - 8 - tw, p.x + dx));
  const ty = p.y + dy;
  if (small) {
    // No room to dodge: when two notes collide, the first one listed wins.
    const x0 = anchor === "end" ? tx - tw : tx;
    const box = {
      x0,
      x1: x0 + tw,
      y0: ty - 14,
      y1: ty - 14 + lines.length * 16,
    };
    const clash = placed.some(
      (b) =>
        box.x0 < b.x1 + 6 &&
        box.x1 > b.x0 - 6 &&
        box.y0 < b.y1 &&
        box.y1 > b.y0,
    );
    if (clash) return "";
    placed.push(box);
  }
  const sx = tx + (anchor === "end" ? 3 : -3);
  const sy = dy < 0 ? ty + (lines.length - 1) * 16 + 6 : ty - 14;
  const len = Math.hypot(sx - p.x, sy - p.y) || 1;
  const ex = r1(p.x + ((sx - p.x) / len) * 10);
  const ey = r1(p.y + ((sy - p.y) / len) * 10);
  const tspans = lines
    .map(
      (l, k) =>
        `<tspan x="${r1(tx)}" dy="${k === 0 ? 0 : 16}">${esc(l)}</tspan>`,
    )
    .join("");
  return [
    `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="8" class="chart-ring chart-ink" fill="none" stroke="${ACCENT}" stroke-width="1.4"/>`,
    `<path d="M ${r1(sx)},${r1(sy)} Q ${r1(sx)},${ey} ${ex},${ey}" class="chart-leader chart-ink" fill="none" stroke="${INK}" stroke-width="1"/>`,
    `<text x="${r1(tx)}" y="${r1(ty)}" text-anchor="${anchor}" class="chart-note" fill="${INK}" font-family="${FONT_NOTE}" font-style="italic" font-size="13.5">${tspans}</text>`,
  ].join("");
}

function yAxis(ticks, y, plot, opts) {
  const unit = opts.unit
    ? `<text x="${plot.l - 8}" y="${plot.t - 10}" text-anchor="start" class="chart-text" fill="${DIM}" font-family="${FONT_MONO}" font-size="10">${esc(opts.unit)}</text>`
    : "";
  return (
    unit +
    ticks
      .map((t, k) => {
        const gy = r1(y(t));
        const base = k === 0;
        const lbl = fmt(t, opts.tickDigits);
        return [
          `<line x1="${plot.l}" y1="${gy}" x2="${W - plot.r}" y2="${gy}" class="${base ? "chart-axis" : "chart-grid"}" stroke="${base ? INK : RULE}" stroke-width="1"${base ? "" : ' stroke-dasharray="2 4"'}/>`,
          `<text x="${plot.l - 8}" y="${gy + 3.5}" text-anchor="end" class="chart-text" fill="${DIM}" font-family="${FONT_MONO}" font-size="10">${esc(lbl)}</text>`,
        ].join("");
      })
      .join("")
  );
}

function refLine(opts, y, plot) {
  if (!opts.ref) return "";
  const gy = r1(y(num(opts.ref.value)));
  const [lx, ly, side] =
    W === NARROW
      ? [W - plot.r, plot.t - 10, "end"]
      : [plot.l + 6, gy - 5, "start"];
  return `<line x1="${plot.l}" y1="${gy}" x2="${W - plot.r}" y2="${gy}" class="chart-ref" stroke="${INK}" stroke-width="1" stroke-dasharray="2 3"/><text x="${lx}" y="${ly}" text-anchor="${side}" class="chart-ref-label" fill="${DIM}" font-family="${FONT_MONO}" font-size="10">${W === NARROW ? "┄ " : ""}${esc(opts.ref.label || fmt(opts.ref.value))}</text>`;
}

// Every wide chart is drawn twice, once per width, and a container query on
// .chart-plot shows the one that fits. The narrow drawing carries
// display="none", so a feed reader without the stylesheet shows only the wide one.
// The pattern and filter sit in their own empty svg: a browser ignores them
// inside a drawing that is display: none.
const SHARED_DEFS = `<svg xmlns="http://www.w3.org/2000/svg" class="chart-defs" width="0" height="0" aria-hidden="true">${DEFS}</svg>`;

function responsive(draw, drawNarrow = draw) {
  const wide = draw(false);
  W = NARROW;
  try {
    return `<div class="chart-plot">${SHARED_DEFS}${wide}${drawNarrow(true)}</div>`;
  } finally {
    W = WIDE;
  }
}
const sizeAttrs = (cls) =>
  W === NARROW
    ? `class="${cls} chart-narrow" display="none"`
    : `class="${cls} chart-wide"`;

const svgOpen = (h, label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" ${sizeAttrs("chart-svg")} role="img" aria-label="${esc(label)}">`;

// Left margin that fits the widest y label on the narrow drawing.
const tickPad = (ticks, opts) =>
  Math.max(...ticks.map((t) => fmt(t, opts.tickDigits).length)) * 6 + 12;

function figure(opts, inner, table) {
  const meta = [
    opts.source && `Source: ${esc(opts.source)}`,
    opts.n !== undefined && `n = ${fmt(opts.n)}`,
    opts.range && esc(opts.range),
  ].filter(Boolean);
  const head =
    opts.kicker || opts.title || opts.badge
      ? `<div class="data-card-head"><div>${opts.kicker ? `<p class="data-card-kicker">${opts.kicker}</p>` : ""}${opts.title ? `<h3 class="data-card-title">${opts.title}</h3>` : ""}</div>${opts.badge ? `<span class="data-card-badge">${opts.badge}</span>` : ""}</div>`
      : "";
  const foot =
    opts.caption || meta.length
      ? `<figcaption class="data-card-foot">${opts.caption ? `<span class="chart-caption">${opts.caption}</span>` : ""}${meta.length ? `<span class="chart-meta">${meta.join(" · ")}</span>` : ""}</figcaption>`
      : "";
  let details = "";
  if (opts.table !== false && (table || opts.query)) {
    const rows = table
      ? `<div class="chart-table-wrap"><table class="chart-table"><thead><tr>${table.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
      : "";
    const query = opts.query
      ? `<pre class="chart-query"><code>${esc(opts.query)}</code></pre>`
      : "";
    details = `<details class="chart-data"><summary>${opts.query ? "Data and query" : "Data"}</summary>${query}${rows}</details>`;
  }
  return `<figure class="data-card chart-card not-prose">${head}${inner}${foot}${details}</figure>`;
}

const seriesTable = (opts, labels, values, counts) => ({
  head: [
    opts.xLabel || "",
    opts.yLabel || opts.unit || "value",
    ...(counts ? [opts.countLabel || "rows"] : []),
  ],
  rows: labels.map((l, i) => [
    l,
    fmt(values[i], opts.digits),
    ...(counts ? [fmt(counts[i])] : []),
  ]),
});

function line(opts) {
  const { labels, values, counts } = series(opts);
  if (!values.length) return "";
  const H = opts.height || 240;
  const dataMin = Math.min(...values);
  const dataMax = Math.max(...values);
  const yMin = opts.yMin ?? (dataMin >= 0 ? 0 : dataMin);
  const ticks = niceTicks(yMin, opts.yMax ?? dataMax, opts.yTicks || 4);
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const n = values.length;
  const draw = (narrow) => {
    const plot = narrow
      ? { l: tickPad(ticks, opts), r: 12, t: 22, b: 30 }
      : { l: 52, r: 20, t: 22, b: 30 };
    const pw = W - plot.l - plot.r;
    const ph = H - plot.t - plot.b;
    const x = (i) => plot.l + (n > 1 ? (i / (n - 1)) * pw : pw / 2);
    const y = (v) => plot.t + ph - ((v - lo) / (hi - lo)) * ph;
    const pts = values.map((v, i) => ({ x: x(i), y: y(v) }));
    const path = (from, to) =>
      pts
        .slice(from, to + 1)
        .map((p, k) => `${k ? "L" : "M"} ${r1(p.x)},${r1(p.y)}`)
        .join(" ");

    let hl = null;
    if (Array.isArray(opts.highlight)) {
      const a = labels.indexOf(String(opts.highlight[0]));
      const b = labels.indexOf(String(opts.highlight[1] ?? labels[n - 1]));
      if (a >= 0 && b >= a) hl = [a, b];
    }
    const [a, b] = hl || [0, n - 1];
    const base = r1(y(lo));
    const area =
      opts.area && lo === 0
        ? `<path d="${path(a, b)} L ${r1(pts[b].x)},${base} L ${r1(pts[a].x)},${base} Z" class="chart-area" fill="${ACCENT}" fill-opacity="0.14"/>`
        : "";
    const ctx = hl
      ? `<path d="${path(0, n - 1)}" class="chart-line-ctx" fill="none" stroke="${DIM}" stroke-width="1.5"/>`
      : "";
    const main = `<path d="${path(a, b)}" class="chart-line" fill="none" stroke="${ACCENT}" stroke-width="2.25" stroke-linejoin="round"/>`;

    const marks = (opts.mark ?? [labels[n - 1]])
      .map((l) => labels.indexOf(String(l)))
      .filter((i) => i >= 0)
      .map(
        (i) =>
          `<circle cx="${r1(pts[i].x)}" cy="${r1(pts[i].y)}" r="3.5" class="chart-dot-hl" fill="${ACCENT}"/><text x="${r1(pts[i].x + (i === n - 1 ? -6 : 0))}" y="${r1(pts[i].y - 9)}" text-anchor="${i === n - 1 ? "end" : "middle"}" class="chart-val" fill="${INK}" font-family="${FONT_MONO}" font-size="11" font-weight="700">${fmt(values[i], opts.digits)}</text>`,
      )
      .join("");

    const xt = xTickIndexes(
      labels,
      narrow ? Math.min(4, opts.xTicks || 4) : opts.xTicks,
    )
      .map(
        ({ i, text }) =>
          `<text x="${r1(x(i))}" y="${H - 10}" text-anchor="${narrow && x(i) + text.length * 3 > W ? "end" : "middle"}" class="chart-text" fill="${DIM}" font-family="${FONT_MONO}" font-size="10">${esc(text)}</text>`,
      )
      .join("");

    const band = n > 1 ? pw / (n - 1) : pw;
    // Hover targets are no use on a phone, so the narrow drawing leaves them out.
    const hits = (narrow ? [] : pts)
      .map(
        (p, i) =>
          `<g class="chart-hit"><rect x="${r1(p.x - band / 2)}" y="${plot.t}" width="${r1(band)}" height="${ph}" fill="transparent"/><line x1="${r1(p.x)}" y1="${plot.t}" x2="${r1(p.x)}" y2="${base}" class="chart-cross" opacity="0"/><circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="4" class="chart-hover-dot" opacity="0"/><title>${esc(tipText(opts, labels[i], values[i], counts && counts[i]))}</title></g>`,
      )
      .join("");

    const placed = [];
    const notes = (opts.notes || [])
      .map((nt) => {
        const i = labels.indexOf(String(nt.at));
        return i >= 0 ? note(nt, pts[i], plot, placed) : "";
      })
      .join("");

    return `${svgOpen(H, opts.title || opts.kicker || "Line chart")}${yAxis(ticks, y, plot, opts)}${refLine(opts, y, plot)}${area}${ctx}${main}${marks}${xt}${hits}${notes}</svg>`;
  };
  return figure(
    opts,
    responsive(draw),
    seriesTable(opts, labels, values, counts),
  );
}

function bars(opts) {
  const { labels, values, counts } = series(opts);
  if (!values.length) return "";
  const H = opts.height || 220;
  const ticks = niceTicks(
    0,
    opts.yMax ?? Math.max(...values),
    opts.yTicks || 4,
  );
  const hi = ticks[ticks.length - 1];
  const n = values.length;
  const draw = (narrow) => {
    // Short category lists wrap long labels; long scales skip some when narrow.
    const room = (W - 60) / n / 6 - 1; // characters per slot
    const words = (l) => {
      if (n > 8) return [l];
      const out = [];
      for (const w of l.split(" ")) {
        const joined = `${out[out.length - 1]} ${w}`;
        if (out.length && joined.length <= room) out[out.length - 1] = joined;
        else out.push(w);
      }
      return out;
    };
    const deep = Math.max(...labels.map((l) => words(l).length)) - 1;
    const share = narrow && opts.labelAll && opts.total;
    const plot = narrow
      ? {
          l: tickPad(ticks, opts),
          r: 12,
          t: share ? 36 : 22,
          b: 30 + deep * 12,
        }
      : { l: 52, r: 20, t: 22, b: 30 + deep * 12 };
    const pw = W - plot.l - plot.r;
    const ph = H - plot.t - plot.b;
    const band = pw / n;
    const bw = Math.max(1, band * (opts.barWidth || 0.68));
    const y = (v) => plot.t + ph - (v / hi) * ph;
    const cx = (i) => plot.l + band * i + band / 2;
    const maxI = values.indexOf(Math.max(...values));
    const hlSet = new Set(
      (opts.highlight === undefined ? [] : [].concat(opts.highlight)).map(
        (h) => (h === "max" ? labels[maxI] : String(h)),
      ),
    );
    const any = hlSet.size > 0;
    const widest = Math.max(...labels.map((l) => l.length)) * 6 + 6;
    const labelEvery = Math.max(
      1,
      Math.ceil(n / (opts.xTicks || 16)),
      narrow && n > 8 ? Math.ceil(widest / band) : 1,
    );

    const pct = (v) => `${fmt((v * 100) / opts.total, 0)}%`;
    const body = values
      .map((v, i) => {
        const on = !any || hlSet.has(labels[i]);
        const top = r1(y(v));
        const bar = `<rect x="${r1(cx(i) - bw / 2)}" y="${top}" width="${r1(bw)}" height="${r1(y(0) - top)}" class="${on ? "chart-bar" : "chart-bar-ctx"}" fill="${on ? ACCENT : DIM}"${on ? "" : ' fill-opacity="0.35"'}/>`;
        const val =
          opts.labelAll || (any && on)
            ? `<text x="${r1(cx(i))}" y="${top - 6}" text-anchor="middle" class="chart-val" fill="${INK}" font-family="${FONT_MONO}" font-size="11" font-weight="700">${share ? `<tspan x="${r1(cx(i))}" dy="-13">${fmt(v, opts.digits)}</tspan><tspan x="${r1(cx(i))}" dy="13" font-weight="400">${pct(v)}</tspan>` : `${fmt(v, opts.digits)}${opts.total ? ` · ${pct(v)}` : ""}`}</text>`
            : "";
        const xl =
          i % labelEvery === 0
            ? `<text x="${r1(cx(i))}" y="${H - 10 - deep * 12}" text-anchor="middle" class="chart-text" fill="${DIM}" font-family="${FONT_MONO}" font-size="10">${words(
                labels[i],
              )
                .map((w, k) =>
                  k
                    ? `<tspan x="${r1(cx(i))}" dy="12">${esc(w)}</tspan>`
                    : esc(w),
                )
                .join("")}</text>`
            : "";
        const hit = narrow
          ? ""
          : `<g class="chart-hit"><rect x="${r1(cx(i) - band / 2)}" y="${plot.t}" width="${r1(band)}" height="${ph}" fill="transparent"/><title>${esc(tipText(opts, labels[i], v, counts && counts[i]))}</title></g>`;
        return bar + val + xl + hit;
      })
      .join("");

    const placed = [];
    const notes = (opts.notes || [])
      .map((nt) => {
        const i = labels.indexOf(String(nt.at));
        return i >= 0
          ? note(nt, { x: cx(i), y: y(values[i]) }, plot, placed)
          : "";
      })
      .join("");

    return `${svgOpen(H, opts.title || opts.kicker || "Bar chart")}${yAxis(ticks, y, plot, opts)}${body}${refLine(opts, y, plot)}${notes}</svg>`;
  };
  return figure(
    opts,
    responsive(draw),
    seriesTable(opts, labels, values, counts),
  );
}

// Measured steps in sequence: few points, every value labelled.
function steps(opts) {
  const raw = Array.isArray(opts.points) ? opts.points : [];
  if (!raw.length) return "";
  const unit = opts.unit ?? "t/s";
  const vals = raw.map((p) => num(p.val));
  const maxY = num(opts.maxY) || Math.ceil(Math.max(...vals) / 5) * 5 || 25;
  const minY = num(opts.minY);
  const H = 290;
  const plot = { l: 60, r: 40, t: 45, b: 55 };
  const n = raw.length;
  // Up to 12 points: past eight, use the full width and smaller second lines.
  const dense = n > 8;
  const [x0, x1] = dense ? [88, 690] : [100, 640];
  const x = (i) => (n > 1 ? x0 + (i / (n - 1)) * (x1 - x0) : W / 2);
  const lines = (p) => String(p.lbl || "").split("\n");
  const extra = (Math.max(...raw.map((p) => lines(p).length)) - 1) * 13;
  const y = (v) => 235 - ((v - minY) / (maxY - minY)) * 190;
  const step = Math.max(1, Math.round((maxY - minY) / 5));
  const ticks = [];
  for (let g = minY; g <= maxY; g += step) ticks.push(g);
  const pts = raw.map((p, i) => ({ ...p, x: x(i), y: y(num(p.val)) }));
  const path = pts
    .map((p, i) => `${i ? "L" : "M"} ${r1(p.x)},${r1(p.y)}`)
    .join(" ");
  const dots = pts
    .map((p, i) => {
      // A steep climb to the next point would run through a centred label.
      const steep = i < n - 1 && p.y - pts[i + 1].y > 40;
      const hl = Boolean(p.highlight);
      return `<circle cx="${r1(p.x)}" cy="${r1(p.y)}" r="${hl ? 6 : 5}" class="${hl ? "chart-dot-hl" : "chart-dot"}" fill="${hl ? ACCENT : "#fbfaf6"}" stroke="${hl ? "#fbfaf6" : ACCENT}" stroke-width="2"/><text x="${r1(p.x + (steep ? 4 : 0))}" y="${r1(p.y - 12)}" text-anchor="${steep ? "end" : "middle"}" class="${hl ? "chart-val-hl" : "chart-val"}" fill="${hl ? ACCENT : INK}" font-family="${FONT_MONO}" font-size="12" font-weight="700">${esc(p.val)}</text><text x="${r1(p.x)}" y="255" text-anchor="middle" class="chart-lbl" fill="${INK}" font-size="11">${
        lines(p).length > 1
          ? lines(p)
              .map(
                (l, k) =>
                  `<tspan x="${r1(p.x)}" dy="${k ? 13 : 0}">${esc(l)}</tspan>`,
              )
              .join("")
          : esc(p.lbl || "")
      }</text><text x="${r1(p.x)}" y="${270 + extra}" text-anchor="middle" class="chart-text${dense ? " chart-text-sm" : ""}" fill="${DIM}" font-family="${FONT_MONO}" font-size="${dense ? 8.5 : 10}">${esc(p.sub || "")}</text>`;
    })
    .join("");
  const placed = [];
  const notes = (opts.notes || [])
    .map((nt) => {
      const i = raw.findIndex((p) => String(p.lbl) === String(nt.at));
      return i >= 0 ? note(nt, pts[i], plot, placed) : "";
    })
    .join("");
  const wide = () =>
    `${svgOpen(H + 20 + extra, opts.title || "Progression chart")}${yAxis(ticks, y, { ...plot, l: 60 }, { unit })}<path d="${path}" class="chart-line" fill="none" stroke="${ACCENT}" stroke-width="2.5" stroke-linejoin="round"/>${dots}${notes}</svg>`;
  // Narrow: one row per step, because the labels cannot sit side by side.
  const anyHl = raw.some((p) => p.highlight);
  const top = Math.max(...vals);
  const rows = () =>
    `${svgOpen(n * 36, opts.title || "Progression chart")}${raw
      .map((p, i) => {
        const on = !anyHl || Boolean(p.highlight);
        const gy = i * 36 + 24;
        return `<text x="0" y="${gy - 8}" class="chart-lbl" fill="${INK}" font-size="11">${esc(lines(p).join(" "))}<tspan dx="7" class="chart-text" fill="${DIM}" font-family="${FONT_MONO}" font-size="10">${esc(p.sub || "")}</tspan></text><text x="${W}" y="${gy - 8}" text-anchor="end" class="${p.highlight ? "chart-val-hl" : "chart-val"}" fill="${p.highlight ? ACCENT : INK}" font-family="${FONT_MONO}" font-size="12" font-weight="700">${esc(p.val)}<tspan dx="4" class="chart-text" fill="${DIM}" font-size="10" font-weight="400">${esc(unit)}</tspan></text><line x1="0" y1="${gy}" x2="${W}" y2="${gy}" class="chart-grid" stroke="${RULE}" stroke-width="1"/><rect x="0" y="${gy - 1.5}" width="${r1(Math.max(1, (num(p.val) / top) * W))}" height="3" class="${on ? "chart-bar" : "chart-bar-ctx"}" fill="${on ? ACCENT : DIM}"/>`;
      })
      .join("")}</svg>`;
  const table = {
    head: ["", unit],
    rows: raw.map((p) => [
      [String(p.lbl || "").replaceAll("\n", " "), p.sub]
        .filter(Boolean)
        .join(" · "),
      String(p.val),
    ]),
  };
  return figure(opts, responsive(wide, rows), table);
}

// Ranked rows: HTML so long labels wrap; a hairline rail with an accent bar.
function rank(opts) {
  const xKey = opts.x || "label";
  const yKey = opts.y || "value";
  const items = (opts.data || []).slice(0, opts.limit || 10);
  if (!items.length) return "";
  const top = (d) => Math.max(num(d[yKey]), opts.high ? num(d[opts.high]) : 0);
  const max = Math.max(...items.map(top));
  // Row indexes or labels, like the other types.
  const want = [].concat(opts.highlight ?? [0]);
  const hl = new Set(
    want.map((h) =>
      typeof h === "number"
        ? h
        : items.findIndex((d) => String(d[xKey]) === String(h)),
    ),
  );
  const rows = items
    .map((d, i) => {
      const v = num(d[yKey]);
      const w = max ? r1((v / max) * 100) : 0;
      const hi = top(d); // optional range: solid to the low end, thin to the high
      const range =
        hi > v
          ? `<line x1="${w}" y1="3" x2="${r1((hi / max) * 100)}" y2="3" class="chart-rank-range" stroke="${hl.has(i) ? ACCENT : DIM}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`
          : "";
      const pct = opts.total ? ` · ${fmt((v * 100) / opts.total, 1)}%` : "";
      const sub =
        opts.sub && d[opts.sub]
          ? `<span class="chart-rank-sub">${esc(d[opts.sub])}</span>`
          : "";
      return `<li class="chart-rank-row${hl.has(i) ? " is-hl" : ""}"><span class="chart-rank-n">${i + 1}</span><span class="chart-rank-label">${esc(d[xKey])}${sub}</span><span class="chart-rank-val">${fmt(v, opts.digits)}${hi > v ? `–${fmt(hi, opts.digits)}` : ""}${opts.unit ? ` ${esc(opts.unit)}` : ""}${pct}</span><svg class="chart-rank-track" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="3" x2="100" y2="3" class="chart-rank-rail" stroke="${RULE}" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="0" y1="3" x2="${w}" y2="3" class="chart-rank-bar" stroke="${hl.has(i) ? ACCENT : DIM}" stroke-width="3" vector-effect="non-scaling-stroke"/>${range}</svg></li>`;
    })
    .join("");
  return figure(opts, `<ol class="chart-rank">${rows}</ol>`, null);
}

// Two measured axes. Unlike `line`, x is a number and keeps its real spacing.
//   data + x + y (+ label), or series: [{ label, points: [[x, y, "label"]], line, highlight }]
// `highlight` (labels) picks the accent; with none set, everything is the point.
function scatter(opts) {
  const want = new Set([].concat(opts.highlight ?? []).map(String));
  const list = (
    opts.series || [
      {
        points: (opts.data || []).map((d) => [
          d[opts.x || "x"],
          d[opts.y || "y"],
          opts.label ? d[opts.label] : "",
        ]),
      },
    ]
  ).map((s) => ({
    ...s,
    points: s.points.map(([px, py, label]) => ({
      vx: num(px),
      vy: num(py),
      label: label || "",
    })),
  }));
  const all = list.flatMap((s) => s.points);
  if (!all.length) return "";
  const any = want.size > 0 || list.some((s) => s.highlight);
  const isOn = (s, p) =>
    !any || Boolean(s.highlight) || want.has(s.label) || want.has(p.label);

  const H = opts.height || 300;
  const xs = all.map((p) => p.vx);
  const ys = all.map((p) => p.vy);
  if (opts.log && Math.min(...xs, opts.xMin ?? Infinity) <= 0)
    throw new Error("chart: a log scatter needs x values above 0");
  const yt = niceTicks(
    opts.yMin ?? Math.min(0, ...ys),
    opts.yMax ?? Math.max(...ys),
    opts.yTicks || 4,
  );
  const draw = (narrow) => {
    const plot = narrow
      ? { l: tickPad(yt, opts), r: 12, t: 26, b: 44 }
      : { l: 52, r: 20, t: 26, b: 44 };
    const ylo = yt[0];
    const yhi = yt[yt.length - 1];
    const auto = niceTicks(
      opts.xMin ?? Math.min(0, ...xs),
      opts.xMax ?? Math.max(...xs),
      narrow ? 4 : 7,
    );
    const xlo = opts.log
      ? (opts.xMin ?? Math.min(...xs) / 1.25)
      : (opts.xMin ?? auto[0]);
    const xhi = opts.log
      ? (opts.xMax ?? Math.max(...xs) * 1.25)
      : (opts.xMax ?? auto[auto.length - 1]);
    const logTicks = () => {
      const out = [];
      for (let e = Math.floor(Math.log10(xlo)); e <= Math.log10(xhi); e++)
        for (const m of [1, 2, 5]) out.push(m * 10 ** e);
      return out;
    };
    const xt = (opts.xTicks || (opts.log ? logTicks() : auto)).filter(
      (t) => t >= xlo && t <= xhi,
    );
    const f = opts.log ? Math.log10 : (v) => v;
    const x = (v) =>
      plot.l + ((f(v) - f(xlo)) / (f(xhi) - f(xlo))) * (W - plot.l - plot.r);
    const y = (v) =>
      H - plot.b - ((v - ylo) / (yhi - ylo)) * (H - plot.t - plot.b);

    const grid = xt
      .map(
        (t) =>
          `<line x1="${r1(x(t))}" y1="${plot.t}" x2="${r1(x(t))}" y2="${H - plot.b}" class="chart-grid" stroke="${RULE}" stroke-width="1" stroke-dasharray="2 4"/><text x="${r1(x(t))}" y="${H - plot.b + 16}" text-anchor="middle" class="chart-text" fill="${DIM}" font-family="${FONT_MONO}" font-size="10">${esc(fmt(t))}</text>`,
      )
      .join("");
    const axisName = opts.xLabel
      ? `<text x="${W - plot.r}" y="${H - 8}" text-anchor="end" class="chart-text" fill="${DIM}" font-family="${FONT_MONO}" font-size="10">${esc(opts.xLabel)}${opts.log ? " (log scale)" : ""}</text>`
      : "";

    // Context first, so the accent is never drawn over.
    const layers = ["", ""];
    for (const s of list) {
      const on = !any || Boolean(s.highlight) || want.has(s.label);
      if (s.line && s.points.length > 1) {
        const d = s.points
          .map((p, i) => `${i ? "L" : "M"} ${r1(x(p.vx))},${r1(y(p.vy))}`)
          .join(" ");
        layers[on ? 1 : 0] +=
          `<path d="${d}" class="${on ? "chart-line" : "chart-line-ctx"}" fill="none" stroke="${on ? ACCENT : DIM}" stroke-width="${on ? 2.25 : 1.5}" stroke-linejoin="round"/>`;
      }
      for (const p of s.points) {
        const pOn = isOn(s, p);
        const cx = r1(x(p.vx));
        const cy = r1(y(p.vy));
        const tw = p.label.length * 6.2 + 9;
        const left = narrow ? cx + tw > W && cx - tw > plot.l : cx > W * 0.72;
        const text = p.label
          ? `<text x="${r1(cx + (left ? -9 : 9))}" y="${r1(cy + 4)}" text-anchor="${left ? "end" : "start"}" class="chart-lbl" fill="${INK}" font-size="11">${esc(p.label)}</text>`
          : "";
        const name = [s.label, p.label].filter(Boolean).join(" · ");
        const tip = `${name ? `${name}: ` : ""}${fmt(p.vy, opts.digits)}${opts.unit ? ` ${opts.unit}` : ""} at ${fmt(p.vx)}${opts.xUnit ? ` ${opts.xUnit}` : ""}`;
        layers[pOn ? 1 : 0] +=
          `<g><circle cx="${cx}" cy="${cy}" r="4.5" class="${pOn ? "chart-dot-hl" : "chart-dot-ctx"}" fill="${pOn ? ACCENT : DIM}"/>${text}<title>${esc(tip)}</title></g>`;
      }
    }
    const placed = [];
    const notes = (opts.notes || [])
      .map((nt) =>
        note(nt, { x: x(num(nt.at[0])), y: y(num(nt.at[1])) }, plot, placed),
      )
      .join("");
    return `${svgOpen(H, opts.title || opts.kicker || "Scatter chart")}${yAxis(yt, y, plot, opts)}${grid}${axisName}${refLine(opts, y, plot)}${layers.join("")}${notes}</svg>`;
  };
  const table = {
    head: ["", opts.xLabel || "x", opts.yLabel || opts.unit || "y"],
    rows: list.flatMap((s) =>
      s.points.map((p) => [
        [s.label, p.label].filter(Boolean).join(" · "),
        fmt(p.vx),
        fmt(p.vy, opts.digits),
      ]),
    ),
  };
  return figure(opts, responsive(draw), table);
}

// Weekday x hour grid. Default: halftone dots sized by value (area ∝ value).
// html[data-chart=plain|ink] swaps to square cells stepped by opacity.
function heatmap(opts) {
  const matrix = opts.matrix || [];
  if (!matrix.length) return "";
  const rows = opts.rows || ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const cols =
    opts.cols || Array.from({ length: matrix[0].length }, (_, i) => String(i));
  const unit = opts.unit || "";
  const max = Math.max(...matrix.flat().map(num), 0);
  const steps = [0.16, 0.34, 0.54, 0.76, 1];
  // Fewer columns (e.g. Jan-Dec): spread horizontally across a wider viewBox
  // so labels and dots stay proportional without leaving half the card empty.
  const sparse = cols.length <= 16;
  const draw = (narrow) => {
    const left = narrow ? 32 : sparse ? 44 : 30;
    const top = sparse ? 18 : 14;
    const colPitch = sparse
      ? Math.max(18, Math.floor(((narrow ? W : 560) - left - 4) / cols.length))
      : 14;
    const rowPitch = sparse ? 22 : 14;
    const cell = sparse ? 16 : 12;
    const fontSize = sparse || narrow ? 9 : 7;
    const vw = left + cols.length * colPitch + (sparse ? 4 : 2);
    const vh = top + matrix.length * rowPitch + (sparse ? 4 : 2);
    let body = "";
    cols.forEach((c, ci) => {
      if (ci % (opts.colEvery || 3) === 0)
        body += `<text class="dot-grid-label" x="${left + ci * colPitch + colPitch / 2}" y="${sparse ? 11 : 9}" text-anchor="middle" fill="${DIM}" font-family="${FONT_MONO}" font-size="${fontSize}">${esc(c)}</text>`;
    });
    matrix.forEach((row, ri) => {
      body += `<text class="dot-grid-label" x="0" y="${top + ri * rowPitch + rowPitch / 2 + (sparse ? 3.5 : 3)}" fill="${DIM}" font-family="${FONT_MONO}" font-size="${fontSize}">${esc(rows[ri])}</text>`;
      row.forEach((raw, ci) => {
        const v = num(raw);
        const cx = left + ci * colPitch + colPitch / 2;
        const cy = top + ri * rowPitch + rowPitch / 2;
        const x = cx - cell / 2;
        const y = cy - cell / 2;
        const tip = narrow
          ? ""
          : `<title>${esc(`${rows[ri]} ${cols[ci]}${opts.colSuffix ?? ":00"}: ${fmt(v)}${unit ? ` ${unit}` : ""}`)}</title>`;
        if (v > 0 && max > 0) {
          const step = Math.floor(Math.sqrt(v / max) * 4.999);
          const r = r1(
            Math.max(sparse ? 1.2 : 0.9, Math.sqrt(v / max) * (cell / 2)),
          );
          body += `<g><rect x="${x}" y="${y}" width="${cell}" height="${cell}" class="heat-cell chart-heat-sq" fill="${ACCENT}" fill-opacity="${steps[step]}" display="none"/><circle cx="${cx}" cy="${cy}" r="${r}" class="chart-heat-dot" fill="${ACCENT}"/>${tip}</g>`;
        } else {
          body += `<g><rect x="${x + 0.25}" y="${y + 0.25}" width="${cell - 0.5}" height="${cell - 0.5}" class="heat-cell-empty chart-heat-sq" display="none"/><circle cx="${cx}" cy="${cy}" r="${sparse ? 0.9 : 0.6}" class="chart-heat-zero" fill="${RULE}"/>${tip}</g>`;
        }
      });
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" ${sizeAttrs("dot-grid dot-grid-heatmap")} viewBox="0 0 ${vw} ${vh}" role="img" aria-label="${esc(opts.title || "Heatmap")}">${body}</svg>`;
  };
  const legendSq = steps
    .map(
      (o) =>
        `<svg viewBox="0 0 10 10" width="10" height="10" class="chart-heat-sq-key" display="none"><rect width="10" height="10" class="heat-cell" fill="${ACCENT}" fill-opacity="${o}"/></svg>`,
    )
    .join("");
  const legendDot = steps
    .map(
      (o) =>
        `<svg viewBox="0 0 10 10" width="10" height="10" class="chart-heat-dot-key"><circle cx="5" cy="5" r="${r1(Math.sqrt(o) * 5)}" class="chart-heat-dot" fill="${ACCENT}"/></svg>`,
    )
    .join("");
  const svg = `${responsive(draw)}<p class="heat-legend" aria-hidden="true">Fewer ${legendSq}${legendDot} More</p>`;
  const table = {
    head: ["", ...cols],
    rows: matrix.map((row, ri) => [rows[ri], ...row.map((v) => fmt(v))]),
  };
  return figure(opts, svg, table);
}

// Unit chart: 100 dots, one per percent.
function waffle(opts) {
  const pct = Math.max(0, Math.min(100, num(opts.value)));
  const filled = Math.round(pct);
  let dots = "";
  for (let k = 0; k < 100; k++) {
    const cx = 6 + (k % 10) * 12;
    const cy = 6 + Math.floor(k / 10) * 12;
    dots +=
      k < filled
        ? `<circle cx="${cx}" cy="${cy}" r="4.2" class="chart-waffle-on" fill="${ACCENT}"/>`
        : `<circle cx="${cx}" cy="${cy}" r="3.6" class="chart-waffle-off" fill="none" stroke="${RULE}" stroke-width="1"/>`;
  }
  const inner = `<div class="chart-waffle"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="chart-waffle-svg" role="img" aria-label="${esc(`${fmt(pct, 1)}% ${opts.label || ""}`)}">${dots}</svg><div class="chart-waffle-text"><p class="chart-waffle-num">${fmt(pct, opts.digits ?? 1)}%</p>${opts.label ? `<p class="chart-waffle-label">${opts.label}</p>` : ""}</div></div>`;
  return figure(opts, inner, null);
}

// Small multiples: one accent panel per series on a shared y scale.
function multiples(opts) {
  const all = (opts.labels || []).map(String);
  const from = opts.start ? Math.max(0, all.indexOf(String(opts.start))) : 0;
  const labels = all.slice(from);
  // Accepts { label, values } or the exporter's { artist, data }; "Other" is dropped.
  const list = (opts.series || [])
    .map((s) => ({
      label: s.label ?? s.artist,
      values: (s.values ?? s.data ?? []).slice(from),
    }))
    .filter((s) => s.label !== "Other")
    .slice(0, opts.limit || 9);
  if (!list.length) return "";
  const yMax = opts.yMax ?? Math.max(...list.flatMap((s) => s.values.map(num)));
  const PW = 220;
  const PH = 72;
  const pad = { l: 4, r: 4, t: 6, b: 4 };
  const panels = list
    .map((s) => {
      const v = s.values.map(num);
      const n = v.length;
      const x = (i) =>
        pad.l + (n > 1 ? (i / (n - 1)) * (PW - pad.l - pad.r) : 0);
      const y = (val) => pad.t + (PH - pad.t - pad.b) * (1 - val / yMax);
      const d = v
        .map((val, i) => `${i ? "L" : "M"} ${r1(x(i))},${r1(y(val))}`)
        .join(" ");
      const peak = v.indexOf(Math.max(...v));
      const base = PH - pad.b;
      const hits = v
        .map(
          (val, i) =>
            `<g class="chart-hit"><rect x="${r1(x(i) - PW / n / 2)}" y="0" width="${r1(PW / n)}" height="${PH}" fill="transparent"/><title>${esc(`${s.label} · ${labels[i]}: ${fmt(val, opts.digits)}${opts.unit || ""}`)}</title></g>`,
        )
        .join("");
      return `<div class="chart-mult-panel"><p class="chart-mult-title">${esc(s.label)}</p><p class="chart-mult-peak">peak ${fmt(v[peak], opts.digits)}${esc(opts.unit || "")} · ${esc(labels[peak] || "")}</p><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" class="chart-mult-svg" role="img" aria-label="${esc(s.label)}">${DEFS}<line x1="0" y1="${base}" x2="${PW}" y2="${base}" class="chart-axis" stroke="${INK}" stroke-width="1"/><path d="${d} L ${r1(x(n - 1))},${base} L ${r1(x(0))},${base} Z" class="chart-area" fill="${ACCENT}" fill-opacity="0.14"/><path d="${d}" class="chart-line" fill="none" stroke="${ACCENT}" stroke-width="1.75"/>${hits}</svg></div>`;
    })
    .join("");
  const axis = labels.length
    ? `<p class="chart-mult-axis"><span>${esc(labels[0])}</span><span>shared scale, 0–${fmt(yMax, opts.digits)}${esc(opts.unit || "")}</span><span>${esc(labels[labels.length - 1])}</span></p>`
    : "";
  const table = {
    head: ["", ...labels],
    rows: list.map((s) => [
      s.label,
      ...s.values.map((v) => fmt(v, opts.digits)),
    ]),
  };
  return figure(
    opts,
    `<div class="chart-multiples">${panels}</div>${axis}`,
    table,
  );
}

// Inline sparkline for stat tiles; no figure chrome.
function spark(opts) {
  const { values } = series(opts);
  if (values.length < 2) return "";
  const SW = 120;
  const SH = 28;
  const max = Math.max(...values);
  const min = opts.yMin ?? 0;
  const x = (i) => 2 + (i / (values.length - 1)) * (SW - 6);
  const y = (v) => 3 + (SH - 6) * (1 - (v - min) / (max - min || 1));
  const d = values
    .map((v, i) => `${i ? "L" : "M"} ${r1(x(i))},${r1(y(v))}`)
    .join(" ");
  const last = values.length - 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}" class="chart-spark" aria-hidden="true"><path d="${d}" class="chart-line" fill="none" stroke="${ACCENT}" stroke-width="1.5"/><circle cx="${r1(x(last))}" cy="${r1(y(values[last]))}" r="2.2" class="chart-dot-hl" fill="${ACCENT}"/></svg>`;
}

const TYPES = {
  line,
  scatter,
  bars,
  steps,
  rank,
  heatmap,
  waffle,
  multiples,
  spark,
};

export function chart(opts = {}) {
  const render = TYPES[opts.type || "line"];
  if (!render) throw new Error(`chart: unknown type "${opts.type}"`);
  return render(opts);
}

export const chartTypes = Object.keys(TYPES);
