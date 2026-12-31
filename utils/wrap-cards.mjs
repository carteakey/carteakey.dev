// Year-in-review "wrap" cards for posts, drawn at build time as SVG.
//
//   {% wrap_card "2026", "commits" %}                       the card on its own
//   {% wrap "2026", "commits" %} markdown {% endwrap %}     the card beside its text
//
// One template per card type and one data file per year (src/_data/wraps/2026.yaml),
// so a new year only needs new data. Every mark is a dot, on the same screen as the
// halftone scenes. Card types and row formats: docs/BLOG_POST_FEATURES.md.
import { readFileSync } from "node:fs";
import coast from "../src/static/js/footer-scene.js";
import bonfire from "../src/static/js/scenes/bonfire.js";
import coffee from "../src/static/js/scenes/coffee.js";
import moon from "../src/static/js/scenes/moon.js";
import projector from "../src/static/js/scenes/projector.js";
import vinyl from "../src/static/js/scenes/vinyl.js";

const DIGITS = JSON.parse(
  readFileSync(new URL("./wrap-digits.json", import.meta.url), "utf8"),
);
const MAPS = JSON.parse(
  readFileSync(new URL("./wrap-maps.json", import.meta.url), "utf8"),
);

export const WIDTH = 1080;
export const HEIGHT = 1350;
const W = WIDTH;
const H = HEIGHT;
const M = 72; // side margin
const SITE = "carteakey.dev";

const MONO = "'Ioskeley Mono', ui-monospace, monospace";
const SANS = "'Iosevka Aile', ui-sans-serif, sans-serif";
const SERIF = "Fraunces, Georgia, serif";
const HAND = "Caveat, cursive";
const PIXEL = "'Press Start 2P', monospace";

// Three fixed papers. They don't follow the site theme, for the same reason the
// halftone avatar doesn't: a printed card shouldn't turn into its own negative.
export const TONES = {
  paper: {
    bg: "#f4f3ee",
    ink: "#1c1917",
    dim: "#6b655e",
    rule: "#cfcabf",
    dot: "#2323e6",
    soft: "#a9a9ef",
    scene: "day",
  },
  cobalt: {
    bg: "#2323e6",
    ink: "#ffffff",
    dim: "#d3d3fb",
    rule: "#6a6af2",
    dot: "#ffffff",
    soft: "#8c8cf6",
    scene: "night",
  },
  night: {
    bg: "#101010",
    ink: "#f4f4f5",
    dim: "#a9a9b2",
    rule: "#3a3a44",
    dot: "#8080ff",
    soft: "#44449a",
    scene: "night",
  },
};

// Scene name -> [module, still time, gamma]. The projector's night still is faint
// at card size, so its coverage is lifted.
const SCENES = {
  bonfire: [bonfire, 1.3, 1],
  coffee: [coffee, 1.5, 1],
  moon: [moon, 0, 1],
  projector: [projector, 1.5, 0.6],
  vinyl: [vinyl, 0.4, 1],
};

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const r1 = (n) => Math.round(n * 10) / 10;
const r3 = (n) => Math.round(n * 1000) / 1000;

function text(
  x,
  y,
  value,
  { fill, size = 32, font = MONO, weight, anchor, ls },
) {
  const attrs = [
    `x="${r1(x)}" y="${r1(y)}"`,
    `font-family="${font}" font-size="${size}" fill="${fill}"`,
    weight && `font-weight="${weight}"`,
    anchor && `text-anchor="${anchor}"`,
    ls && `letter-spacing="${ls}"`,
  ];
  return `<text ${attrs.filter(Boolean).join(" ")}>${esc(value)}</text>`;
}

const rule = (y, t) =>
  `<path d="M${M} ${y}H${W - M}" stroke="${t.rule}" stroke-width="2"/>`;

const ring = (x, y, r, width, color) =>
  `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="none" stroke="${color}" stroke-width="${width}"/>`;

