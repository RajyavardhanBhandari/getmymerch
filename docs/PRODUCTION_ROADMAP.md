# Production launch plan

This roadmap separates the committed UI foundation from functionality that still needs a real environment and credentials.

## Phase 1 — Storefront foundation
- [x] Responsive storefront and merchandising pages.
- [x] Catalog filters and search (preview data).
- [x] Artwork upload, placement preview, saved drafts and private artwork storage (configured Supabase required).
- [x] Quantity estimator and local cart.
- [x] Product option selector for in-stock size/colour variants, stock, SKU and quantity-based estimates; fit-specific attributes remain unsupported.
- [x] Saved designs and customer accounts (requires Supabase configuration).
- [x] Persist saved design drafts and artwork for signed-in customers.
- [ ] Persist cart across devices/sessions.

## Phase 2 — Commerce backend
- [x] Supabase schema foundation and RLS starting policies.
- [x] Supabase SSR browser/server client factories.
- [ ] Provision project, apply migrations and verify RLS with test identities.
- [x] Catalogue, variant, pricing and inventory API (database setup and RLS verification remain).
- [x] Customer authentication, profile, address and account code (auth provider configuration remains).
- [x] Server-authoritative checkout validation, order creation and stock reservation (staging verification remains).
- [x] Razorpay create-order, signature verification and webhook event processing code (provider configuration and test-mode verification remain).
- [x] Configurable tax/shipping estimates, tracking and refund foundations; tax policy, carrier/fulfilment integration and returns procedures remain.
- [x] Resend order-confirmation outbox and retry foundation; SMS and invoice generation remain.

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
- [x] CI lint, type-check and production build. Unit and end-to-end test suites remain to be added.
- [ ] E2E tests for design-to-cart and payment-to-fulfilment journeys.
- [ ] Accessibility, mobile performance and browser compatibility review.
- [ ] Security review, backups, logging, alerts and incident runbooks.
- [ ] Staging sign-off and production deployment.
