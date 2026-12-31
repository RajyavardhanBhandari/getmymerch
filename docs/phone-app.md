# The phone version

On a phone the website looks and behaves like an app, but it stays a website: no store, no download, one codebase.

| Part | What it does | Where |
| --- | --- | --- |
| Tab bar | Home, Shop, Design, Cart and More, within thumb reach. Product pages show the price and the design button there instead | `TabBar.tsx` |
| Panels | Slide up from the bottom. Drag down, tap outside, or press Close or Back to put them away. On larger screens they are centred boxes | `app/Sheet.tsx` |
| Page slide | The next page comes in from the right and the last one comes back from the left | `app/Page.tsx`, `trail.ts` |
| Header | A Back arrow on every page except the homepage | `Header.tsx` |
| Shop | Search and product types stay at the top. Colour and order open in a panel. Choices are kept when you come back | `ShopView.tsx` |
| Product page | Swipe between front, back and close up | `ProductView.tsx` |
| Studio | The product stays in view while the controls scroll. “All products” opens a panel | `studio/ProductPicker.tsx` |

## On the home screen

`src/app/manifest.ts` lets people add the store to their home screen, where it opens full screen with our icon. On Android, “Add to home screen” appears under More once the browser allows it. Safari has no such button, so iPhones get a short instruction instead (`src/lib/install.ts`).

This needs the live address with HTTPS. It does not work inside a preview link.

The icons are cut from the approved icon by `tools/brand/logo.py`. `icon-maskable.png` has wide margins, because Android trims icons to its own shape.

## Adding a page

Wrap what the route returns in `<Page>`, or it will appear without the slide. To open something small, use `<Sheet title="…" onClose={…}>` rather than a new page.
