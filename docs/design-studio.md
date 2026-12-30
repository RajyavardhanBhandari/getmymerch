# Design studio

`src/components/studio/Studio.tsx` runs the five steps: Product, Artwork, Place, Quantity, Review. People can open them in any order.

## What it does

| Feature | Where |
|---|---|
| Upload PNG, JPG, WebP or SVG up to 25 MB, checked by content and not by name | `lib/images.ts` |
| Remove a plain background, keeping the original file | `lib/images.ts` |
| Text in 12 fonts, including Hindi, with curve, outline and any colour | `TextTools` in `Studio.tsx`, `lib/text.ts` |
| Ready designs to edit | `lib/templates.ts` |
| Icons and shapes | `lib/shapes.tsx` |
| Drag, resize, rotate, nudge with the keyboard, undo and redo | `studio/Stage.tsx` |
| Print quality warning from the file's real resolution at its printed size | `qualityOf` in `lib/design.ts` |
| Embroidery and engraving looks | `Finish` in `ProductPreview.tsx` |
| Warning when letters are too small to stitch (under 8 mm) | `StitchNote` in `Studio.tsx` |
| A different name on each piece, pasted from a sheet | `studio/Names.tsx` |
| Picture to save or share for approval | `lib/mockup.ts` |
| Move a finished design to another product | `carryTo` in `Studio.tsx`, `fitLayers` in `lib/design.ts` |

## What a design is

Two lists of layers, front and back. A layer is an image, text or a shape. Its position is the centre, measured **in millimetres from the top left of the print area**:

```ts
{ type: "text", text: "Hi", font: "space", color: "auto", x: 150, y: 90, w: 120, h: 40, rotation: 0 }
```

Because sizes are real, the same data gives the picture, the price and, later, the print file. `color: "auto"` means black or white, whichever reads better on the product colour.

Layers never leave the print area. `keepInside` shrinks or moves them back.

Curved text also stores `curve` (the bend in degrees, negative hangs down) and `run` (its length divided by its letter size). `arcOf` turns those into a circle and a box.

## Names on pieces

One text layer can change from piece to piece. The cart line keeps the design once, plus `names: { layerId, rows: [{ name, size }] }`. Quantity and sizes come from the rows. A long name is made smaller until it fits.

## Extend it

- **Ready design:** add an entry to `TEMPLATES`. Positions are in a 100 × 100 square, and the group is fitted to the product. Set `wide: true` if it suits caps, mugs and badges.
- **Icon:** import it from `lucide-react` in `lib/shapes.tsx` and add an `icon(...)` line. Lucide's ISC licence allows printing it on goods for sale. Check the licence before adding artwork from anywhere else.
- **Font:** add it in `lib/fonts.ts` with a line height tall enough for its letters. Use fonts whose licence allows printing, such as those on Google Fonts.

## Limits today

- The preview is flat. Artwork on mugs and bottles does not wrap around the side.
- Embroidery and engraving are imitations. The real stitch file is made by the embroiderer.
- The saved picture shows artwork in its own colours, without the stitched or engraved look.
- PDF, AI and CDR files are not accepted yet.