// Dots are zero-length round strokes grouped by radius, like the halftone stills:
// far smaller than one <circle> each. `list` holds [x, y, radius].
function dots(list, color, round = r1) {
  const byRadius = new Map();
  for (const [x, y, r] of list) {
    const key = round(r * 2);
    if (!byRadius.has(key)) byRadius.set(key, []);
    byRadius.get(key).push(`M${r1(x)} ${r1(y)}h0`);
  }
  const paths = [...byRadius].map(
    ([width, d]) => `<path stroke-width="${width}" d="${d.join("")}"/>`,
  );
  return `<g fill="none" stroke="${color}" stroke-linecap="round">${paths.join("")}</g>`;
}

// Coverage (0..1 per cell) as halftone dots, at the scenes' 0.6 pitch. Coordinates
// stay whole cells inside a scaled group, which keeps a full scene small.
function screen(coverage, cols, rows, x0, y0, pitch, color, gamma = 1) {
  const list = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const c = coverage[j * cols + i];
      if (c < 0.02) continue;
      const level = Math.round(Math.sqrt(c ** gamma) * 14) / 14;
      if (level > 0) list.push([i, j, level * 0.6]);
    }
  }
  const at = `translate(${r1(x0 + pitch / 2)} ${r1(y0 + pitch / 2)}) scale(${r3(pitch)})`;
  return `<g transform="${at}">${dots(list, color, r3)}</g>`;
}

// A generic two-fan graphics card, for lists about local models.
function graphicsCard(cols, rows) {
  const out = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) / cols;
      const y = (j + 0.5) / rows;
      let c = 0;
      if (x > 0.06 && x < 0.97 && y > 0.27 && y < 0.73) {
        const edge = y < 0.3 || y > 0.7 || x < 0.09 || x > 0.94;
        c = edge ? 0.6 : 0.16;
        for (const cx of [0.3, 0.73]) {
          const r = Math.hypot(x - cx, y - 0.5);
          if (r >= 0.19) continue;
          const angle = Math.atan2(y - 0.5, x - cx);
          const blade = (angle * 9) / (2 * Math.PI) + r * 5;
          const s = blade - Math.floor(blade);
          if (r < 0.05) c = 0.9;
          else if (r < 0.17) c = s < 0.62 ? 0.3 + 0.65 * s : 0.03;
          else c = r > 0.172 ? 0.75 : 0.04;
        }
      }
      if (x > 0.02 && x < 0.05 && y > 0.2 && y < 0.82) c = 0.8; // bracket
      if (y >= 0.73 && y < 0.8 && x > 0.2 && x < 0.62) c = i % 2 ? 0.75 : 0.1;
      out[j * cols + i] = c;
    }
  }
  return out;
}

const unitLine = (card, t) =>
  card.unit ? text(M, 400, card.unit, { fill: t.dim }) : "";

