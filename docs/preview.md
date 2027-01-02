# The shareable preview

A copy of the store on Vercel, for showing people. It opens without signing in, and takes no real orders.

## What works, and what is pretend

| Part | In the preview |
|---|---|
| Shop, product pages, design studio, prices, cart | Work as in the real store. Prices are estimates |
| Payment | A pretend window. No money can be taken |
| Sign-in | No email is sent. The code is always `123456` |
| Discount code | `TEST10` takes off 10% |
| Orders, accounts, saved designs, pictures | Stay in the visitor's own browser. Nobody else sees them, **including you** |
| Supabase | Not used. The preview holds no keys |

A notice at the top of every page says it is a preview, and Google is told not to list it.

## How it is built

`vercel.json` makes Vercel run `npm run build:preview`. That is the normal build with `NEXT_PUBLIC_DEMO_CHECKOUT=1`, and with the site's Vercel address so that shared links show a picture. No settings or keys have to be entered in Vercel.

To look at the same build on your computer:

```bash
npm run build:preview
npx serve out
```

## Turning it into the real store

The orders API (`server/`) runs on Cloudflare today. To take real orders on Vercel, it needs an entry point there, a replacement for Cloudflare's rate limit, and the keys in `.env.example`. Then change `buildCommand` in `vercel.json` to `npm run build`. Read [Checkout and payments](checkout.md) first.
