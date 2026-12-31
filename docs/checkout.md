# Checkout and payments

> Test mode. No real money can be taken yet. The Supabase database is ready. Razorpay is not connected, and the site is not deployed.

## The path of an order

1. The customer fills in the address on `/checkout/` and presses Pay.
2. The API checks every field, works out the price again and saves the order as `pending_payment`.
   If a discount code is on the order, the API asks the database what it takes off. See [Accounts, reorders and discount codes](accounts-and-discounts.md).
3. The original pictures are uploaded. Payment cannot start before they have arrived.
4. Razorpay's window opens. Card and UPI details are typed there and never reach us.
5. The API asks Razorpay for the state of the payment. Only a captured payment of the exact total makes the order `paid`.
6. The order page opens, and the cart is emptied of what was bought.

If the browser closes before step 5, Razorpay's webhook does the same job. Opening the order page also checks again. Pressing Pay twice never makes two orders, because the same cart and address keep one request id.

## Where things are

| File | Does |
|---|---|
| `src/components/checkout/` | Checkout page, order page, payment steps |
| `src/lib/checkout.ts` | Address rules, delivery charge, shapes shared by the pages and the API |
| `server/api.ts` | Every address below, and the rule for when an order is paid |
| `server/check-order.ts` | Checks a cart sent by a browser |
| `server/razorpay.ts`, `server/supabase.ts` | The two outside services |
| `server/worker.ts` | Entry point on Cloudflare, and the settings it needs |
| `supabase/migrations/` | Tables, database functions and the private picture store |

| Address | Does |
|---|---|
| `GET /api/checkout` | Says whether payment is open, and in test mode |
| `POST /api/discount` | Says what a discount code takes off |
| `POST /api/orders` | Saves an order, returns it with its private token |
| `GET /api/orders/:number` | Shows an order |
| `PUT` or `GET /api/orders/:number/files/:id` | Stores or returns a picture |
| `POST /api/orders/:number/pay` | Starts a payment |
| `POST /api/orders/:number/confirm` | Checks a payment with Razorpay |
| `POST /api/webhooks/razorpay` | Called by Razorpay |

All `/api/orders/:number` addresses need the order's token. Without it, the order looks as if it does not exist.

## Try it without accounts

```bash
NEXT_PUBLIC_DEMO_CHECKOUT=1 npm run dev
```

The real API code then runs inside the browser with a pretend payment window. Orders stay in that browser. **Never build the live site with this setting.**

## Connect the accounts (test mode)

1. **Supabase (done):** the project `GetMyMerch` (`vhwzmtnlcvztiimwykco`) runs in Mumbai on the free plan, with the orders and discounts migrations applied. Its address is `https://vhwzmtnlcvztiimwykco.supabase.co`. Create a secret key (`sb_secret_…`) for the API in Settings, API Keys. Supabase pauses free projects that are not used for a while. Check it is active before a test.
2. **Razorpay:** switch the dashboard to Test Mode and create an API key. The key id starts with `rzp_test_`.
3. **Cloudflare:** run `npx wrangler login`, then `npx wrangler secret put NAME` for each name in `.env.example`. Then `npm run build` and `npx wrangler deploy`.
4. **Razorpay webhook:** add `https://<your address>/api/webhooks/razorpay` with the events `payment.authorized`, `payment.captured` and `payment.failed`. Use the same secret as `RAZORPAY_WEBHOOK_SECRET`.
5. Place an order and pay with the UPI id `success@razorpay`. Try `failure@razorpay` too.

To run the API on your computer, copy `.env.example` to `.dev.vars`, fill it in, then run `npm run build` and `npx wrangler dev`.

Never put keys in the code, in a commit or in a chat.

Supabase's security check lists "RLS enabled, no policy" for every table. That is intended: only the API's secret key may reach them. A change to the database goes in a new file in `supabase/migrations/`, never in the old one.

## Before taking real money

- Confirm the prices and the delivery charge.
- Add the terms, privacy, refund and shipping pages. Razorpay asks for them before it approves live payments.
- Finish Razorpay's business verification, and set the live keys.
- Decide how staff see new orders. For now, that is the `orders` table in Supabase.
- Set `ALLOW_LIVE_PAYMENTS` to `yes`. Live keys are refused without it.

## Not built yet

Order emails or messages, tracking after payment, refunds from our side, GST invoices, cash on delivery, and clearing out unpaid orders with their addresses and pictures.

## What has been tested

`npm test` runs the real API and database code, with stand-ins for Razorpay and file storage that follow their documentation. The Worker has run in Cloudflare's local runtime. On the real Supabase project, a trial order went through every database function and was rolled back, and the public roles have no access. **The API itself has not yet talked to the real Razorpay or Supabase**, so finish the steps above before trusting it.
