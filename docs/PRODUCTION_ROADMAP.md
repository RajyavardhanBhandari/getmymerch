# Production launch plan

This roadmap separates the committed UI foundation from functionality that still needs a real environment and credentials.

## Phase 1 — Storefront foundation
- [x] Responsive storefront and merchandising pages.
- [x] Catalog filters and search (preview data).
- [x] Artwork upload and placement preview (local-only prototype).
- [x] Quantity estimator and local cart.
- [x] Product variant selector for available size/colour options with stock-aware quantity pricing; fit-specific options and variant SKU display remain to be added.
- [x] Saved designs and customer accounts (requires Supabase configuration).
- [x] Persist saved design drafts and artwork for signed-in customers.\n- [ ] Persist cart across devices/sessions.

## Phase 2 — Commerce backend
- [x] Supabase schema foundation and RLS starting policies.
- [x] Supabase SSR browser/server client factories.
- [ ] Provision project, apply migrations and verify RLS with test identities.
- [ ] Catalogue, variants, pricing and inventory API.
- [ ] Customer auth, profile, addresses and account area.
- [ ] Server-side cart validation and order creation.
- [ ] Razorpay create-order, signature verification and webhook event processing.
- [ ] GST/tax, shipping, fulfilment, tracking, returns and refunds.
- [ ] Email/SMS notifications and invoice generation.

## Phase 3 — Design studio
- [x] Artwork upload preview and basic quantity pricing UI.
- [ ] Editable front/back print area with snap guides and placement presets (generic zones; product-specific constraints remain).
- [x] Text, font, colour, sizing, rotation, visibility and layer controls.
- [ ] Variant-aware garment mockups and print area constraints.
- [x] Save editable drafts and uploaded artwork in private customer storage (requires Supabase configuration).
- [ ] Generate print-ready high-resolution files and production proofs.
- [ ] Admin proof approval and design revision workflow.

## Phase 4 — Admin operations
- [x] Overview, orders, products, inventory, customers and settings UI (demo data).
- [ ] Authenticated admin routes and API role enforcement.
- [ ] Database-backed catalogue CRUD and media management.
- [ ] Order processing, payment reconciliation and shipment tracking.
- [ ] Stock adjustments, low-stock alerts and audit trail.
- [ ] Customer support, cancellations, refunds and discount/promo rules.
- [ ] Sales reporting, exports and admin activity logs.

## Phase 5 — Reliability and launch
- [ ] CI with typecheck, lint, unit tests and production build.
- [ ] E2E tests for design-to-cart and payment-to-fulfilment journeys.
- [ ] Accessibility, mobile performance and browser compatibility review.
- [ ] Security review, backups, logging, alerts and incident runbooks.
- [ ] Staging sign-off and production deployment.
