create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  subscribed_at timestamptz not null default now(),
  source text not null default 'storefront'
);
alter table public.newsletter_subscribers add column if not exists subscribed_at timestamptz not null default now();
delete from public.newsletter_subscribers older using public.newsletter_subscribers newer where lower(trim(older.email))=lower(trim(newer.email)) and older.id>newer.id;
create unique index if not exists newsletter_subscribers_email_lower_unique
  on public.newsletter_subscribers (lower(trim(email)));
alter table public.newsletter_subscribers enable row level security;
drop policy if exists "public subscribe newsletter" on public.newsletter_subscribers;
drop policy if exists "Public may subscribe to newsletter" on public.newsletter_subscribers;
create policy "Public may subscribe to newsletter"
  on public.newsletter_subscribers for insert to anon, authenticated
  with check (
    email = lower(trim(email))
    and length(email) between 6 and 254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    and source = 'storefront'
  );
