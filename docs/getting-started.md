# Getting started

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm install
npm run dev      # http://localhost:3000, updates as you edit
```

The site needs no secrets. With `npm run dev`, checkout says that payment is not open, because the orders API is not running. To try a whole purchase with pretend payments:

```bash
NEXT_PUBLIC_DEMO_CHECKOUT=1 npm run dev
```

To run the real API, see [Checkout and payments](checkout.md).

## Check it

| Command | Checks |
|---|---|
| `npm test` | Orders and payments on a real Postgres engine, prices, print areas, cart rules, design moves between products, and that every product has its pictures |
| `npm run typecheck` | Types |
| `npm run lint` | Code rules |
| `npm run build` | That every page can be built. The finished site goes to `out/` |

Run all four before a release.

## Publish it

The build is a folder of plain files, with a small orders API beside it. Any static host can show the pages, but checkout needs Cloudflare. The plan is Cloudflare's free plan, set up in `wrangler.jsonc`:

```bash
npm run build
npx wrangler login     # once, opens the browser
npx wrangler deploy
```

To publish on every push instead, connect the repository in the Cloudflare dashboard under Workers and Pages. Use `npm run build` as the build command and `npx wrangler deploy` as the deploy command.

The real store has **not been published yet**. Only the preview below is public.

To share a preview with pretend payments on Vercel, see [The shareable preview](preview.md).

## Before taking real orders

- Replace the placeholder prices, fabric details and size charts. See [Products and prices](products-and-prices.md).
- Set `IS_SAMPLE_CATALOG` to `false` in `src/lib/catalog.ts` to remove the notice at the top.
- Build with the real address and set up Search Console. See [Getting found on Google](search.md).
- Connect Razorpay and the Supabase key, and place a test order. See [Checkout and payments](checkout.md).
- Confirm the delivery charge, and build print files and order emails.
- Add the legal pages: terms, privacy, refunds and shipping.
