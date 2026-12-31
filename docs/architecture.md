# How the site is built

A static site made with Next.js 16, React 19, TypeScript and Tailwind 4. Every page is built in advance. Designing, pricing and the cart all run in the visitor's browser.

## Folders

```text
src/app/                 Pages and their addresses
src/components/          Everything visible
  home/                  Homepage sections
  studio/                The design studio
src/lib/                 Rules and data, no visuals
public/products/         Product pictures (see product-images.md)
public/scenes/           Large homepage pictures
tests/                   Rules that must stay true
tools/renders/           Scripts that make the product pictures
brand/                   Approved logos and brand guidelines
docs/                    These pages
```

`public/brand/` is copied from `brand/assets/` before each build, so it is not in Git.

## Pages

| Address | File in `src/app` | Main component |
|---|---|---|
| `/` | `(site)/page.tsx` | `HomeView` |
| `/shop/` | `(site)/shop/page.tsx` | `ShopView`. `/shop/#caps` opens one category |
| `/products/<slug>/` | `(site)/products/[slug]/page.tsx` | `ProductView` |
| `/studio/<slug>/` | `studio/[slug]/page.tsx` | `studio/Studio` |
| `/cart/` | `(site)/cart/page.tsx` | `CartView` |

## Files that matter most in `src/lib`

| File | Holds |
|---|---|
| `price-list.ts` | Every price, quality and print method |
| `catalog.ts` | Products, colours, sizes, print areas |
| `pricing.ts` | How a price is worked out, and the 100-piece limit |
| `design.ts` | What a design is, how it is placed, resized and moved between products |
| `templates.ts`, `shapes.tsx`, `fonts.ts` | Ready designs, icons and fonts |
| `cart.ts` | Cart lines and quantity pricing |
| `store.ts` | Everything remembered in the browser |
| `images.ts` | Checking uploads and removing plain backgrounds |
| `mockup.ts` | The picture people save or share |

## One picture component

`Garment.tsx` draws a product from its pictures and `ProductPreview.tsx` puts the artwork on it. The hero, cards, studio and cart all use them, so a design looks the same everywhere.

## What is stored, and where

Designs, artwork, chosen colours and the cart are saved in the visitor's browser (IndexedDB, database `getmymerch`). Uploaded files are kept in their original quality for the future print file. **Nothing is sent to a server.** Clearing browser data deletes it.

Artwork added on the homepage or in the shop is different: it shows on every product for that visit only and is not saved. A new visit starts with the sample designs. `saved.ts` decides what is kept.

Prices in the browser are for display. A future orders API must work out every total again from its own price list. `pricing.ts` has no browser code, so the API can use the same file.

## Not built yet

Orders API, payments, accounts, order tracking, quotes above 100 pieces, print files, admin panel, PDF artwork, legal pages.