// ── One drawing per card type ───────────────────────────────────────────────
const TYPES = {
  // The year in big dots over the footer coast.
  cover(card, t, year) {
    const pitch = 6.75;
    const cols = 160;
    const rows = 104;
    const season = card.season || "winter";
    const scene = coast({ cols, rows, theme: "night", season })(4.2);
    const glyphs = String(year)
      .split("")
      .map((d) => DIGITS[d]);
    const gap = 3;
    const units =
      glyphs.reduce((sum, g) => sum + g[0].length, 0) +
      gap * (glyphs.length - 1);
    const p = (W - 2 * M) / units;
    let digits = "";
    let x = M;
    for (const rowsOfDigit of glyphs) {
      const cover = rowsOfDigit.flatMap((row) =>
        [...row].map((level) => Number(level) / 9),
      );
      const w = rowsOfDigit[0].length;
      digits += screen(cover, w, rowsOfDigit.length, x, 196, p, t.ink);
      x += (w + gap) * p;
    }
    return (
      screen(scene, cols, rows, 0, H - rows * pitch, pitch, t.dot) + digits
    );
  },

  // One value per month, `per` units to a dot.
  columns(card, t) {
    const per = 4; // dots across a column
    const base = 1150;
    const p = (W - 2 * M) / (card.data.length * (per + 1) - 1);
    const top = Math.max(...card.data.map(([, value]) => value));
    const strong = [];
    const quiet = [];
    let labels = "";
    card.data.forEach(([label, value], i) => {
      const hot = (card.highlight || []).some((h) => h === i || h === label);
      const x0 = M + i * (per + 1) * p;
      const count = Math.round(value / card.per);
      for (let n = 0; n < count; n++) {
        const y = base - (Math.floor(n / per) + 0.5) * p;
        (hot ? strong : quiet).push([x0 + ((n % per) + 0.5) * p, y, p * 0.4]);
      }
      labels += text(x0 + (per * p) / 2, base + 46, label, {
        fill: hot ? t.ink : t.dim,
        anchor: "middle",
      });
      if (value === top) {
        const y = base - Math.ceil(count / per) * p - 18;
        labels += text(x0 + per * p, y, value.toLocaleString("en-US"), {
          fill: t.ink,
          size: 34,
          anchor: "end",
        });
      }
    });
    return (
      dots(quiet, t.soft) + dots(strong, t.dot) + labels + unitLine(card, t)
    );
  },

  // One dot per token, one block per row.
  tokens(card, t) {
    const across = 38;
    const p = (W - 2 * M) / across;
    const list = [];
    let labels = "";
    let y = 436;
    for (const [month, label, count] of card.data) {
      labels +=
        text(M, y, month, { fill: t.dim }) +
        text(M + 86, y, label, { fill: t.ink }) +
        text(W - M, y, count, { fill: t.ink, size: 40, anchor: "end" });
      for (let n = 0; n < count; n++)
        list.push([
          M + ((n % across) + 0.5) * p,
          y + 22 + (Math.floor(n / across) + 0.5) * p,
          p * 0.37,
        ]);
      y += 22 + Math.ceil(count / across) * p + 60;
    }
    return dots(list, t.dot) + labels;
  },

  // Filled and open dots stacked by month.
  stack(card, t) {
    const base = 1100;
    const p = (W - 2 * M) / card.data.length;
    const filled = [[M + 14, 492, 14]];
    let rings = ring(M + 344, 492, 12, 5, t.dot);
    let labels =
      text(M + 42, 503, card.legend[0], { fill: t.ink }) +
      text(M + 372, 503, card.legend[1], { fill: t.ink });
    card.data.forEach(([label, solid, open], i) => {
      const x = M + (i + 0.5) * p;
      for (let n = 0; n < solid + open; n++) {
        const y = base - (n + 0.5) * p;
        if (n < solid) filled.push([x, y, p * 0.38]);
        else rings += ring(x, y, p * 0.33, 6, t.dot);
      }
      labels += text(x, base + 50, label, { fill: t.dim, anchor: "middle" });
    });
    return dots(filled, t.dot) + rings + labels;
  },

  // A television whose screen holds exactly `count` dots, drawn as a corridor.
  screen(card, t) {
    const cols = 19;
    const rows = Math.ceil(card.count / cols);
    const p = 44;
    const width = cols * p;
    const x0 = (W - width) / 2;
    const y0 = 590;
    const bezel = 34;
    const bottom = y0 + rows * p + bezel;
    const mid = W / 2;
    const list = [];
    for (let n = 0; n < card.count; n++) {
      const i = n % cols;
      const j = Math.floor(n / cols);
      const dx = Math.abs(i - (cols - 1) / 2) / (cols / 2);
      const dy = Math.abs(j - (rows - 1) / 2) / (rows / 2);
      const depth = Math.max(dx, dy) ** 1.25;
      list.push([x0 + (i + 0.5) * p, y0 + (j + 0.5) * p, 5 + 14 * depth]);
    }
    const line = `fill="none" stroke="${t.ink}" stroke-width="8"`;
    return (
      `<rect x="${x0 - bezel}" y="${y0 - bezel}" width="${width + 2 * bezel}" height="${rows * p + 2 * bezel}" ${line}/>` +
      `<path d="M${mid - 210} ${bottom + 66}h420M${mid - 120} ${bottom + 4}l-24 62M${mid + 120} ${bottom + 4}l24 62" ${line}/>` +
      dots(list, t.dot) +
      unitLine(card, t)
    );
  },

  // One field of dots split into three groups. The last group is "the rest".
  field(card, t) {
    const cols = 60;
    const p = (W - 2 * M) / cols;
    const y0 = 452;
    const styles = [
      [t.dot, 0.43, 10],
      [t.dot, 0.3, 7],
      [t.soft, 0.3, 7],
    ];
    const total = card.data.reduce((sum, [, count]) => sum + count, 0);
    const legendY = y0 + Math.ceil(total / cols) * p + 50;
    let out = "";
    let n = 0;
    let x = M;
    card.data.forEach(([label, count], group) => {
      const [color, radius, key] = styles[group];
      const list = [[x + 10, legendY - 11, key]];
      for (let k = 0; k < count; k++, n++)
        list.push([
          M + ((n % cols) + 0.5) * p,
          y0 + (Math.floor(n / cols) + 0.5) * p,
          p * radius,
        ]);
      const name = group < 2 ? `${label} ${count}${card.suffix || ""}` : label;
      out += dots(list, color) + text(x + 30, legendY, name, { fill: t.ink });
      x += 64 + name.length * 17.6;
    });
    return out + unitLine(card, t);
  },

  // How many days ahead something was booked. The rule on the right is the day.
  lead(card, t) {
    const y0 = 512;
    const rowH = 54;
    const dayX = W - M - 20;
    const startX = 440;
    const most = Math.max(1, ...card.data.map(([, days]) => days));
    const p = (dayX - startX) / most;
    const end = y0 + rowH * card.data.length;
    const big = [];
    const trail = [];
    let out =
      text(startX, y0 - 40, `${most} days before`, { fill: t.dim }) +
      text(W - M, y0 - 40, "the day", { fill: t.dim, anchor: "end" }) +
      `<path d="M${dayX} ${y0 - 22}V${end - 14}" stroke="${t.rule}" stroke-width="3"/>`;
    card.data.forEach(([label, days], i) => {
      const y = y0 + i * rowH + 14;
      out += text(M, y + 11, label, { fill: t.ink, size: 33, font: SANS });
      for (let k = 1; k < days; k++) trail.push([dayX - k * p, y, 4]);
      big.push([dayX - days * p, y, 15]);
    });
    if (card.note)
      out += text(M, end + 50, card.note, {
        fill: t.dot,
        size: 46,
        font: HAND,
      });
    return out + dots(trail, t.soft) + dots(big, t.dot);
  },

  // Places on a dot map. Big labelled dots are trips, small ones are days out.
  // A place past the edge gets an arrow that points to it.
  map(card, t) {
    const map = MAPS[card.map];
    if (!map) throw new Error(`Unknown wrap card map "${card.map}"`);
    const rows = map.water.length;
    const cols = map.water[0].length;
    const p = W / cols;
    const y0 = 440;
    const height = rows * p;
    const at = (lat, lon) => [
      ((lon - map.west) / (map.east - map.west)) * W,
      y0 + ((map.north - lat) / (map.north - map.south)) * height,
    ];
    const water = Float32Array.from(map.water.join(""), (c) => (c / 9) * 0.3);
    const label = (x, y, value, anchor, size = 34) =>
      `<g stroke="${t.bg}" stroke-width="14" stroke-linejoin="round" paint-order="stroke">` +
      `${text(x, y, value, { fill: t.ink, size, font: SANS, anchor })}</g>`;

    const trips = [];
    const small = [];
    let labels = "";
    let arrows = "";
    for (const [name, lat, lon, trip] of card.data) {
      const [x, y] = at(lat, lon);
      if (x > 0 && x < W && y > y0 && y < y0 + height) {
        if (!trip) {
          small.push([x, y]);
          continue;
        }
        trips.push([x, y, 17]);
        const left = x > W * 0.6;
        labels += label(x + (left ? -32 : 32), y + 12, name, left && "end");
        continue;
      }
      // Off the map: walk from the middle toward it and stop at the margin.
      const [dx, dy] = [x - W / 2, y - (y0 + height / 2)];
      const k = (W / 2 - M) / Math.max(Math.abs(dx), Math.abs(dy));
      const [ex, ey] = [W / 2 + dx * k, y0 + height / 2 + dy * k];
      const length = Math.hypot(dx, dy);
      const [ux, uy] = [dx / length, dy / length];
      const [sx, sy] = [ex - ux * 72, ey - uy * 72];
      const barb = (side) =>
        `L${r1(ex - ux * 22 - uy * 16 * side)} ${r1(ey - uy * 22 + ux * 16 * side)}`;
      arrows += `<path d="M${r1(sx)} ${r1(sy)}L${r1(ex)} ${r1(ey)}${barb(1)}M${r1(ex)} ${r1(ey)}${barb(-1)}" fill="none" stroke="${t.dot}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
      labels += label(sx + (dx > 0 ? -18 : 18), sy + 12, name, dx > 0 && "end");
    }
    // Places in one city would print as a single blob, so near ones are pushed apart.
    const r = 9;
    for (let pass = 0; pass < 200; pass++)
      for (let i = 0; i < small.length; i++)
        for (let j = 0; j < i; j++) {
          const [a, b] = [small[i], small[j]];
          const dx = a[0] - b[0] || 0.1;
          const dy = a[1] - b[1] || 0.1;
          const gap = Math.hypot(dx, dy);
          const push = (r * 2 + 5 - gap) / 2 / gap;
          if (push <= 0) continue;
          a[0] += dx * push;
          a[1] += dy * push;
          b[0] -= dx * push;
          b[1] -= dy * push;
        }
    const city = card.city
      ? label(...at(card.city[1], card.city[2]), card.city[0], null, 46)
      : "";
    const halo = (list, extra) =>
      list.map(([x, y, s = r]) => [x, y, s + extra]);
    return (
      screen(water, cols, rows, 0, y0, p, t.soft) +
      unitLine(card, t) +
      dots([...halo(small, 5), ...halo(trips, 7)], t.bg) +
      labels +
      city +
      arrows +
      dots([...halo(small, 0), ...trips], t.dot)
    );
  },

  // A favorites list with a halftone scene. Filled dot: in. Open dot: undecided.
  list(card, t) {
    const n = 56;
    const box = 392;
    let coverage;
    let gamma = 1;
    if (card.scene === "graphics-card") coverage = graphicsCard(n, n);
    else {
      const known = SCENES[card.scene];
      if (!known) throw new Error(`Unknown wrap card scene "${card.scene}"`);
      const [make, still] = known;
      gamma = known[2];
      coverage = make({ cols: n, rows: n, theme: t.scene })(still);
    }
    const p = box / n;
    const rowH = Math.min(122, 690 / card.data.length);
    const filled = [];
    let out = screen(coverage, n, n, W - M - box, 150, p, t.dot, gamma);
    let y = card.data.length < 5 ? 604 : 590;
    for (const [name, note, picked] of card.data) {
      if (picked) filled.push([M + 16, y - 15, 15]);
      else out += ring(M + 16, y - 15, 13, 5, t.dot);
      out +=
        text(M + 62, y, name, {
          fill: t.ink,
          size: 52,
          font: SERIF,
          weight: 600,
        }) + text(M + 62, y + 42, note, { fill: t.dim });
      y += rowH;
    }
    return out + dots(filled, t.dot);
  },
};

export const CARD_TYPES = Object.keys(TYPES);

function heading(card, t) {
  const style = { fill: t.ink, font: SERIF, weight: 600 };
  const lines = [].concat(card.title);
  if (card.type === "cover")
    return text(M, 590, lines.join(" "), { ...style, size: 76 });
  if (card.type === "list")
    return lines
      .map((line, i) =>
        text(M - 4, 330 + i * 110, line, { ...style, size: 112, ls: -2 }),
      )
      .join("");
  return lines
    .map((line, i) =>
      text(M - 2, 236 + i * 88, line, { ...style, size: 82, ls: -1.5 }),
    )
    .join("");
}

// Draw one card of a year's data file as a self-contained <svg>.
export function wrapCard(data, id) {
  const cards = data?.cards || [];
  const index = cards.findIndex((card) => card.id === id);
  if (index < 0)
    throw new Error(`Unknown wrap card "${id}" for ${data?.year ?? "?"}`);
  const card = cards[index];
  const t = TONES[card.tone];
  const draw = TYPES[card.type];
  if (!t) throw new Error(`Wrap card "${id}": unknown tone "${card.tone}"`);
  if (!draw) throw new Error(`Wrap card "${id}": unknown type "${card.type}"`);
  if (!card.alt) throw new Error(`Wrap card "${id}" needs alt text`);

  const count = `${String(index + 1).padStart(2, "0")}/${cards.length}`;
  const parts = [
    `<rect width="${W}" height="${H}" fill="${t.bg}"/>`,
    draw(card, t, data.year),
    text(M, 104, data.year, { fill: t.dot, size: 30, font: PIXEL }),
    text(M + 158, 104, card.kicker, { fill: t.ink }),
    text(W - M, 104, count, { fill: t.dim, anchor: "end" }),
    rule(134, t),
    heading(card, t),
    // The coast runs to the bottom edge, so the cover clears a strip for its footer.
    card.type === "cover"
      ? `<rect y="${H - 98}" width="${W}" height="98" fill="${t.bg}"/>`
      : rule(H - 104, t),
    text(M, H - 52, card.source, { fill: t.dim, size: 30 }),
    text(W - M, H - 52, SITE, { fill: t.ink, size: 30, anchor: "end" }),
  ];
  return `<svg class="wrap-card" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(card.alt)}">${parts.join("")}</svg>`;
}

// The standalone prints carry their own fonts so PNG export works offline.
let modelFonts;
function modelFontCss() {
  return (modelFonts ??= [
    ["Fraunces", "fraunces/Fraunces-latin", "300 900"],
    ["Ioskeley Mono", "ioskeley-mono/IoskeleyMono-Regular", 400],
    ["Iosevka Aile", "iosevka-aile/iosevka-aile-500-normal", 500],
    ["Press Start 2P", "press-start-2p/press-start-2p", 400],
  ]
    .map(([family, file, weight]) => {
      const url = new URL(
        "../src/static/fonts/" + file + ".woff2",
        import.meta.url,
      );
      return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(url).toString("base64")}) format("woff2")}`;
    })
    .join(""));
}

export function modelPrint(card) {
  const t = TONES[card.tone],
    d = t.dim,
    b = t.dot,
    k = t.ink;
  const a = [`<rect width="${W}" height="${H}" fill="${t.bg}"/>`];
  function put(x, y, s, size = 30, fill = k, font = MONO, anchor, ls = 0) {
    const weight = font === SERIF ? 600 : font === SANS ? 500 : 400;
    a.push(text(x, y, s, { fill, size, font, anchor, weight, ls }));
  }
  function end(y, s, size = 30, c = k, f) {
    put(W - M, y, s, size, c, f, "end");
  }
  const nemo =
    card.id === "nemochonk-95b-a7b-iq3s-vision" &&
    card.edition === "2026-12-29";
  const date = new Date(card.edition + "T00:00:00Z")
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
    .toUpperCase();
  put(M, 94, "L3MS", 29, b, PIXEL);
  put(220, 94, "LOCAL INFERENCE", 30);
  end(94, date, 29, d);
  a.push(rule(125, t));
  const mark = readFileSync(
    "src/static/assets/providers/" + card.provider + ".svg",
    "utf8",
  )
    .replace(/<svg[^>]*>|<\/svg>|<defs>[\s\S]*?<\/defs>/g, "")
    .replace(/fill="(?!none")[^"]+"/g, 'fill="currentColor"');
  a.push(
    `<g transform="translate(72 164) scale(3.1)" color="${b}" fill="${b}">${mark}</g>`,
  );
  put(
    164,
    234,
    card.title,
    card.title.length > 10 ? 68 : 90,
    k,
    SERIF,
    undefined,
    -3,
  );
  put(74, 299, card.params, 36, k, SANS);
  put(74, 350, "RTX 4070  ·  12 GB", 33, d);
  a.push(screen(graphicsCard(58, 58), 58, 58, 654, 62, 6.25, b), rule(406, t));
  put(M, 466, "DECODE", 28, b);
  put(61, 621, card.tps, 177, k, SERIF, undefined, -7);
  put(String(card.tps).length > 4 ? 534 : 432, 612, "tok/s", 44, b);
  put(740, 499, "CONTEXT", 26, d);
  put(736, 569, card.context, 68, k, SERIF);
  put(740, 618, "tokens", 30, d);
  a.push(rule(670, t));
  const stats = [
    card.screenshot
      ? ["SCREENSHOT", card.screenshot]
      : [
          nemo ? "PREFILL*" : card.pp8k ? "PREFILL · 8K" : "PREFILL",
          card.prefill
            ? card.prefill.toLocaleString("en-US") + " tok/s"
            : "Unreported",
        ],
    ["VRAM", card.vram + " GB"],
    card.highlight ?? ["RAM", card.ram ? card.ram + " GB" : "Unreported"],
  ];
  stats.forEach(([label, value], i) => {
    const x = [M, 430, 755][i];
    put(x, 729, label, 26, d);
    put(x, 786, value, 43, k, SANS);
  });
  a.push(rule(831, t));
  put(M, 891, "SERVING PROFILE", 28, b);
  end(891, nemo ? "adastrata / e48a72cf4" : card.engine, 27, d);
  const rows = nemo
    ? [
        ["Weights", "GSQ-RCO IQ3_S  ·  2,849 resident experts"],
        ["Context", "128K  ·  elastic Q8_0 KV  ·  DMTP-5"],
        ["Vision", "Borrowed GPU memory  ·  1,288 × 728 px"],
        ["Chat cache", "6 GiB  ·  8 slots  ·  3 checkpoints"],
      ]
    : [
        ["Weights", card.quant.replace("ISTA-DASLab ", "")],
        ["KV cache", card.kv.toUpperCase()],
        [
          "Draft",
          card.draft === "dflash2"
            ? "DFlash 2"
            : card.draft === "draft-mtp"
              ? "MTP"
              : card.draft.toUpperCase(),
        ],
        ["Profile", card.id],
      ];
  rows.forEach(([s, v], i) => {
    put(M, 954 + i * 58, s, 31, d, SANS);
    end(954 + i * 58, v, v.length > 38 ? 27 : 32, k, SANS);
  });
  a.push(rule(1174, t));
  if (nemo) {
    put(M, 1227, "61.4% less parked RAM  ·  2× faster restore", 31, k, SANS);
    end(1227, "KLD 0.000000¹", 27, b);
    put(M, 1274, "¹ Prior engine, 1,024 positions. 100% top-1 match.", 24, d);
    put(M, 1312, "* Earlier Strata v0.2.44 build.", 24, d);
  } else {
    put(M, 1234, "Intel Core i5-12600K  /  64 GB DDR5", 30, k, SANS);
    put(M, 1312, "Measured on one RTX 4070", 26, d);
  }
  end(1312, SITE, 27, b);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"><title>${esc(card.model)} on RTX 4070, ${card.tps} tokens per second</title><style>${modelFontCss()}</style>${a.join("")}</svg>`;
}
