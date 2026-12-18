create table if not exists public.customer_cart_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  design_id uuid not null references public.designs(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  quantity integer not null check (quantity between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, design_id)
);

create index if not exists customer_cart_items_user_updated_idx
  on public.customer_cart_items (user_id, updated_at desc);

alter table public.customer_cart_items enable row level security;

drop policy if exists "Customers read own cart" on public.customer_cart_items;
create policy "Customers read own cart"
  on public.customer_cart_items for select
  using ((select auth.uid()) = user_id);

drop policy if exists "Customers add to own cart" on public.customer_cart_items;
create policy "Customers add to own cart"
  on public.customer_cart_items for insert
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.designs d
      where d.id = customer_cart_items.design_id and d.user_id = customer_cart_items.user_id and d.product_id = customer_cart_items.product_id
    )
    and exists (
      select 1 from public.product_variants v
      where v.id = customer_cart_items.variant_id and v.product_id = customer_cart_items.product_id and v.is_active
    )
  );

drop policy if exists "Customers update own cart" on public.customer_cart_items;
create policy "Customers update own cart"
  on public.customer_cart_items for update
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.designs d
      where d.id = design_id and d.user_id = user_id and d.product_id = product_id
    )
    and exists (
      select 1 from public.product_variants v
      where v.id = variant_id and v.product_id = product_id and v.is_active
    )
  );

drop policy if exists "Customers remove from own cart" on public.customer_cart_items;
create policy "Customers remove from own cart"
  on public.customer_cart_items for delete
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.customer_cart_items to authenticated;
