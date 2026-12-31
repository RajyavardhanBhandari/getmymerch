# Design studio

`src/components/studio/Studio.tsx` runs the five steps: Product, Artwork, Place, Quantity, Review. People can open them in any order.

## What it does

| Feature | Where |
|---|---|
| Upload PDF, SVG, PNG, JPG or WebP up to 25 MB, checked by content and not by name | `lib/images.ts`, `lib/file-type.ts` |
| Read PDF and Illustrator logos, without the empty paper around them | `lib/pdf.ts` |
| Clear a plain background, by itself when it is white | `lib/images.ts` |
| Cut the subject out of a photo | `lib/cutout.ts` |
| Text in 12 fonts, including Hindi, with curve, outline and any colour | `TextTools` in `Studio.tsx`, `lib/text.ts` |
| Ready designs to edit | `lib/templates.ts` |
| Icons and shapes | `lib/shapes.tsx` |
| Drag, resize, rotate, nudge with the keyboard, undo and redo | `studio/Stage.tsx` |
| Blurry picture warning on the product, with a button that fixes the size | `qualityOf` in `lib/design.ts`, `lib/pixels.ts` |
| Embroidery and engraving looks | `Finish` in `ProductPreview.tsx` |
| Warning when letters are too small to stitch (under 8 mm) | `StitchNote` in `Studio.tsx` |
| A different name on each piece, pasted from a sheet | `studio/Names.tsx` |
| Picture to save or share for approval | `lib/mockup.ts` |
| Move a finished design to another product | `carryTo` in `Studio.tsx`, `fitLayers` in `lib/design.ts` |

## What a design is

Two lists of layers, front and back. A layer is an image, text or a shape. Its position is the centre, measured **in millimetres from the top left of the usual print area**:

```ts
{ type: "text", text: "Hi", font: "space", color: "auto", x: 150, y: 90, w: 120, h: 40, rotation: 0 }
```

Because sizes are real, the same data gives the picture, the price and, later, the print file. `color: "auto"` means black or white, whichever reads better on the product colour.

Layers never leave the printable surface. `keepInside` shrinks or moves them back.

## Where a design can go

Each side has two boxes, and sometimes a few zones:

| | What it is | Where it is set |
|---|---|---|
| Usual print area | Where new artwork lands, and where positions are measured from | `areas` in `lib/catalog.ts` |
| Surface (`area.full`) | Everything that can be printed, almost seam to seam. The dashed line in the studio | `lib/surfaces.ts` |
| Stop zone | Buttons, a collar, a zip, the cut-away sides of an apron. Hatched in the studio, left out of every picture, with a note and “Move it clear” | `zones` in `lib/surfaces.ts` |
| Seam zone (`seam: true`) | A pocket or a fold. Printing on it is fine. Crossing its edge gives a note | `zones` in `lib/surfaces.ts` |

A position can be negative, because the surface starts above and to the left of the usual print area. That keeps older designs exactly where they were.

Positions come from `presetsFor` and `placeAt`. Clothing has left chest, right chest and full front, or upper back and full back. “Full” fills the biggest part with nothing in the way (`clearPart`). `moveLayers` keeps the spot when a design goes from one garment to another, and uses the usual place anywhere else.

The server checks the same surface and refuses anything outside it.

Curved text also stores `curve` (the bend in degrees, negative hangs down) and `run` (its length divided by its letter size). `arcOf` turns those into a circle and a box.

## Names on pieces

One text layer can change from piece to piece. The cart line keeps the design once, plus `names: { layerId, rows: [{ name, size }] }`. Quantity and sizes come from the rows. A long name is made smaller until it fits.

## Artwork files

Everything here happens in the visitor's browser. No picture leaves it before an order.

**PDF.** Mozilla's PDF.js draws the first page that has something on it, see-through and cropped to the artwork. A PDF of shapes and text counts as sharp at any size. If it holds a picture, the picture's own pixels decide the print quality. Illustrator (`.ai`) files saved with PDF content work the same way. The original file goes with the order.

**Blurry pictures.** Print quality is the dots per inch at the printed size: 200 or more is great, 120 to 199 is soft, less is too blurry. Pixel counts can mislead, because a small picture can be enlarged. `sharpness` therefore measures how wide the crispest edges are at real size, and counts an enlarged picture as the small one it came from. It cannot see enlarging that leaves hard square blocks.

**Backgrounds.** `backdropOf` looks at the outermost pixels.

- White: cleared straight away, with a tick box to keep it.
- Another plain colour: a tick box, because the colour may be part of the logo.
- Anything else: “Cut out the subject”. The model in `public/models` runs in a worker (`public/workers/cutout.js`) and finds the subject, then `refineMask` moves the cut onto the real edges. The result is a new full-size PNG and is what gets printed. The photo is kept, so the background can come back.

PDF.js (about 0.6 MB as a download) and the cut-out tool (about 8 MB) load only when someone uses them. `scripts/copy-brand-assets.mjs` copies them from `node_modules` to `public/vendor`, so they are updated like any package. Cloudflare's free plan allows files up to 25 MB, and the largest here is 15 MB.

## Extend it

- **Ready design:** add an entry to `TEMPLATES`. Positions are in a 100 × 100 square, and the group is fitted to the product. Set `wide: true` if it suits caps, mugs and badges.
- **Icon:** import it from `lucide-react` in `lib/shapes.tsx` and add an `icon(...)` line. Lucide's ISC licence allows printing it on goods for sale. Check the licence before adding artwork from anywhere else.
- **Font:** add it in `lib/fonts.ts` with a line height tall enough for its letters. Use fonts whose licence allows printing, such as those on Google Fonts.

## Limits today

- The preview is flat. Artwork on mugs and bottles does not wrap around the side.
- Embroidery and engraving are imitations. The real stitch file is made by the embroiderer.
- The saved picture shows artwork in its own colours, without the stitched or engraved look.
- CorelDRAW (CDR) and EPS files are not accepted. People can save them as PDF.
- Only one page of a PDF is used. The studio says which.
- Cut-outs can miss thin details such as whiskers or loose hair, and cannot be touched up by hand yet.
