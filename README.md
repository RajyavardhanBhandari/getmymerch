# GetMyMerch

A custom merchandise ecommerce and operations platform built with Next.js App Router, React, TypeScript, Supabase and Razorpay. The repository contains the storefront, custom-design studio, customer account flows, bulk/team ordering workflows and a live-data admin operations dashboard.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The storefront can render in preview mode without Supabase credentials; account, checkout, saved-design and live-admin capabilities require a configured Supabase project.

## Cloudflare preview deployment

The `codex/complete-design-editor` branch is configured for Cloudflare Workers with OpenNext. Set the Worker Build command to `npm run cf:build`, the Deploy command to `npx opennextjs-cloudflare deploy`, and select this branch as the production branch (or use its branch preview URL). Pushes to this branch should trigger an automatic build.

For local Cloudflare checks, run `npm run cf:build` then `npm run cf:preview`. Set required app integrations as Cloudflare build-time variables and Worker runtime secrets before testing account, checkout, payment or email flows. Never commit credentials.

## Platform capabilities

### Storefront and design studio
- Responsive product catalogue, category navigation, SEO-friendly product detail pages and quantity-aware price estimates.
- Apparel/product variants and configurable quantity price breaks.
- Custom artwork studio with image/text/shape layers, front/back sides, garment color, upload and design save/reopen flows.
- Cart with quantity editing, saved-design linkage and account-backed sync across devices (requires applying the customer-cart migration; browser storage remains as a fallback).
- Customer authentication/account pages and saved design library.
- Server-authoritative checkout price and inventory validation; Razorpay order creation, payment signature verification and webhook processing.
- Bulk/corporate quote enquiry workflow.

### Team orders
- Authenticated team-size collection creation with shareable public collection links.
- Public participants can submit size/variant selections while collection limits and deadlines apply.
- Owner management page and CSV export.
- Submission/inventory workflow backed by database functions.

### Admin operations
- Database-backed overview of orders, products, inventory, customers, quote requests, artwork reviews and production jobs.
- Product creation/editing (details, imagery, SKU, featured status), adding size/colour variants, variant stock updates, base pricing and quantity-tier pricing management.
- Order status updates, shipment carrier/tracking data and internal notes; quote status/value handling; artwork review decisions; and production status/notes.
- Admin authorization is enforced server-side against the profile role; changes are audit logged where implemented.
- Pricing edits use a database RPC to replace tier records atomically.
- Paginated searchable order history with CSV export, customer profiles with order history/lifetime value, quote request search, searchable paginated audit trail, and searchable/paginated newsletter subscribers with full-audience CSV export.
- Transactional email outbox monitoring with retry controls for queued/failed order confirmation messages.
- Full and partial Razorpay refunds with a durable ledger, request idempotency and provider-webhook reconciliation.

## Required integrations and environment

See `.env.example`. Configure these in local environment and deployment secret settings; do not commit credentials.

- Supabase project URL and browser publishable/anon key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or fallback `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- Supabase server secret/service-role key (`SUPABASE_SECRET_KEY` or fallback `SUPABASE_SERVICE_ROLE_KEY`) for privileged server operations.
- Razorpay key ID, key secret and webhook secret.
- Resend API key and verified sender (`RESEND_API_KEY`, `EMAIL_FROM`) for queued order confirmation emails.
- Apply all SQL migrations in `supabase/migrations` in filename order.
- Set up Supabase Auth redirect URLs, private customer-artwork storage bucket and appropriate policies.
- Promote the intended store owner account to admin only through trusted SQL/admin tooling. Never expose public admin role assignment.

## Pricing and checkout notes

Quantity pricing is configurable per product and is applied server-side during checkout. The browser's cart total is an estimate, not authoritative. Shipping and GST can be configured from Admin → Settings; configure the actual shipping zones, fulfilment provider and applicable GST/tax rules before launch. The order flow requires an authenticated customer and a saved design associated with the selected product.

Razorpay payment confirmation is verified against provider payment details and webhook events are persisted for idempotent handling. Before taking live payments, complete the provider account setup and perform test-mode payment, failure, duplicate webhook, inventory contention and reconciliation tests.

## Production launch checklist

The codebase is an implementation foundation, not a claim that the store is production-live. Before launch:
1. Configure Supabase, apply migrations, seed real catalogue imagery/prices/variants, and test RLS with anon, customer and admin accounts.
2. Configure Razorpay test keys/webhook, validate successful and failed payment paths, and only then switch to live credentials.
3. Define shipping rates/zones, GST/tax rules, invoice requirements, fulfilment/label/tracking integration and return/refund procedures.
4. Configure a verified Resend sender for queued, idempotent order-confirmation emails. Email verification, dispatch updates, quote follow-up and newsletter campaign delivery still need their own templates and workflows.
5. Review print production specs (dimensions, DPI, bleed, safe area), artwork file sanitization/scanning, approval flow and print vendor handoff.
6. Add and run automated unit/integration/e2e tests, accessibility checks, security review, rate limiting/abuse protection, backups, monitoring and deployment smoke tests.
7. Confirm legal policies, contact/support channels, privacy/data retention and customer-facing terms.

## CI and Git workflow

CI runs dependency installation, lint, TypeScript checking and a production build. A successful CI build does not replace external service configuration or production checkout testing.

Use conventional commit messages, e.g. `feat(storefront): ...`, `fix(checkout): ...`, `feat(admin): ...`, `feat(database): ...`, `test(e2e): ...`, `docs(deploy): ...`.

Never commit `.env.local`, API tokens, Supabase service-role/secret keys, Razorpay secrets or customer data.
