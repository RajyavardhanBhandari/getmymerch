# Getting started

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm install
npm run dev      # http://localhost:3000, updates as you edit
```

There are no secrets or environment variables. The site has no server yet.

## Check it

| Command | Checks |
|---|---|
| `npm test` | Prices, print areas, cart rules, design moves between products, and that every product has its pictures |
| `npm run typecheck` | Types |
| `npm run lint` | Code rules |
| `npm run build` | That every page can be built. The finished site goes to `out/` |

Run all four before a release.

## Publish it

The build is a folder of plain files, so any static host works. The plan is Cloudflare's free plan, set up in `wrangler.jsonc`:

```bash
npm run build
npx wrangler login     # once, opens the browser
npx wrangler deploy
```

To publish on every push instead, connect the repository in the Cloudflare dashboard under Workers and Pages. Use `npm run build` as the build command and `npx wrangler deploy` as the deploy command.

The site has **not been published to a public address yet**.

## Before taking real orders

- Replace the placeholder prices, fabric details and size charts. See [Products and prices](products-and-prices.md).
- Set `IS_SAMPLE_CATALOG` to `false` in `src/lib/catalog.ts` to remove the notice at the top.
- Build the orders API, payments and print files. None of these exist yet.
- Add the legal pages: terms, privacy, refunds and shipping.
