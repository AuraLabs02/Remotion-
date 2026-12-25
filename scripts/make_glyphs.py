"""Turn the bundled fonts into vector outlines for the end screen.

Browser text snaps to whole pixels, so it shimmers in slow camera moves. The end
screen draws its type as shapes instead. This writes the outlines, advances and
kerning of the characters we need to src/endscreen/yt/glyphs.json.

    pip install fonttools brotli uharfbuzz
    python3 scripts/make_glyphs.py
"""
import io
import json
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
CHARS = [chr(c) for c in range(32, 127)] + list("’‘“”…×•–—·")
FACES = [("Roboto", "Roboto-latin-var.woff2", w) for w in (400, 500, 700)]


def outline(font: TTFont, name: str) -> str:
    pen = SVGPathPen(font.getGlyphSet(), ntos=lambda v: str(round(v)))
    font.getGlyphSet()[name].draw(pen)
    return pen.getCommands()


def build(file: str, weight: int) -> dict:
    font = instantiateVariableFont(TTFont(ROOT / "public/fonts" / file), {"wght": weight}, inplace=False)
    font.flavor = None
    buf = io.BytesIO()
    font.save(buf)
    face = hb.Face(buf.getvalue())
    hbf = hb.Font(face)
    cmap = font.getBestCmap()
    order = font.getGlyphOrder()

    def shape(text: str):
        b = hb.Buffer()
        b.add_str(text)
        b.guess_segment_properties()
        hb.shape(hbf, b, {"kern": True, "liga": False})
        return [(order[i.codepoint], p.x_advance) for i, p in zip(b.glyph_infos, b.glyph_positions)]

    chars = [c for c in CHARS if ord(c) in cmap]
    glyphs, adv = {}, {}
    for c in chars:
        name, a = shape(c)[0]
        glyphs[c], adv[c] = outline(font, name), a
    kern = {}
    for a in chars:
        for b in chars:
            s = shape(a + b)
            if len(s) == 2 and s[0][1] != adv[a]:
                kern[a + b] = s[0][1] - adv[a]
    return {
        "upm": font["head"].unitsPerEm,
        "ascent": font["hhea"].ascent,
        "descent": -font["hhea"].descent,
        "glyphs": glyphs,
        "adv": adv,
        "kern": kern,
    }


out = {f"{fam}-{w}": build(file, w) for fam, file, w in FACES}
dst = ROOT / "src/endscreen/yt/glyphs.json"
dst.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print(dst.relative_to(ROOT), f"{dst.stat().st_size / 1024:.0f} KB", {k: len(v["kern"]) for k, v in out.items()})
