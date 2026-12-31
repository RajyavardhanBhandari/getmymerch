"""Writes the logo files and favicon in brand/assets from one description.

The words are drawn as outlines. As live text they used whichever font a device had, so
"GetMy" and "Merch" overlapped and changed shape from one device to the next.

    pip install fonttools
    python tools/brand/logo.py
"""
import re
from pathlib import Path
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2] / "brand/assets/logo"
# Liberation Sans has the same widths and near-identical shapes to Arial, and an open licence.
FONTS = "/usr/share/fonts/truetype/liberation/LiberationSans-"
NAVY, ORANGE, BLUE, RUST, WHITE = "#102B52", "#FF6B35", "#2563EB", "#D95A22", "#FFFFFF"


def outline(words, style, size, x, y, spacing):
    """Path data for a line of words, with where its ink starts and ends."""
    font = TTFont(f"{FONTS}{style}.ttf"); glyphs = font.getGlyphSet(); names = font.getBestCmap()
    k = size / font["head"].unitsPerEm; path = SVGPathPen(glyphs, lambda n: f"{n:.1f}".rstrip("0").rstrip(".")); ink = BoundsPen(glyphs)
    for c in words:
        g = names[ord(c)]; t = Transform(k, 0, 0, -k, x, y)
        glyphs[g].draw(TransformPen(path, t)); glyphs[g].draw(TransformPen(ink, t))
        x += glyphs[g].width * k + spacing
    return path.getCommands(), ink.bounds[0], ink.bounds[2], x


def emblem(dark):
    # On dark backgrounds the outer lines turn white. The details on the shirt stay navy so they can be seen.
    line = WHITE if dark else NAVY
    tool = f'<path d="M169 193h61v16h-61zM181 209v20h37v-20M160 229h80l20 21-20 21h-80z" fill="{NAVY}" stroke="{NAVY}" stroke-width="7"/>'
    halo = tool.replace(f'fill="{NAVY}" stroke="{NAVY}" stroke-width="7"', f'fill="{WHITE}" stroke="{WHITE}" stroke-width="17"') if dark else ""
    return f'''<g stroke-linecap="round" stroke-linejoin="round">
<path d="M178 66c0-22-18-38-39-38-20 0-36 15-36 34" fill="none" stroke="{ORANGE}" stroke-width="15"/>
<path d="M139 67v28l-78 44 20 20 58-28 58 28 20-20-78-44" fill="{ORANGE}" stroke="{RUST}" stroke-width="5"/>
<path d="M43 142l48-24 48 18 48-18 48 24-30 72 8 74-74 16-74-16 8-74z" fill="#fff" stroke="{line}" stroke-width="13"/>
<path d="M91 118l26 32h44l26-32-48 18z" fill="{NAVY}"/>
<path d="M58 160l-29 44 48 20M220 160l29 44-48 20" fill="none" stroke="{ORANGE}" stroke-width="11"/>
<path d="M36 259c-23-38-16-78 18-105M242 254c29-42 24-93-9-126" fill="none" stroke="{BLUE}" stroke-width="16"/>
<path d="M48 288c53 50 161 54 219-9" fill="none" stroke="{ORANGE}" stroke-width="15"/>
<path d="M91 221l15-9 30 10-14 49-30-10z" fill="{BLUE}" stroke="{NAVY}" stroke-width="7"/>
<path d="M82 211l45-5 15 12-45 7zM89 268l45-5 15 12-45 7z" fill="{ORANGE}" stroke="{RUST}" stroke-width="5"/>
{halo}{tool}
<path d="M170 245h62l12 5-12 6h-62z" fill="{ORANGE}"/>
<path d="M139 157c-22 8-29 31-14 44M136 168l-31 53" fill="none" stroke="{ORANGE}" stroke-width="8"/>
</g>'''


def words(dark, x, y, tagline):
    ink = WHITE if dark else NAVY
    get, _, _, end = outline("GetMy", "BoldItalic", 104, x, y, -5)
    # A little air between the two colours; the slant of the M closes the rest.
    merch, left, right, _ = outline("Merch", "BoldItalic", 104, end + 4, y, -5)
    out = f'<path d="{get}" fill="{ink}"/>\n<path d="{merch}" fill="{ORANGE}"/>\n'
    a, w = left + 6, right - left - 6
    out += f'<path d="M{a:.0f} {y + 28}c{w * .36:.0f}-30 {w * .72:.0f} 18 {w:.0f}-6" fill="none" stroke="{ORANGE}" stroke-width="10"/>\n'
    if tagline:
        d, _, right, _ = outline("EMBROIDERY / PRINTING / CUSTOM MERCH", "Bold", 27, x, y + 78, 2)
        out += f'<path d="{d}" fill="{ink}"/>\n'
    return out, right


def write(name, box, body, background=""):
    x, y, w, h = box
    rect = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{background}"/>\n' if background else ""
    (ROOT / f"{name}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}">\n{rect}{body}\n</svg>\n')


X = 348  # the words start clear of the divider, and the divider clear of the emblem
def full(dark):
    text, right = words(dark, X, 170, True)
    line = f'<path d="M320 75L294 285" fill="none" stroke="{WHITE if dark else NAVY}" stroke-width="4" stroke-linecap="round"/>\n'
    return f"{emblem(dark)}\n{line}{text}", right

light, right = full(False); dark, _ = full(True)
wide = (0, 0, round(right + 30), 360)
write("getmymerch-logo", wide, light)
write("getmymerch-logo-light-bg", wide, light, WHITE)
write("getmymerch-logo-dark-bg", wide, dark, "#111111")
write("getmymerch-icon", (0, 0, 280, 350), emblem(False))
small, right = words(False, 312, 208, False)
write("getmymerch-logo-compact", (0, 10, round(right + 12), 332), f"{emblem(False)}\n{small}")
(ROOT.parent / "favicon.svg").write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="104" fill="#fff"/>
<g transform="translate(58 8) scale(1.36)">{emblem(False)}</g>
</svg>
''')
print("full", wide, "compact", round(right + 12))
