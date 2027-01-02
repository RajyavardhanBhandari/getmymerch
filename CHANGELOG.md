# Changelog

Newest first. See [Contributing](CONTRIBUTING.md) for how versions are numbered.

## Unreleased

### Added
- A shareable preview on Vercel with pretend payments and sign-in, built with `npm run build:preview`.

## 0.8.0 (31 December 2026)

### Added
- Every product page shows what each quantity saves. Tap a quantity to see the total.
- The studio and the cart say what the next quantity price is, what it adds to the total, and add the pieces with one tap.
- The size chart can be opened in the studio, where sizes are chosen.

### Changed
- The size chart stays closed until it is tapped.

## 0.7.0 (31 December 2026)

### Added
- Print anywhere on a product, almost from seam to seam, instead of inside one small box. A polo now has its whole front and back.
- Backs for 22 more products, including mugs, bottles, bags, cushions and notebooks.
- Buttons, collars and zips are hatched and left out of the print, with a button that moves a design clear of them. Pockets and folds give a note.
- Right chest, upper back, full front and full back positions.
- “Print on the back too” with its price, and one tap to use the front design on the back.
- A rate for full-size prints above 30 × 50 cm, and a largest size for embroidery.

### Changed
- Pieces of a design that are far apart are priced as separate prints, not as one box around them all.
- A design keeps its spot when it moves from one garment to another.
- Zoom goes to the selected piece, so a small chest logo is easy to handle.

## 0.6.0 (31 December 2026)

### Added
- PDF and Illustrator logos in the studio. Empty paper around the logo is cropped away.
- A warning on the product when a picture is too blurry to print, with a button that sets the largest good size. Small pictures that were enlarged are caught too.
- White backgrounds are cleared by themselves, and photos of people, pets and things can be cut out with one tap. It all runs on the visitor's device.
- Accounts: sign in with an emailed code, no password. Orders are kept together, and checkout fills itself in.
- Save in the design studio, and open saved designs with their pictures on any device.
- Order again: one tap from a paid order to a filled-in checkout, at today's prices.
- Discount codes at checkout, with limits, dates and a minimum. The server and database decide what a code takes off.
- GitHub runs the types, lint, tests and a full build on every pull request.
- Ten pages for what people search for, such as custom T-shirts for events, college fests, company T-shirts, sports teams, welcome kits and gifts. Each has its own advice, products, questions and worked prices.
- A page for each of the nine product types, with advice on choosing.
- Titles, descriptions, sharing pictures, breadcrumbs, a sitemap and product facts for Google. Listing stays off until the store has its address and real prices. See `docs/search.md`.

### Changed
- The footer links to product types and ideas instead of all 52 products.

### Fixed
- “UV print” and “USB drive” keep their capitals inside sentences.
- The cart could keep items that were just paid for when the page changed very quickly.

## 0.5.0 (31 December 2026)

### Added
- 36 more products, 52 in total: oversized, long-sleeve and kids T-shirts, a zip hoodie, hats, an apron, bags, drinkware, desk goods, tech, home goods, gifts and a joining kit. Each has its own 3D pictures, real print area, colours, qualities and prices.
- Phone version that works like an app: a tab bar with More, panels that slide up and can be dragged away, pages that slide in and back, swipeable product pictures, and an icon and full screen from the home screen.
- A 3D drum of products on the homepage that rolls with the scroll or a drag.
- Short looping pictures that show how each print method is made.
- New colours spread through the fabric, the hero tries on ideas until someone adds their own, and product pictures grow from the shop into the product page.
- Checkout: contact and delivery details, delivery charge, and a Pay button that stays in reach on phones.
- Orders API: works out every price again, saves the order with its original artwork, and confirms payments with Razorpay. Test mode only.
- The orders database, set up in Supabase and closed to the public.
- An order page with a private link, an animated confirmation, and a way to pay again after a declined payment.
- A preview mode (`NEXT_PUBLIC_DEMO_CHECKOUT=1`) to try a whole purchase without any account.
- 12 tests for orders and payments, run on a real Postgres engine. See `docs/checkout.md`.

### Changed
- The cart shows the delivery charge and leads to checkout.
- The shop remembers its filters when someone comes back from a product, and search and product types stay in reach.
- The studio shows similar products first, with all 52 in a panel.
- Phones see the product above the controls on the homepage.

## 0.4.0 (31 December 2026)

### Changed
- The approved GetMyMerch logo and icon replace the earlier SVG versions on the site, in the browser tab, on saved design pictures and in every 3D picture. The ® sign is left out because the name is not registered.
- Logo files are cut from the masters in `brand/master` by `tools/brand/logo.py`.

## 0.3.1 (31 December 2026)

### Fixed
- An uploaded picture no longer comes back on every product at the next visit. It lasts for one visit and has a clear “Remove” button. Pictures left over from earlier previews are taken out of saved designs. The cart is untouched.
- Logo: “GetMy” and “Merch” no longer overlap, and the divider no longer cuts through the emblem. The words are outlines now, so they look the same on every device.
- Logo on dark backgrounds: the collar, cup and machine are visible again. Icon: the lower curve is no longer cut off.

### Added
- A compact logo without the small line of text, used in the header where that line was too small to read.

## 0.3.0 (31 December 2026)

### Added
- A 3D T-shirt that turns through a full circle with the scroll, by dragging or with the arrow keys.
- Scroll motion on the homepage: products travel round the T-shirt, pictures drift, cards stand up into place, and a stitch line under the header follows the page.
- Products and cards tip towards the pointer.
- A drifting row of the whole range and one for reviews, each with a pause button. Reviews stay off the live site until there is a real one.
- Clicks on empty space throw a small burst of merch. Pages change with a short sweep.
- All of it loads after the page is ready, stops for people who ask for less motion, and stays out of the studio and the cart. See `docs/motion.md`.

### Changed
- Pictures below the first screen wait until they are needed, which cuts the homepage from 1.6 MB to 0.9 MB on first load.
- Prices on product cards say “From”, because they are for the lowest quality and method.

## 0.2.0 (30 December 2026)

### Added
- Realistic product pictures, rendered for GetMyMerch, in every colour.
- Ten products: mug, steel bottle, travel tumbler, notebook, metal pen, coaster, desk mat, keychain, magnetic name badge and button badge. The range is now 16.
- UV print and laser engraving, up to 14 colours, and clothing sizes to 4XL.
- Studio: ready designs, icons and shapes, curved and outlined text, any colour, duplicate and centre tools.
- Studio: embroidery and engraving shown as they will look.
- Studio: a different name on each piece, with paste from a sheet.
- Studio: save or share a picture of the design for approval.
- A design can move to any other product and is fitted to it.
- Homepage: product types, welcome kit banner, studio tour, scene pictures.
- Bottom navigation on phones.
- Documentation in `docs/`, contributing guide and this changelog.

### Changed
- Print areas follow the new pictures. Saved designs are moved inside them.
- Clothing sizes are now XS to 4XL, and “XXL” is called “2XL”.

### Removed
- Hand-drawn product illustrations.
- Printing on the back of the tote bag.

## 0.1.0 (30 December 2026)

- First version: homepage, shop, product pages, design studio and cart for six products.
- Prices by quality, quantity and print method.
