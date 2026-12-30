# GetMyMerch — Custom Merchandise & Ecommerce Platform

> **Make it yours.**  
> **Your Merch. Your Identity. Your Rules.**

GetMyMerch is being built as a modern, premium, easy-to-use ecommerce platform for custom merchandise, personalized apparel, branded products, and corporate gifting. Customers should be able to discover merchandise, personalize it with their logo/artwork/text, preview the design, understand pricing and quantity requirements, and place an order or request a bulk quote through a smooth digital journey.

This README is the shared product brief for design, engineering, AI coding agents, and future contributors. **Read this document and the brand guidelines before implementing features.**

---

## 1. Reference Website & Product Inspiration

### Primary functional reference: PrintMine.in
- Website: https://printmine.in/
- Logo-preview/customization experience: https://printmine.in/pages/preview-your-logo-on-custom-merchandise-corporate-gifts-printmine-in

PrintMine is a reference for the type of customer experience and business functionality we want to learn from: a catalog of customizable merchandise, a clear purchase journey, upload-and-preview customization, quantity-based ordering, bulk/corporate order options, product details, trust information, and helpful FAQs.

**Important:** PrintMine is a reference for functionality, ecommerce patterns, and customer journey—not a request to clone its identity or copy its proprietary text, imagery, layout, code, or assets. GetMyMerch must have its own visual expression, copywriting, brand assets, and UI. Use the approved GetMyMerch identity below.

### Reference patterns to consider
- Homepage that immediately communicates custom merchandise and the value proposition.
- Shop/catalog organized into intuitive product categories.
- Product cards with product image, concise name, price/from-price, customization cue, and CTA.
- Product detail pages with gallery, product specifications, variants, minimum quantity, price tiers, and delivery/production information.
- A simple customization flow: choose product → select options → upload artwork or enter text → preview → set quantity → review price → add to cart or request a quote.
- A clear bulk/corporate order route.
- Trust-building content: design approval, quality/process details, shipping, support, FAQs, policies, and real proof points only when supplied and verified.
- Responsive, accessible design that works particularly well on mobile.

---

## 2. Brand Identity — Source of Truth

The brand is already established. Do not invent a new logo, alter its artwork, or create a replacement identity.

Read:
- [Brand Guidelines](brand/GETMYMERCH_BRAND_GUIDELINES.md)
- [Brand Assets README](brand/assets/README.md)

Approved assets:
- Primary logo: `brand/assets/logo/getmymerch-logo.svg`
- Light background logo: `brand/assets/logo/getmymerch-logo-light-bg.svg`
- Dark background logo: `brand/assets/logo/getmymerch-logo-dark-bg.svg`
- Icon: `brand/assets/logo/getmymerch-icon.svg`
- Favicon: `brand/assets/favicon.svg`

### Official palette
| Token | Hex | Intended role |
|---|---|---|
| Merch Black | `#111111` | Core text, structural base |
| Pure White | `#FFFFFF` | Primary background, contrast |
| Electric Blue | `#2563EB` | Digital accent, key CTA |
| Merch Orange | `#FF6B35` | Highlights, secondary accent |
| Volt Lime | `#B7F34A` | Limited promotional/highlight use |
| Soft Grey | `#F4F4F5` | Neutral panels and UI surfaces |

Use black and white as the foundation. Use blue and orange intentionally; lime is a sparing highlight. Avoid using every accent at full intensity on the same screen.

### Typography
- **Space Grotesk** — display headings and brand statements.
- **Inter** — body copy, navigation, product details, forms, checkout, and admin.
- **Bebas Neue** — optional, restricted to campaign/display graphics.

### Brand personality
Creative, modern, expressive, reliable, quality-focused, approachable. Copy should be clear, confident, direct, and human. Avoid generic hype and unsupported claims.

---

## 3. Product Vision & Audience

### Vision
Make customized merchandise accessible and straightforward, from a single personal idea to a team, event, creator, or company order.

### Primary audiences
- Individuals and gift buyers
- Creators and communities
- Startups and small businesses
- Companies and HR/admin teams
- Colleges, campuses, clubs, and events
- Organizations seeking branded merchandise or corporate gifting

### Core use cases
- Custom T-shirts, hoodies, sweatshirts, caps, and other apparel
- Logo-printed promotional merchandise
- Corporate gifting and employee welcome/joining kits
- Event, college, team, and community merchandise
- Personalized products with artwork, logos, names, or text
- Bulk orders with a quote workflow

Product categories and SKUs should be managed dynamically through the admin panel rather than hardcoded in UI components.

---

## 4. Customer Journey

The ideal customer journey should be simple, obvious, and low-friction:

