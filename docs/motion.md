# Motion

The shop pages move as people scroll, point and click. The rules that keep this from slowing the store down or getting in the way of an order:

1. **The page comes first.** `src/lib/motion.ts` is a separate file that loads when the browser is idle. Without it, everything is already in place and readable.
2. **Only cheap changes.** Motion uses transforms, opacity and clipping. It never changes layout. Positions are read once per frame, together, and only for things on screen.
3. **The studio, the cart and checkout stay still.** `Motion` is not in the studio or checkout layouts and skips `/cart/`. Colour changes and the slide between pages are the only motion they share. Clicks on buttons, fields, links and the T-shirt turntable never trigger effects.
4. **People can turn it off.** With "reduce motion" switched on in the device settings, nothing moves by itself, the turntable is one screen tall and marquees become rows to swipe. Each marquee also has a pause button.

## Where to find it

| What people see | How it works | Where |
| --- | --- | --- |
| Hero ring draws itself, products swing out | CSS on load | `.sweep`, `.fly-out` in `globals.css` |
| Hero products travel round the T-shirt | `data-scroll="leave"` | `Hero.tsx`, `.orbit` |
| Things tip towards the pointer | `data-tilt` with class `tilt`; strength in `--lean` | cards, hero, studio tiles |
| Cards and tiles stand up into place | `data-rise`, once, only for things below the first screen | `[data-rise]` |
| Pictures drift inside their frames | `data-scroll` with `drift-x` or `drift-y` | `Scenes.tsx` |
| Orange stitches under the header follow the scroll | CSS scroll timeline; browsers without it show nothing | `.sewn` |
| T-shirt turns through a full circle | 40 pictures drawn on a canvas; scroll, drag or arrow keys | `Turntable.tsx`, `turn.ts` |
| Products and reviews drift sideways, faster while scrolling | CSS animation; it rests off screen, on hover and when paused | `Marquee.tsx` |
| A stamp and small merch shapes on empty space | click handler | `stamp()` in `motion.ts` |
| A paid order: the product drops in, a ring is stitched round it, the tick is drawn | CSS on load | `.drop-in`, `.ring-sew`, `.tick-in`, `OrderPage.tsx` |
| The test payment slides up on phones | CSS on open | `.sheet`, `usePayment.tsx` |
| A drum of products that rolls with the scroll or by dragging | `data-scroll`, CSS 3D; `--hand` holds the drag | `Ring.tsx`, `.ring-*` |
| Four prints being made | CSS loops with one shared clock; `data-play` rests them off screen | `Methods.tsx`, `.make-*` |
| The hero tries on ideas | every 3.6 s until someone types, uploads or picks a colour | `Hero.tsx` |
| A new colour spreads through the fabric | CSS on change | `.dye`, `Garment.tsx` |
| Pages slide on phones and are drawn across on larger screens | React `ViewTransition` around each page | `Page.tsx`, `::view-transition-*(.page)` |
| A product picture grows from its card into the product page, and glides when the shop is filtered | shared name `picture-<slug>` | `ProductCard.tsx`, `ProductView.tsx` |
| Going back slides the other way on phones | made by hand, because browsers skip transitions there | `trail.ts` |

`data-scroll` puts progress on the element as `--p`, from 0 to 1. Left empty, it runs from entering the screen to leaving it. `pin` runs through a tall section, and `leave` runs from the top of the page until the element has gone.

## Keeping it fast

- Product pictures outside the first screen are `lazy`: they draw nothing until they are about half a screen away (`src/lib/near.ts`). Rows that move sideways carry `data-near`, so their contents arrive together.
- The hero starts with the 480 px pictures and swaps in the sharp ones after loading, or after the first scroll on phones.
- Styles are inside the page (`inlineCss`), which saves a request before the first paint.

Measured on 31 December 2026 at version 0.6.0 with Lighthouse 12, phone profile, from a local server that compresses files. With the slow connection and processor really applied, the homepage scored 91 to 95 in three runs (main picture at 1.1 s, no layout shift) and a page for a search 98 (main picture at 0.9 s). At 0.5.0 the shop scored 95 (main picture at 1.6 s). At 0.5.0, Lighthouse's default simulated run gave the homepage 86, with 1.5 s and 4.2 s. Scrolling on a processor slowed four times ran at a median of 16.9 ms a frame, which is 60 a second. Measure again on the real address after going live, and after any change to the first screen.

## The turning T-shirt

The frames in `public/spin/` come from the same 3D model as the product pictures. Larger screens load the 800 px set and phones the 480 px set, only when the section is about a screen away. Every eighth frame arrives first, so a slow connection still gets a full turn early.

To make them again:

```bash
cd tools/renders
RES=840 SPP=16 FRAMES=40 python spin.py     # about 8 minutes on 4 cores
python export_spin.py ../../public/spin
```

If you change the number of frames, change `TURN_FRAMES` in `src/lib/turn.ts` too.

## Reviews

Real reviews go in `REVIEWS` in `src/lib/reviews.ts`, with the customer's permission. Until there is one, the live site leaves the section out. Previews can show clearly marked sample cards by building with `NEXT_PUBLIC_SAMPLE_REVIEWS=1`. Never set that on the live site.
