"""Makes the plain pictures that Google and chat apps show: one square JPG per product, and one wide one for the site.

Pages draw products from layers, which Google cannot index and chat apps cannot open. Run from the repository root:
    python tools/search/pictures.py
Needs Pillow and Node.
"""
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

OUT = Path("public/share")
SIZE = 1200
SOFT = (244, 244, 245, 255)

LIST = "import('./src/lib/catalog.ts').then(m => console.log(JSON.stringify(m.PRODUCTS.map(p => ({slug: p.slug, kind: p.kind, hex: p.colours[0].hex})))))"


def layer(kind: str, name: str) -> Image.Image:
    return Image.open(f"public/products/{kind}-front-{name}.webp").convert("RGBA").resize((SIZE, SIZE), Image.LANCZOS)


def product(kind: str, hex_colour: str) -> Image.Image:
    """The same layers, in the same order, as src/components/Garment.tsx."""
    page = Image.new("RGBA", (SIZE, SIZE), SOFT)
    page.alpha_composite(layer(kind, "shadow"))
    # An SVG mask uses brightness times opacity.
    mask = layer(kind, "mask")
    cut = Image.composite(mask.convert("L"), Image.new("L", mask.size, 0), mask.getchannel("A"))
    page.paste(Image.new("RGBA", page.size, hex_colour), (0, 0), cut)
    page.alpha_composite(layer(kind, "shade"))
    return page.convert("RGB")


def save(picture: Image.Image, name: str) -> None:
    picture.save(OUT / f"{name}.jpg", quality=82, optimize=True, progressive=True)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    products = json.loads(subprocess.run(["node", "-e", LIST], capture_output=True, text=True, check=True).stdout)
    for p in products:
        save(product(p["kind"], p["hex"]), p["slug"])
    save(ImageOps.fit(Image.open("public/scenes/flatlay.webp").convert("RGB"), (1200, 630), Image.LANCZOS), "getmymerch")
    print(f"{len(products) + 1} pictures in {OUT}")