1. **Discover** — land on the homepage, understand the offer, browse featured products/categories.
2. **Explore** — search, filter, and sort the catalog.
3. **Choose** — open a product, review images/specifications, select available variants.
4. **Personalize** — upload artwork/logo or add text; select placement and size where supported.
5. **Preview** — inspect a product mockup with the design applied; make adjustments.
6. **Configure quantity** — select quantity, see minimum order quantity and quantity-tier pricing where configured.
7. **Review** — see customization, variants, quantity, item price, subtotal, shipping/tax information when available.
8. **Checkout or quote** — add to cart and proceed to checkout, or submit a bulk quote request.
9. **Confirmation** — show order/quote confirmation and provide next steps.
10. **Track and support** — enable order status, support contact, and account order history as these features are implemented.

Do not make the customer guess the next action. Show clear progress, sensible defaults, helpful empty states, inline validation, and recovery from errors.

---

## 5. Website Information Architecture

### Public storefront
- **Home** — hero/value proposition, primary CTA, category discovery, featured/bestseller products, customization explanation, brand/process section, trust information, FAQs, footer.
- **Shop / All Products** — searchable, filterable, sortable product catalog.
- **Category / Collection pages** — apparel, corporate gifts, accessories, kits, and other admin-managed groupings.
- **Product detail page** — image gallery, title, price, description, specs, variants, MOQ, quantity pricing, customization CTA, delivery/production details, FAQs, related products.
- **Product customization studio** — design editor and live preview.
- **Cart** — line items, variants, quantity, customization summary, subtotal, edit/remove actions.
- **Checkout** — customer contact, shipping address, order summary, payment, confirmation.
- **Bulk / Corporate Orders** — inquiry form, quantity and product needs, upload/reference artwork, contact details.
- **About / How It Works** — brand story and process, using approved content.
- **FAQs / Help** — customization, file requirements, order process, delivery, payments, bulk orders.
- **Contact / Support** — approved support channels.
- **Policy pages** — privacy, terms, shipping, cancellation/refund/replacement, and other legally reviewed policies.
- **Account** — sign-in, profile, addresses, order history, order details (when authentication is implemented).

### Admin dashboard
- Admin authentication and role-based authorization.
- Dashboard summary (orders, pending work, catalog status) with meaningful metrics.
- Product CRUD: names, slugs, descriptions, categories, images, specifications, variants, price, quantity tiers, MOQ, customization settings, visibility, inventory where relevant.
- Category/collection management.
- Order management: details, customer, items, customization assets, payment/order status, notes, fulfillment status.
- Quote/inquiry management.
- Customer records (limited to operational need).
- Content controls for homepage banners, featured products, FAQs, and relevant storefront sections.
- Upload/media management.
- Settings for shipping, taxes, payments, and business information as supported.
- Audit-sensitive actions protected; never expose admin routes or credentials to public users.

---

## 6. Customization Studio — Core Differentiator

The customizer should be approachable for non-designers. Start with a reliable 2D editor and a strong product mockup experience. Do not promise accurate production rendering until product templates and print specifications support it.

### MVP capabilities
- Select a product and its supported color/variant.
- Upload customer artwork/logo from common image formats (at least PNG/JPG; SVG/PDF support only after safe handling and reliable rendering are implemented).
- Add editable text with font, color, and size controls.
- Move, resize, and position artwork/text within defined print boundaries.
- Support configured print areas (e.g., front/back) when the product template provides them.
- Layer selection, ordering, and deletion.
- Undo/redo for editor operations if feasible in the MVP.
- Preview design on product mockup.
- Save a customization summary and export/store a preview image for the order.
- Validate file size/type and show clear upload errors.
- Keep original artwork file and generated preview separate.

### Later enhancements
- Multi-side / multi-print-area editing.
- Product-specific templates and print-safe boundaries.
- Background removal (with appropriate quality and consent considerations).
- More advanced shapes, icons, curved text, alignment guides, snapping, and layer tools.
- Higher-fidelity mockups and optional 3D preview.
- Save design to account and shareable design links.

### Production integrity
A browser preview is a visual approximation. Final production design approval, product-specific print area, materials, colors, and manufacturing requirements must be clearly communicated. Never silently alter customer artwork.

---

## 7. Ecommerce Requirements

### Catalog
- Product and collection data should be database-driven.
- Product variants may include size, color, material, finish, or other attributes.
- Product images should be optimized and responsive.
- Product availability, MOQ, and prices should be visible and consistent.
- Search, category filters, sorting, and related products should work—not merely look interactive.

