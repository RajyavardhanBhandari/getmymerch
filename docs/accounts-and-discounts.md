# Accounts, reorders and discount codes

## Discount codes

Customers add a code on the checkout page. **No codes exist until you add one**, and there is no admin page yet, so codes are rows in the `discount_codes` table in Supabase. Money there is in paise: ₹100 is `10000`.

To add one, open the project's SQL editor and change this example to what you want:

```sql
insert into public.discount_codes (code, kind, value, max_off, min_subtotal, ends_at, max_uses, note)
values ('EXAMPLE10', 'percent', 10, 50000, 99900, '2027-02-01 00:00+05:30', 200, 'What this code is for');
```

| Column | Means |
|---|---|
| `code` | 3 to 20 capital letters and digits. Customers can type small letters |
| `kind`, `value` | `percent` and 1 to 100, or `amount` and paise |
| `max_off` | The most a percentage takes off. Empty for no cap |
| `min_subtotal` | Products must cost at least this much |
| `starts_at`, `ends_at` | When it works. Empty `ends_at` means it never ends |
| `max_uses` | Paid orders in total. Empty for no limit |
| `max_per_customer` | Paid orders for one phone number or email. 1 unless you change it; `null` for no limit |
| `first_order_only` | `true` refuses anyone who has a paid order |
| `active` | Set to `false` to switch it off at once |

How it behaves:

- One code per order. It comes off the products, in whole rupees, and never off the delivery charge.
- Free delivery goes by the price before the discount.
- At least ₹1 is always left to pay, because Razorpay cannot take a payment of nothing.
- The database decides, in `quote_discount`. It is asked when the code is typed, when the order is made and when payment starts.
- Only paid orders use a code up. If several people have the payment window open for the last use, each of them still gets it, so a limit can be passed by a few.

In previews, the only code is `TEST10`, which takes off 10%.

## Accounts

Nobody needs an account to design, order or open an order. An account adds three things: saved designs on every device, all orders in one place, and a checkout that is already filled in.

There are no passwords. The customer types an email address, gets a code there and types it in. A new address makes a new account.

- **Supabase Auth only sends and checks the code.** The API then starts its own session of 60 days in a cookie that scripts cannot read. The database stores a hash of it.
- **The browser never talks to the database.** Accounts did not open any table to the public. Every query uses the id of the signed-in customer.
- **Guessing is limited.** One address gets 6 codes and 20 tries an hour. Someone could use up another person's tries, who then waits until the next hour.
- **Orders join an account** when they are placed while signed in, or at sign-in when this browser holds their private link. An email address typed on an order proves nothing, so it is not enough.
- **Signing out** removes the order links and address from that browser. The cart and the open designs stay.

### Saved designs

Save in the design studio puts the design in the account under a name. Opening it on the account page puts it back in the studio, and Undo there brings back what it replaced. Saving again offers to change the same design or make a new one.

Each picture is stored as two private files in the `order-artwork` bucket, under `customers/<customer>/`: the untouched original for printing, and the whole screen copy with any cut-out. Pictures no saved design uses are deleted. One customer can keep 100 designs and 250 MB. Supabase's free plan has 1 GB for everyone together, so watch it as customers join.

### Order again

The button is on a paid order and on the account page. It puts the same products, sizes, names and pictures in the cart and opens checkout with the same address. The price is today's, and the button shows it. What is no longer sold is left out and named. If other things are in the cart, the cart opens first, so nobody pays for something they forgot. Discount codes are not carried over.

### Where things are

| File | Does |
|---|---|
| `src/components/account/` | Account page, sign-in, Save in the studio, Order again |
| `src/lib/account/client.ts` | How the pages call the account addresses |
| `src/lib/order/again.ts` | Turns an old order into cart lines, and brings its pictures back |
| `server/account.ts` | Every address below, and the limits |

| Address | Does |
|---|---|
| `GET /api/account` | Who is signed in |
| `POST /api/account/code` | Emails a code |
| `POST` or `DELETE /api/account/session` | Signs in or out |
| `GET` or `POST /api/account/orders` | Lists orders, or adds ones made before signing in |
| `GET /api/account/designs` | Lists saved designs |
| `PUT` or `DELETE /api/account/designs/:id` | Saves or deletes one |
| `PUT` or `GET /api/account/files/:id` and `…/:id/screen` | The original and the screen copy of a picture |

### Before customers can sign in

1. **Database:** apply `supabase/migrations/20261231050100_accounts.sql`. The discounts migration is already applied.
2. **An email sender.** Supabase's built-in one only writes to your own team, a few times an hour. Add a sender such as Resend, Brevo or Amazon SES in Supabase under Authentication, SMTP. You need a domain you own.
3. **The emails must show a code.** Under Authentication, Email Templates, change both "Magic link or OTP" and "Confirm sign up" to include `{{ .Token }}`, and take the link out:

   ```html
   <h2>Your GetMyMerch code</h2>
   <p>Type this code in the store: <strong>{{ .Token }}</strong></p>
   <p>If you did not ask for it, you can ignore this email.</p>
   ```
4. Keep the code at six digits, and "Confirm email" switched on.

In previews no email is sent, the code is always `123456`, and the account stays in that browser.

### Not built yet

Changing the email address, deleting an account from the page, a list of several addresses, and an admin page for codes. To delete an account, delete the user in Supabase under Authentication, then the folder `customers/<customer>/` in the bucket. Its orders stay, without an owner.

### What has been tested

`npm test` runs the real API and SQL with stand-ins for email and file storage. The whole journey was tried in a phone-sized browser against the preview build. **No code has been sent by the real Supabase yet.**
