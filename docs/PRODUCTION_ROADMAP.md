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
- [x] Persist account cart across devices/sessions with browser-storage fallback (new migration must be applied).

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
- [x] Editable front/back print area with snap guides and placement presets (generic zones; product-specific constraints remain).
- [x] Text, font, colour, sizing, rotation, visibility and layer controls.
- [ ] Basic variant colour and garment-type mockups exist; accurate product imagery and print-area constraints remain.
- [x] Save editable drafts and uploaded artwork in private customer storage (requires Supabase configuration).
- [ ] Generic SVG artwork export exists; calibrated print-ready files and production proofs remain.
- [x] Basic admin artwork review decisions; proof versions and customer revision workflow remain.

## Phase 4 — Admin operations
- [x] Database-backed overview, orders, products, inventory, customers, quotes and settings UI (service configuration required).
- [x] Authenticated admin pages and role checks on admin APIs (RLS and identity verification remain).
- [x] Database-backed product/variant CRUD and imagery URL management; managed media upload remains.
- [x] Order status, shipment tracking and payment/refund reconciliation foundations (carrier integration remains).
- [x] Stock updates, low-stock dashboard indicators and audit logging; alert delivery remains.
- [x] Refund and discount-code foundations; support queue and published cancellation/returns procedures remain.
- [x] Order/customer exports and searchable audit log; advanced sales analytics remain.

## Phase 5 — Reliability and launch
- [x] CI lint, type-check and production build. Unit and end-to-end test suites remain to be added.
- [ ] E2E tests for design-to-cart and payment-to-fulfilment journeys.
- [ ] Accessibility, mobile performance and browser compatibility review.
- [ ] Security review, backups, logging, alerts and incident runbooks.
- [ ] Staging sign-off and production deployment.
