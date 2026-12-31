"""Cuts every logo file the site uses from the two approved masters in brand/master.

Nothing is redrawn. The masters are flat pictures on white and black, so this trims them,
makes the background clear and saves the sizes the site needs.

    pip install pillow numpy
    python tools/brand/logo.py                  # without the registered mark
    python tools/brand/logo.py --registered     # with it, once the trademark is registered
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "brand/assets"
REGISTERED = "--registered" in sys.argv


def clear_white(im):
    """White becomes clear and every colour keeps its look on white, soft edges included."""
    a = np.asarray(im.convert("RGB")).astype(float) / 255
    alpha = 1 - a.min(2)
    alpha = np.where(alpha < .035, 0, np.clip((alpha - .035) / .60, 0, 1))  # drops the paper grain, keeps solid ink solid
    safe = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((a - (1 - alpha[..., None])) / safe, 0, 1)
    return Image.fromarray((np.dstack([rgb, alpha]) * 255).round().astype("uint8"), "RGBA")


def trim(im, pad=0):
    x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    return im.crop((x0 - pad, y0 - pad, x1 + pad, y1 + pad))


def backed(im, grow):
    """The same art on a white die-cut shape, for dark fabric. Without it the white shirt would vanish."""
    pad = grow * 6
    big = Image.new("L", (im.width + 2 * pad, im.height + 2 * pad)); big.paste(im.getchannel("A").point(lambda v: 255 if v > 60 else 0), (pad, pad))
    k = 4; small = big.resize((big.width // k, big.height // k), Image.BOX).point(lambda v: 255 if v > 60 else 0)
    r = pad // k // 2 * 2 - 1
    closed = small.filter(ImageFilter.MaxFilter(r)); ImageDraw.floodfill(closed, (0, 0), 128)
    closed = closed.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MinFilter(r - 2 * (grow // k)))
    shape = closed.resize(big.size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(k * 1.5)).point(lambda v: max(0, min(255, int((v - 128) * 3 + 128))))
    out = Image.new("RGBA", big.size, (255, 255, 255, 0)); out.putalpha(shape); out.alpha_composite(im, (pad, pad))
    return trim(out, 2)


def save(im, name, height, **how):
    im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    path = OUT / name; path.parent.mkdir(parents=True, exist_ok=True); im.save(path, **how)
    print(f"{name}: {im.width} x {im.height}, {path.stat().st_size // 1024} KB")


webp = {"quality": 86, "method": 6}
on_white = lambda im: Image.alpha_composite(Image.new("RGBA", im.size, "white"), im).convert("RGB")

# The full logo
logo = Image.open(ROOT / "brand/master/logo.png").convert("RGB")
if not REGISTERED:
    ImageDraw.Draw(logo).rectangle((1480, 176, 1524, 222), fill="white")
clear = clear_white(logo)
full = trim(clear, 4)
save(full, "logo/getmymerch-logo.png", full.height)
save(on_white(full), "logo/getmymerch-logo.webp", 300, **webp)

# Small sizes: the emblem, the divider and the name, without the line of tiny text
small = clear.copy(); small.paste((0, 0, 0, 0), (606, 352, 1600, 440))
save(on_white(trim(small, 4)), "logo/getmymerch-logo-compact.webp", 168, **webp)

# The icon tile and the emblem on it
icon = Image.open(ROOT / "brand/master/icon.png").convert("RGB")
outside = icon.convert("L"); ImageDraw.floodfill(outside, (0, 0), 0, thresh=100)
x0, y0, x1, y1 = outside.point(lambda v: 255 if v > 200 else 0).getbbox()
side = max(x1 - x0, y1 - y0); tile = icon.crop((x0, y0, x1, y1)).resize((side, side), Image.LANCZOS)
# The master's corners are black. A clean rounded edge just inside them replaces it.
edge = Image.new("L", (side * 2, side * 2)); ImageDraw.Draw(edge).rounded_rectangle((8, 8, side * 2 - 9, side * 2 - 9), radius=round(side * .444), fill=255)
inside = edge.resize(tile.size, Image.LANCZOS)
square = Image.new("RGB", tile.size, "white"); square.paste(tile, (0, 0), inside)
rounded = square.convert("RGBA"); rounded.putalpha(inside)
save(rounded, "logo/getmymerch-icon.png", 512)
save(rounded, "favicon.png", 96)
save(square, "apple-touch-icon.png", 180)
# Home screen icons. Android cuts the maskable one into its own shape, so its art keeps clear of the edges.
save(rounded, "icon-192.png", 192)
save(rounded, "icon-512.png", 512)
emblem = trim(clear_white(square), 4)
mask = Image.new("RGBA", (1000, 1000), "white"); art = emblem.resize((620, round(emblem.height * 620 / emblem.width)), Image.LANCZOS)
mask.alpha_composite(art, ((1000 - art.width) // 2, (1000 - art.height) // 2)); save(mask.convert("RGB"), "icon-maskable.png", 512)
patch = backed(emblem, 14)
save(emblem, "logo/getmymerch-emblem.png", 640)
save(on_white(emblem), "logo/getmymerch-emblem.webp", 480, **webp)
save(patch, "logo/getmymerch-emblem-on-dark.png", 640)

# Artwork for the 3D pictures (tools/renders)
for im, name in ((full, "logo"), (emblem, "emblem"), (patch, "emblem-dark")):
    im.save(ROOT / f"tools/renders/{name}.png")
