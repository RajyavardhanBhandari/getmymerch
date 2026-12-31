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
