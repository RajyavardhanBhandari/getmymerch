# Products and prices

> All prices, fabric details and size charts are placeholders chosen for the first versions. Replace them with your printing partner's figures.

## How a price is worked out

```text
price of one piece = product (by quality and quantity)
                   + print for each printed side (by method, print size and quantity)
```

- Prices are in rupees and include GST.
- A row of prices has five figures, for orders from **1, 5, 10, 25 and 50** pieces.
- A print is *small* up to 100 cm² (10 × 10 cm), *large* up to 1,500 cm² (30 × 50 cm) and *full* above that. The limits are `SMALL_PRINT_CM2` and `LARGE_PRINT_CM2`.
- The size is the box around the design. Pieces more than 4 cm apart count as separate prints and their boxes are added up, so a chest logo and a line at the hem are not charged as one giant print.
- The back is priced like the front, by its own size.
- `max` on a method is its largest single print. Embroidery stops at 1,200 cm² (30 × 40 cm). The studio and the server both refuse more.
- Colours and sizes of the same design count together towards the quantity.
- Orders above 100 pieces of one design need a quote (`MAX_DIRECT_QTY` in `pricing.ts`).

Example: 10 classic T-shirts at 180 gsm with one small DTF print cost ₹259 + ₹75 = ₹334 each.

## Encouraging larger orders

`BuyMore.tsx` holds both parts: `PriceLadder` (price and saving at each quantity) and `BuyMore` (the next lower price, with a button). Every figure comes from `priceBands` and `nextBreak` in `pricing.ts`, so they follow the price list by themselves. There are no countdowns, stock warnings or made-up discounts, and a saving is always measured against our own price for the smallest quantity.

## Change a price

Open `src/lib/price-list.ts` and edit the figures. For example:

```ts
"classic-t-shirt": [
  q("180", "Everyday", 180, "Mid-weight, for regular wear", [349, 299, 259, 229, 199]),
//   id     name        gsm  note                            1    5    10   25   50 pieces
```

- **Add a quality:** add another `q(...)` line. Any number works; three or four read best. The one named “Everyday” is chosen first.
- **Change a print method:** edit `METHODS` in the same file. `min` is the smallest order it is offered for.
- **Change delivery:** edit `DELIVERY` in the same file. `fee` is the charge and `freeFrom` is the order value that removes it. Both are placeholders.
- **Change the quantity steps:** edit `QTY_BREAKS`. Every price row must then have the same number of figures.

`npm test` fails if a price goes up with quantity, or a better quality costs less than a lower one. Some tests also check exact totals; update those when you change the T-shirt price on purpose.

## Print methods

| Method | From | Used on |
|---|---|---|
| DTF print | 1 piece | Clothing, hats, aprons, bags, mats, cushion, umbrella |
| Embroidery | 1 piece | Clothing, hats, aprons, backpack, patch |
| Screen print | 25 pieces | Clothing, aprons, bags, sipper, umbrella |
| UV print | 1 piece | Drinkware, stationery, badges, tech, home and gifts |
| Laser engraving | 1 piece | Steel drinkware, pens, notebooks, keychains, badges, tech, awards |

## Change a product

There are 52 products in nine types. They are in `ITEMS` in `src/lib/catalog.ts`. Colours are defined once in `C` at the top; add one there with its hex value, then list it on any product. No new pictures are needed for a new colour.

## Add a product

1. Add its pictures to `public/products/`. See [Product images](product-images.md).
2. Add the picture name to `GarmentKind`, and a new entry to `ITEMS`.
3. Set its print area: `w` and `h` in real millimetres, and `cx`, `top` and `scale` to place it on the picture, which is 1000 units wide. `scale` is units per millimetre.
4. Optionally add its whole surface, and what is in the way, to `lib/surfaces.ts`. If its back looks like its front, add it to `SAME_BEHIND` there and the front picture is used mirrored.
5. Add its qualities to `QUALITIES` in `price-list.ts` under the same slug.
6. Optionally add sample words in `samples.ts`, so the card is not blank.
7. Run `python tools/renders/areas.py` to see every print area (red), surface (blue) and zone (orange) drawn over its picture.
8. Run `python tools/search/pictures.py` to make its sharing picture.
9. Run `npm test`. It checks the pictures exist and the print area is on the product.
