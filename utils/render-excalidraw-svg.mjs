#!/usr/bin/env node
// Render a chart spec JSON to a hand-drawn Excalidraw-style transparent PNG
// without requiring a headless browser. Uses chart-to-excalidraw.mjs for geometry,
// Caveat font for labels, deterministic hand-drawn stroke wobble, and sharp for PNG.
//
//   node utils/render-excalidraw-svg.mjs diagrams/now-shipping.spec.json src/static/img/diagrams/now-shipping-trend.png
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const [specArg, outArg] = process.argv.slice(2);
if (!specArg || !outArg) {
  console.error(
    "Usage: node utils/render-excalidraw-svg.mjs <spec.json> <output.png>",
  );
  process.exit(1);
}

const repoRoot = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
);
const rawEls = execFileSync(
  "node",
  [path.join(repoRoot, "utils/chart-to-excalidraw.mjs"), path.resolve(specArg)],
  { encoding: "utf8" },
);
const els = JSON.parse(rawEls);

const fontPath = path.join(
  repoRoot,
  "src/static/fonts/caveat/Caveat-latin.woff2",
);
const fontB64 = fs.existsSync(fontPath)
  ? fs.readFileSync(fontPath).toString("base64")
  : null;

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Deterministic pseudo-random wobble for hand-drawn lines
let seed = 42;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 0xffffffff) * 2 - 1;
};

function wobblePath(pts, roughness = 1) {
  if (!pts.length) return "";
  const amp = 0.85 * roughness;
  const segs = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (i === 0) {
      segs.push(
        `M ${(x + rand() * amp).toFixed(1)} ${(y + rand() * amp).toFixed(1)}`,
      );
    } else {
      const [px, py] = pts[i - 1];
      const mx = (px + x) / 2 + rand() * amp * 1.4;
      const my = (py + y) / 2 + rand() * amp * 1.4;
      segs.push(
        `Q ${mx.toFixed(1)} ${my.toFixed(1)} ${(x + rand() * amp).toFixed(1)} ${(y + rand() * amp).toFixed(1)}`,
      );
    }
  }
  return segs.join(" ");
}

// Compute bounding box
let minX = Infinity,
  minY = Infinity,
  maxX = -Infinity,
  maxY = -Infinity;
const expand = (x, y) => {
  if (x < minX) minX = x;
  if (y < minY) minY = y;
  if (x > maxX) maxX = x;
  if (y > maxY) maxY = y;
};

for (const el of els) {
  if (el.type === "line") {
    for (const [dx, dy] of el.points || []) expand(el.x + dx, el.y + dy);
  } else if (el.type === "rectangle" || el.type === "ellipse") {
    expand(el.x, el.y);
    expand(el.x + (el.width || 0), el.y + (el.height || 0));
  } else if (el.type === "text") {
    const fsPx = el.fontSize || 16;
    const w = String(el.text || "").length * fsPx * 0.56;
    expand(el.x, el.y);
    expand(el.x + w, el.y + fsPx * 1.25);
  }
}

const pad = 28;
const vx = Math.floor(minX - pad);
const vy = Math.floor(minY - pad);
const vw = Math.ceil(maxX - minX + pad * 2);
const vh = Math.ceil(maxY - minY + pad * 2);

const body = [];
let clipIdx = 0;
const defs = [];
if (fontB64) {
  defs.push(
    `<style>@font-face { font-family: 'Caveat'; src: url('data:font/woff2;base64,${fontB64}') format('woff2'); font-weight: 400 700; }</style>`,
  );
}

for (const el of els) {
  const stroke = el.strokeColor || "#1e1e1e";
  const sw = el.strokeWidth || 2;
  const dash = el.strokeStyle === "dashed" ? ' stroke-dasharray="6 5"' : "";
  const rough = el.roughness ?? 1;

  if (el.type === "line") {
    const absPts = (el.points || []).map(([dx, dy]) => [el.x + dx, el.y + dy]);
    const d = wobblePath(absPts, rough);
    body.push(
      `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`,
    );
  } else if (el.type === "rectangle") {
    const { x, y, width: w, height: h } = el;
    if (el.backgroundColor && el.backgroundColor !== "transparent") {
      if (el.fillStyle === "hachure") {
        const cid = `clip-${clipIdx++}`;
        defs.push(
          `<clipPath id="${cid}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`,
        );
        const lines = [];
        for (let hx = x - h; hx < x + w + h; hx += 8) {
          lines.push(
            wobblePath(
              [
                [hx, y + h],
                [hx + h, y],
              ],
              0.7,
            ),
          );
        }
        body.push(
          `<g clip-path="url(#${cid})"><path d="${lines.join(" ")}" fill="none" stroke="${el.backgroundColor}" stroke-width="2.2" stroke-linecap="round"/></g>`,
        );
      } else {
        body.push(
          `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${el.backgroundColor}"/>`,
        );
      }
    }
    const outline = [
      wobblePath(
        [
          [x, y],
          [x + w, y],
        ],
        rough,
      ),
      wobblePath(
        [
          [x + w, y],
          [x + w, y + h],
        ],
        rough,
      ),
      wobblePath(
        [
          [x + w, y + h],
          [x, y + h],
        ],
        rough,
      ),
      wobblePath(
        [
          [x, y + h],
          [x, y],
        ],
        rough,
      ),
    ].join(" ");
    body.push(
      `<path d="${outline}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`,
    );
  } else if (el.type === "ellipse") {
    const cx = el.x + (el.width || 0) / 2;
    const cy = el.y + (el.height || 0) / 2;
    const rx = (el.width || 0) / 2;
    const ry = (el.height || 0) / 2;
    const fill = el.backgroundColor || "none";
    body.push(
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`,
    );
  } else if (el.type === "text") {
    const fsPx = Math.round((el.fontSize || 16) * 1.12);
    const ty = el.y + fsPx * 0.92;
    const ff = fontB64
      ? "'Caveat', 'Bradley Hand', cursive"
      : "'Bradley Hand', cursive";
    body.push(
      `<text x="${el.x}" y="${ty.toFixed(1)}" fill="${stroke}" font-family="${ff}" font-size="${fsPx}" font-weight="600">${esc(el.text)}</text>`,
    );
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${vh}" viewBox="${vx} ${vy} ${vw} ${vh}">
  <defs>${defs.join("")}</defs>
  ${body.join("\n  ")}
</svg>`;

const outPath = path.resolve(outArg);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
await sharp(Buffer.from(svg), { density: 144 })
  .resize(vw * 2, vh * 2)
  .png({ compressionLevel: 9 })
  .toFile(outPath);

console.log(
  `render-excalidraw-svg: ${path.relative(repoRoot, outPath)} (${vw * 2}x${vh * 2})`,
);
