# Decisions

Newest last. Add an entry when a choice would puzzle someone later.

| # | Date | Decision | Why |
|---|---|---|---|
| 1 | Dec 2026 | Build a static site, with no server until orders need one | Hosting stays free until there is real traffic |
| 2 | Dec 2026 | Plan for Cloudflare for hosting, and Supabase for orders and accounts later | Both have free plans that suit the early stage |
| 3 | Dec 2026 | Keep products and prices in code files, shaped like database rows | No admin panel is needed yet, and the rows can move to a database later |
| 4 | Dec 2026 | Save designs as data in millimetres, not as pictures | One design can give the preview, the price and the print file |
| 5 | Dec 2026 | Keep designs and the cart in the visitor's browser | No account is needed, and no artwork is stored by us before an order |
| 6 | Dec 2026 | Never ask for a phone number or account before showing a design | Seeing the product is what convinces people. PrintMine asks for a mobile number first |
| 7 | Dec 2026 | Make our own 3D product pictures | We own them, they match each other, and any colour works without a new picture |
| 8 | Dec 2026 | No reviews, order counts, ratings or delivery promises until they are real | Invented claims mislead people and break the brand rules |
| 9 | Dec 2026 | Draw embroidery and engraving in the preview | The finish changes how a design looks, so people should see it before choosing |
| 10 | Dec 2026 | Run the orders API as a Cloudflare Worker beside the static pages | Pages stay free and fast, and only `/api/` runs code |
| 11 | Dec 2026 | Ask Razorpay for every payment's state, and never believe the browser or a webhook's contents | An order can then only become paid when the money is really there |
| 12 | Dec 2026 | Upload the artwork before payment, not after | A paid order without its pictures could not be printed |
| 13 | Dec 2026 | Open orders with a private link, with no account | Buying stays quick. The secret is after `#`, so it never reaches server logs |
| 14 | Dec 2026 | Keep live payments off until `ALLOW_LIVE_PAYMENTS` is `yes`, even with live keys | Real money needs a deliberate second step |
| 15 | Dec 2026 | Let previews run the real API code inside the browser | The whole purchase can be tried before any account exists |
| 16 | Dec 2026 | Make the phone version an app-like website, not a store app | One codebase, no app store fees or reviews, and customers can still keep it on the home screen |
| 17 | Dec 2026 | Use the browser's own page transitions | They move two still pictures, so they add almost no code and never slow a page load |
| 18 | Dec 2026 | Cut out photos on the visitor's own device with a small open model | No cost for each picture, and nobody's photo leaves their phone. The model's licence allows commercial use |
| 19 | Dec 2026 | Save a cut-out as a new PNG, not as an instruction | The printer gets exactly the picture the customer approved |
| 20 | Dec 2026 | Clear only white backgrounds without asking | Another colour is often part of the logo |
| 21 | Dec 2026 | Keep the store out of Google until it has a real address and real prices | Google would show our estimates as offers, and a preview could be listed in place of the shop |
| 22 | Dec 2026 | Write ten different pages for what people search for, not one template per city or keyword | Google hides sites that publish near-copies, and people need real advice |
| 23 | Dec 2026 | Give each product type its own address | Google does not list the part of an address after `#` |
| 24 | Dec 2026 | Sign in with an emailed code, and no password | Nothing to forget or steal, and the same step makes the account |
| 25 | Dec 2026 | Keep our own session in the API, and leave the database closed to signed-in browsers | One door to customers' addresses and pictures is easier to guard than rules on every table |
| 26 | Dec 2026 | Let only the database decide what a discount code takes off | One place holds the rules, and it is the place that knows who used a code |
| 27 | Dec 2026 | Reorder at today's prices | Costs change, and the button shows the price before anyone taps it |
| 28 | Dec 2026 | Keep the usual print area as the place positions are measured from, and add the whole surface around it | Every saved design and order stays exactly where it was |
| 29 | Dec 2026 | Leave buttons, collars and zips out of the print, and only warn about pockets and folds | The first cannot be printed at all. The second can, but may show a line |
| 30 | Dec 2026 | Add up prints that are far apart, instead of one box around everything | Two small logos should not cost as much as one giant print |
| 31 | Jan 2027 | Share a preview on Vercel where everything is pretend and stays in the browser | People can try the whole store before Razorpay, email and real prices exist, and no keys or personal details are at risk |