### Pricing
Support the data model for:
- Base price and variant price adjustments
- Quantity price tiers / bulk discounts
- Minimum order quantity and quantity increment rules
- Customization charges where applicable
- Shipping and taxes as configured

All displayed totals must be calculated/validated server-side before order creation. Do not trust client-submitted prices.

### Cart & checkout
- Persistent cart (guest and/or account as supported).
- Cart lines retain selected variants and customization references.
- Quantity changes respect MOQ and quantity increments.
- Checkout validates contact and delivery details.
- Order creation is idempotent where applicable.
- Payment status must be confirmed server-side through provider verification/webhooks.
- Show clear payment failure, pending, and success states.
- Never store raw card data.

### Bulk quote
A quote request should capture contact details, organization (optional), product(s), approximate quantity, customization needs, timeline, notes, and reference artwork. Validate input, protect against spam, and provide a confirmation state.

---

## 8. Technical Direction

Use the stack already present in the repository if it is established and working. If the repository is still a starter/empty scaffold, the preferred direction is:

- **Framework:** Next.js App Router
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI components:** shadcn/ui where suitable
- **Icons:** Lucide
- **Backend/database/auth/storage:** Supabase (Postgres, Auth, Storage) if selected for the project
- **Payments:** an appropriate Indian payment gateway (e.g. Razorpay) after account/configuration is supplied
- **Hosting:** Vercel or another compatible deployment platform
- **Version control:** GitHub

Do not add a dependency without a reason. Avoid overengineering. Keep components modular, typed, maintainable, and server/client boundaries clear.

### Suggested data entities
- `products`
- `product_categories` / `collections`
- `product_variants`
- `product_images`
- `quantity_price_tiers`
- `customization_templates`
- `customization_print_areas`
- `designs` / `design_assets`
- `carts` / `cart_items` (if persisted)
- `orders` / `order_items`
- `payments`
- `customers` / `addresses`
- `bulk_quote_requests`
- `site_content` / `faqs`

This is a conceptual model, not a mandate to create every table immediately. Design schema and relationships based on actual requirements.

---

## 9. UI/UX & Visual Quality Bar

The website should feel like a thoughtfully designed contemporary merchandise brand—not a generic template or crowded marketplace.

- Premium, clean, editorial visual hierarchy.
- Strong typography and generous spacing.
- Product photography/mockups should be consistent and crisp.
- Purposeful use of GetMyMerch brand accents.
- Responsive from mobile-first through desktop.
- Smooth, subtle motion; avoid distracting animations and heavy effects.
- Clear CTAs and accessible contrast.
- Keyboard-accessible controls and meaningful labels.
- Loading, empty, error, success, and disabled states for interactive features.
- Mobile navigation and mobile customizer controls must be carefully considered.
- Use realistic sample content only; mark demo products/prices as seed data and do not imply actual stock, delivery promises, customer counts, ratings, or testimonials.

---

## 10. SEO, Performance, Accessibility & Security

### SEO
- Semantic HTML and logical heading hierarchy.
- Unique metadata/title/description per indexable page.
- Canonical URLs where appropriate.
- Open Graph/social metadata.
- Product structured data only when fields are accurate and supported.
- Sitemap and robots configuration.
- Clean readable slugs.
- Useful category/product copy; avoid duplicate boilerplate.
- Indexable product/category pages; avoid indexing admin, cart, checkout, account-private, and internal editor routes as appropriate.

### Performance
- Optimize and appropriately size product imagery.
- Use Next.js image optimization where suitable.
- Avoid unnecessary client-side JavaScript.
- Lazy-load below-the-fold media and heavier editor code.
- Keep animations performant.
- Monitor Core Web Vitals.

### Accessibility
- WCAG-minded color contrast and focus states.
- Keyboard navigation.
- Labels and accessible names for forms/buttons.
- Appropriate alt text.
- Do not rely on color alone to communicate status.
- Respect reduced-motion preferences.

### Security
- Validate and sanitize all inputs server-side.
- Restrict and validate artwork uploads; do not trust extensions alone.
- Protect admin routes with server-side authentication and authorization.
- Use secure environment variables; never commit secrets.
- Apply database access controls / Supabase RLS if Supabase is used.
- Prevent client-side price manipulation.
- Verify payment webhooks/signatures.
- Avoid exposing private customer/order data.
- Add appropriate rate limiting and spam protection to forms.
- Treat customer-uploaded files as untrusted content.

---

## 11. Delivery Roadmap & Priorities

### Phase 0 — Foundation
- Read this README and brand guideline.
- Inspect repository and preserve existing brand assets.
- Confirm framework, project structure, scripts, and environment configuration.
- Establish design tokens and shared layout.

