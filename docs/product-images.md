# Product images

The product pictures are 3D renders made for GetMyMerch with Blender. They are not photographs, and no third-party pictures or models were used, so there is nothing to license.

## How one picture shows every colour

Each side of a product has three pictures in `public/products/`:

| File | Holds |
|---|---|
| `<name>-<side>-mask.webp` | The outline. Any colour is painted through it |
| `<name>-<side>-shade.webp` | Folds, stitching, highlights, and parts that keep their colour, such as steel lids |
| `<name>-<side>-shadow.webp` | The soft shadow behind |

The order is shadow, colour, artwork, shade. Light and folds therefore fall across the print. `-sm` versions are lighter copies for cards.

All of them are squares and count as 1000 units wide in the code, whatever their size in pixels.

## Remake or change them

The scripts are in `tools/renders/`. They need Python 3.11.

```bash
cd tools/renders
python3.11 -m venv .venv && .venv/bin/pip install -r requirements.txt
export PY=$PWD/.venv/bin/python

./render.sh mug bottle        # goods, about a minute each on 4 cores
./render.sh tee hoodie        # clothing, several minutes each; sews the cloth first
python ../brand/logo.py       # cuts out the logo for the scenes; needs pillow and numpy
./render.sh flatlay rail desk # homepage scenes
$PY export.py                 # writes the WebP files into public/
```

Clothing uses 4 to 5 GB of memory each. Run no more than two at once on a 16 GB machine.

| Script | Does |
|---|---|
| `cloth.py`, `sims.py` | Cut flat patterns, sew them around a body and let the cloth settle |
| `details.py` | Fabric texture, stitching, collars, cords |
| `make.py` | Renders clothing, and turns renders into mask and shade |
| `goods.py` | Models and renders the first twelve goods, and holds the shared shapes |
| `goods2.py` | Models and renders the other goods: bags, tech, home and more drinkware |
| `areas.py` | Draws every print area, surface and zone over its picture, to check a new product |
| `scenes.py` | The large homepage pictures |
| `export.py` | Shrinks and saves everything for the site |

## Backs that look like the front

Mugs, bottles, totes, notebooks and other products listed in `SAME_BEHIND` in `src/lib/surfaces.ts` have no back pictures. The front picture is shown mirrored, so a mug's handle moves to the other side.

## Use real photographs instead

Photograph the product in white or light grey on a plain background, straight on, filling the same frame. Then make the mask from its outline and the shade from its shadows, keep the file names, and check the print area in `catalog.ts` and the surface in `surfaces.ts`. The code does not need to change.
