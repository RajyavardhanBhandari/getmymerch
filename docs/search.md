# Getting found on Google

How the store is described to search engines, and what to do once it has a public address.

> **Google is told not to list the store yet.** It has no public address, and its prices are estimates that Google would show as real ones. The [launch steps](#launch-steps) switch listing on.

## What each page tells Google

| Page | Listed | Extra facts |
|---|---|---|
| Home, `/shop/`, `/custom/` | Yes | The home page names the store and its logo |
| `/shop/<type>/`, nine product types | Yes | Where the page sits in the shop |
| `/custom/<slug>/`, ten uses such as events | Yes | Where the page sits |
| `/products/<slug>/`, 52 products | Yes | Name, picture, price and where the page sits. The price is left out while the catalogue is a sample |
| `/studio/`, `/cart/`, `/checkout/`, `/order/` | Never | |

- Each listed page has its own title, description, address and sharing picture. The picture and title also appear when someone sends the link on WhatsApp or social media.
- `/sitemap.xml` lists the pages and product pictures. `/robots.txt` lets crawlers in everywhere except `/api/`. Private pages use `noindex` instead of a block in `robots.txt`, because a blocked page can still be listed by its address.
- **Reviews and ratings are never sent.** Google bans invented ones. Add them to `productData` only when real customers have reviewed that product.

## Where to change it

| To change | Edit |
|---|---|
| Titles and descriptions of home, shop and products | `src/lib/search.ts` |
| Words on a product type's page | `src/lib/categories.ts` |
| Pages for a use, such as events | `src/lib/occasions.ts` |
| Sharing pictures | Run `python tools/search/pictures.py` (needs Pillow) after adding a product or changing its first colour |

`npm test` fails when a title or description is repeated or too long, a sharing picture is missing, or an occasion page links to something that is not sold.

### Add a page for a use

Add an entry to `OCCASIONS`. It appears at `/custom/<slug>/`, on the ideas page, in the footer, in the sitemap and on the products it recommends. Two rules:

- **It needs its own advice, products and questions.** Google treats sets of near-identical pages, such as one per city, as [doorway abuse](https://developers.google.com/search/docs/essentials/spam-policies) and may hide the whole site.
- **Say only what the store does.** Never type a price, a delivery time or a customer count. Prices are worked out from the price list.

Changing the `slug` of a page that is already public breaks its links and its place in Google.

## Launch steps

1. **Get the prices right.** Replace the estimates, then set `IS_SAMPLE_CATALOG` to `false` in `src/lib/catalog.ts`. See [Products and prices](products-and-prices.md).
2. **Build with the real address.** Set this as a build variable, on Cloudflare or before the command:
   ```bash
   NEXT_PUBLIC_SITE_URL=https://your-domain.in npm run build
   ```
   Without both steps, every page says `noindex`.
3. **Check it.** Open the page source of the live home page. `noindex` must be gone and `canonical` must show your domain. Open `/robots.txt` and see the sitemap line.
4. **Open [Google Search Console](https://search.google.com/search-console)** and add your domain. Choose *Domain* and add the DNS record it gives you. If you choose *URL prefix* and the HTML tag instead, set the tag's code as `NEXT_PUBLIC_GOOGLE_VERIFICATION` and build again.
5. **Submit the sitemap.** In Search Console, open Sitemaps and enter `sitemap.xml`.
6. **Ask for the main pages first.** Paste the home page, `/shop/t-shirts/` and `/custom/t-shirts-for-events/` into URL Inspection and choose Request indexing.
7. **Test a product** with the [Rich Results Test](https://search.google.com/test/rich-results). It should find a product and a breadcrumb.
8. **Optional: [Google Merchant Center](https://merchants.google.com)**, for free listings on the Shopping tab. It asks for your delivery charge, returns policy and contact details, so the legal pages must exist first.

Use one address only. Redirect `www` to the bare domain or the other way round, in Cloudflare.

New sites usually take days to weeks to appear, and nobody can promise a position. After a month, look at *Performance* in Search Console: the searches people really used show which page to improve or add next.