### Phase 1 — Storefront MVP
- Header/navigation, footer, homepage.
- Product catalog and category browsing.
- Product detail pages and variants.
- Responsive UI with realistic seed products.
- Search/filter/sort that function correctly.

### Phase 2 — Customization MVP
- Product-specific 2D mockup editor.
- Artwork upload and text controls.
- Position/scale/layer controls.
- Preview and customization summary.
- Store design files/previews safely.

### Phase 3 — Cart & ordering
- Cart state and persisted behavior as appropriate.
- Checkout forms and server-side validation.
- Order creation and confirmation.
- Payment integration only after credentials/configuration are available.

### Phase 4 — Admin & operations
- Protected admin area.
- Product/category management.
- Order and quote management.
- Media/content management.
- Appropriate roles and database policies.

### Phase 5 — Launch readiness
- QA on mobile and desktop.
- Test customer journey end-to-end.
- Security and access-control review.
- SEO, accessibility, and performance pass.
- Configure production environment and deploy.
- Verify domain, analytics/monitoring, policy pages, support contacts, and payment setup.

### Prioritization rule
For a fast initial launch, focus on a coherent working path: **browse product → select options → customize/preview → add to cart or request quote → complete a validated order flow.** Defer complex 3D editing and nonessential enhancements until the core journey is reliable.

---

## 12. Definition of Done

A feature is not complete merely because its screen exists. It is done when:
- It matches the GetMyMerch identity and UX conventions.
- Its primary interactions work end-to-end.
- It is responsive and accessible.
- It has loading, empty, error, and success states where applicable.
- Inputs are validated.
- Data is persisted correctly when persistence is required.
- Authorization and security checks are in place for protected functionality.
- No placeholder CTA or dead-end interaction remains.
- TypeScript/lint/build checks pass (according to configured scripts).
- The implementation is documented when it introduces a meaningful workflow or setup requirement.

---

## 13. Instructions for AI Coding Agents & Contributors

1. Read this README and `brand/GETMYMERCH_BRAND_GUIDELINES.md` before coding.
2. Inspect existing code before proposing or applying changes.
3. Preserve the approved brand artwork and existing working features.
4. Follow the current repository conventions and architecture; do not replace the stack casually.
5. Implement in small, coherent increments and verify each increment.
6. Do not stop at a plan when asked to implement. Make the code changes, run relevant checks, and report what was actually completed.
7. Do not claim tests, deployments, payment integrations, or admin features work unless verified.
8. Do not invent real customer testimonials, ratings, stock, manufacturing claims, or delivery promises.
9. Never put secrets, private keys, or customer data in source control.
10. If a required external credential or business decision is unavailable, build a safe configurable integration or clearly identify the blocker.
11. Avoid copying PrintMine’s exact layout, images, wording, or brand identity. Use it as functional inspiration while building a distinct GetMyMerch experience.
12. Update this README when project scope or implementation decisions materially change.

---

## 14. Reference Links

- GetMyMerch repository: https://github.com/RajyavardhanBhandari/getmymerch
- GetMyMerch brand guidelines: [brand/GETMYMERCH_BRAND_GUIDELINES.md](brand/GETMYMERCH_BRAND_GUIDELINES.md)
- GetMyMerch assets: [brand/assets/](brand/assets/)
- PrintMine reference storefront: https://printmine.in/
- PrintMine logo-preview experience: https://printmine.in/pages/preview-your-logo-on-custom-merchandise-corporate-gifts-printmine-in

---

**GetMyMerch — Make it yours.**

---

## 15. Current Build

The first version covers the homepage, shop, product pages, customization studio and cart. It is a static Next.js site, so it can be hosted on Cloudflare's free plan.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # pricing, print-area and cart rules
npm run build      # finished site in out/
```

| To change | Edit |
|---|---|
| Prices, fabric qualities (GSM), print methods, quantity breaks | `src/lib/price-list.ts` |
| Products, colours, sizes, print areas | `src/lib/catalog.ts` |
| Price calculation, order limits | `src/lib/pricing.ts` |

- **All prices, fabric details and size charts are placeholders.** `IS_SAMPLE_CATALOG` in `src/lib/catalog.ts` controls the notice at the top of the site.
- Price per piece = garment (by quality and quantity) + print (by method, print size and quantity, for each printed side).
- Products are drawn in `src/components/Garment.tsx` until product photography exists.
- Designs are saved in real millimetres. Shop cards, studio and cart are drawn from the same data, and the print file should be too.
- Designs, artwork and the cart are stored only in the visitor's browser. Nothing is uploaded yet.
- Not built yet: orders API, payments, accounts, bulk quotes, print files and the admin panel. PDF artwork is not accepted yet.
