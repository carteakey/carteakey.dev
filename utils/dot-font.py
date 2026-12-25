#!/usr/bin/env python3
"""Samples Fraunces into the dot grid used by config/dot-title.mjs.

Each glyph becomes a small grid of coverage levels (0-7), one digit per dot, in
rows of 22 dots to the em. The build turns those into halftone dots, so no font
parsing happens at build time. Run it only to change the face or the grid:

  pip install fonttools brotli pillow
  python utils/dot-font.py
"""
import json
import pathlib
import tempfile

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT = ROOT / "src/static/fonts/fraunces/Fraunces-latin.woff2"
OUT = ROOT / "config/dot-font.json"

EM = 22  # dots per em
ROWS = 28  # dots per line, ascender to descender
BASELINE = 21  # dots above the baseline
AXES = {"wght": 700, "opsz": 72}
TRACKING = -0.5  # dots
SCALE = 16  # samples per dot, each way
LEVELS = 7
CHARS = "".join(map(chr, range(0x21, 0x7F))) + "\u2018\u2019\u201c\u201d\u2013\u2014\u2026\u00b7\u00e9"

font = instancer.instantiateVariableFont(TTFont(FONT), AXES)
font.flavor = None
with tempfile.NamedTemporaryFile(suffix=".ttf") as tmp:
    font.save(tmp.name)
    face = ImageFont.truetype(tmp.name, EM * SCALE)

    glyphs = {}
    advance = {c: face.getlength(c) / SCALE for c in CHARS}
    for c in CHARS:
        cols = int(advance[c]) + 6  # room for overhang on both sides
        img = Image.new("L", (cols * SCALE, ROWS * SCALE))
        ImageDraw.Draw(img).text((2 * SCALE, BASELINE * SCALE), c, 255, face, anchor="ls")
        cells = img.resize((cols, ROWS), Image.BOX).tobytes()
        rows = [cells[r * cols : (r + 1) * cols] for r in range(ROWS)]
        levels = [[round(v / 255 * LEVELS) for v in row] for row in rows]
        used = [i for i in range(cols) if any(row[i] for row in levels)]
        left, right = used[0], used[-1] + 1
        grid = ["".join(map(str, row[left:right])).rstrip("0") for row in levels]
        top = next(i for i, row in enumerate(grid) if row)
        while not grid[-1]:
            grid.pop()
        glyphs[c] = {"a": round(advance[c] + TRACKING), "x": left - 2, "y": top, "g": "/".join(grid[top:])}

    # Kerning, in whole dots, for the pairs where it moves a letter at all.
    kern = {}
    for a in CHARS:
        for b in CHARS:
            k = round(face.getlength(a + b) / SCALE - advance[a] - advance[b])
            if k:
                kern[a + b] = k

OUT.write_text(
    json.dumps({"em": EM, "rows": ROWS, "levels": LEVELS, "glyphs": glyphs, "kern": kern}, ensure_ascii=False, separators=(",", ":")) + "\n"
)
print(f"{len(glyphs)} glyphs, {len(kern)} kerning pairs, {OUT.stat().st_size // 1024} KB")
