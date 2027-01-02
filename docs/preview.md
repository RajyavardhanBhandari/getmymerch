# The shareable preview

A copy of the store on Vercel, for showing people: **https://getmymerch.vercel.app**. It opens without signing in, and takes no real orders.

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

## How it is published

The Vercel project is `getmymerch`, in the team `rajyavardhanbhandaris-projects` on the free Hobby plan. It is connected to this repository.

- **The live link** shows the last production deployment. The first was made by hand from `feat/vercel-preview`.
- **A push to `main` publishes to the live link**, because `main` is the production branch. A push to any other branch only makes a private copy, which asks for a Vercel sign-in.
- **Commits without `vercel.json` are skipped.** The project's Ignored Build Step is `[ ! -f vercel.json ]`, so a `main` that lacks the preview settings cannot replace the live link. Keep `vercel.json` when merging `feat/vercel-preview`, and `main` then publishes the same preview by itself.
- **To publish another branch**, open its deployment in Vercel and choose Promote to Production.
- **To go back**, open an older production deployment in Vercel and choose Instant Rollback.

Supabase pauses a free project that is not used for about a week. That does not affect this link. Restore it in the Supabase dashboard before working on real orders.

## Turning it into the real store

The orders API (`server/`) runs on Cloudflare today. To take real orders on Vercel, it needs an entry point there, a replacement for Cloudflare's rate limit, and the keys in `.env.example`. Then change `buildCommand` in `vercel.json` to `npm run build`. Read [Checkout and payments](checkout.md) first.
