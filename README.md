# GetMyMerch

Custom merchandise storefront and store-operations dashboard built with Next.js App Router, React, TypeScript and Supabase-ready data foundations.

## Start locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The storefront works in preview mode without Supabase credentials. The admin preview is at [http://localhost:3000/admin](http://localhost:3000/admin).

## Current application scope

### Storefront
- Responsive merchandising landing page, category filters, product search and product cards.
- Product customisation modal with image artwork upload, logo overlay preview, bulk quantity selector and indicative tier pricing.
- Local cart state with line quantities, removal and subtotal.
- Bulk enquiry/contact CTA and newsletter form presentation.

### Admin preview
- Overview cards, recent order table and low-stock panel.
- Orders view with local status changes.
- Product catalogue with local add/hide actions.
- Inventory, customer and store-settings views.
- Responsive desktop/mobile admin navigation.

### Backend foundation
- Supabase browser/server client factories.
- Initial SQL schema for profiles, catalogues, variants, designs, addresses, orders, order items, payment events, newsletter subscribers and settings.
- RLS policies and private customer-artwork storage bucket.
- Auth-user-to-profile trigger.

## Important: preview, not production checkout

The storefront and admin controls currently use in-memory/sample data. The designer reads uploaded artwork locally for preview only. Cart contents are not persisted. Admin sample orders/products do not come from the database. Checkout is deliberately not wired to a payment processor and no payment can be taken. Newsletter form is a UI prototype only.

Before launch, implement and test:
1. Supabase project configuration, apply migrations, seed catalogue, and add storage policies for admin product artwork.
2. Customer sign-up/sign-in, password reset, email verification, profile/address management and session refresh.
3. Server-side order creation with authoritative price/stock/discount/tax calculation; never trust browser-submitted totals.
4. Razorpay order creation and signature verification, webhook idempotency, refunds and reconciliation. Keep all secrets server-side.
5. Secure admin authorization using the profile role, route/API enforcement and audit logs. Do not rely on hiding the admin link.
6. Persist designs/artwork securely, validate file MIME type/size, virus-scan where appropriate, and generate print-ready exports with correct DPI, dimensions, bleed and safe areas.
7. Persist cart, order fulfilment, shipping rates/labels/tracking, notifications, returns, taxes/GST invoices and transactional email.
8. Automated unit/integration/e2e tests, accessibility review, security review, backup policy, monitoring and production deployment checks.

## Environment

See `.env.example`. Only Supabase URL and anon key belong in browser-visible variables. Payment secrets and any service-role key must remain server-side and must never be prefixed with `NEXT_PUBLIC_`.

## Database migrations

SQL migrations are in `supabase/migrations`. Apply them to a new Supabase project in filename order. After the first owner account signs up, promote it deliberately in the SQL editor:

```sql
update public.profiles
set role = 'admin'
where email = 'owner@example.com';
```

Do not expose public admin registration. Test all RLS policies with anon, customer and admin test accounts before using real customer data.

## Git workflow

Use conventional commit prefixes and scoped messages, for example:
- `feat(storefront): ...`
- `feat(admin): ...`
- `feat(database): ...`
- `fix(checkout): ...`
- `test(e2e): ...`
- `docs(deploy): ...`

Keep infrastructure, migrations, features and fixes in separate commits. Never commit `.env.local`, tokens, service-role keys, payment secrets or real customer data.
