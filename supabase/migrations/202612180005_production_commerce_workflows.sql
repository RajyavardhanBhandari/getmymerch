-- Production foundations: private authorization helper, atomic inventory reservation,
-- approvals, corporate quotes, production workflow, brand workspaces and team size links.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

-- Replace policies that formerly called a SECURITY DEFINER helper in the exposed public schema.
drop policy if exists "profile owner or admin read" on public.profiles;
create policy "profile owner or admin read" on public.profiles for select to authenticated using (id = auth.uid() or private.is_admin());
drop policy if exists "public reads active products" on public.products;
create policy "public reads active products" on public.products for select to anon, authenticated using (status = 'active' or private.is_admin());
drop policy if exists "admins manage products" on public.products;
create policy "admins manage products" on public.products for all to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "public reads active variants" on public.product_variants;
create policy "public reads active variants" on public.product_variants for select to anon, authenticated using ((is_active and exists(select 1 from public.products p where p.id = product_id and p.status = 'active')) or private.is_admin());
drop policy if exists "admins manage variants" on public.product_variants;
create policy "admins manage variants" on public.product_variants for all to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "design owner or admin access" on public.designs;
create policy "design owner or admin access" on public.designs for all to authenticated using (user_id = auth.uid() or private.is_admin()) with check (user_id = auth.uid() or private.is_admin());
drop policy if exists "address owner or admin access" on public.addresses;
create policy "address owner or admin access" on public.addresses for all to authenticated using (user_id = auth.uid() or private.is_admin()) with check (user_id = auth.uid() or private.is_admin());
drop policy if exists "order owner or admin read" on public.orders;
create policy "order owner or admin read" on public.orders for select to authenticated using (user_id = auth.uid() or private.is_admin());
drop policy if exists "admins manage orders" on public.orders;
create policy "admins manage orders" on public.orders for update to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "order item owner or admin read" on public.order_items;
create policy "order item owner or admin read" on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or private.is_admin())));
drop policy if exists "admins manage order items" on public.order_items;
create policy "admins manage order items" on public.order_items for all to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "admins manage payment events" on public.payment_events;
create policy "admins manage payment events" on public.payment_events for all to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "admins manage newsletter" on public.newsletter_subscribers;
create policy "admins manage newsletter" on public.newsletter_subscribers for all to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "public reads store settings" on public.store_settings;
create policy "public reads store settings" on public.store_settings for select to anon, authenticated using (key in ('storefront','shipping_public','tax_public') or private.is_admin());
drop policy if exists "admins manage settings" on public.store_settings;
create policy "admins manage settings" on public.store_settings for all to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "users read their own artwork" on storage.objects;
create policy "users read their own artwork" on storage.objects for select to authenticated using (bucket_id = 'customer-artwork' and ((storage.foldername(name))[1] = auth.uid()::text or private.is_admin()));
drop policy if exists "admins upload product images" on storage.objects;
create policy "admins upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and private.is_admin());
drop policy if exists "admins update product images" on storage.objects;
create policy "admins update product images" on storage.objects for update to authenticated using (bucket_id = 'product-images' and private.is_admin()) with check (bucket_id = 'product-images' and private.is_admin());
drop policy if exists "admins delete product images" on storage.objects;
create policy "admins delete product images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and private.is_admin());

-- The helper in public is no longer used by policies and must not be an exposed RPC.
drop function if exists public.is_admin();
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Keep reserved units separate from physical on-hand stock. Pending payments hold stock;
-- successful payments consume both on-hand and reserved units.
alter table public.product_variants
  add column if not exists stock_reserved integer not null default 0;
alter table public.product_variants
  drop constraint if exists product_variants_stock_reserved_check;
alter table public.product_variants
  add constraint product_variants_stock_reserved_check
  check (stock_reserved >= 0 and stock_reserved <= stock_on_hand);

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  company_name text,
  contact_name text not null,
  email text not null,
  phone text,
  request_type text not null default 'bulk_merchandise' check (request_type in ('bulk_merchandise','corporate_gifting','sample','event','custom')),
  items jsonb not null default '[]'::jsonb,
  quantity_estimate integer check (quantity_estimate is null or quantity_estimate > 0),
  target_delivery_date date,
  budget_min_paise integer,
  budget_max_paise integer,
  notes text,
  status text not null default 'submitted' check (status in ('submitted','reviewing','quoted','approved','rejected','converted','closed')),
  quoted_amount_paise integer,
  quote_valid_until timestamptz,
  internal_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.quote_requests enable row level security;
drop policy if exists "customers read own quotes" on public.quote_requests;
create policy "customers read own quotes" on public.quote_requests for select to authenticated using (user_id = auth.uid() or private.is_admin());
drop policy if exists "public create quote requests" on public.quote_requests;
create policy "public create quote requests" on public.quote_requests for insert to anon, authenticated with check (status = 'submitted' and (user_id is null or user_id = auth.uid()) and length(trim(contact_name)) >= 2 and position('@' in email) > 1);
drop policy if exists "admins update quote requests" on public.quote_requests;
create policy "admins update quote requests" on public.quote_requests for update to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "admins delete quote requests" on public.quote_requests;
create policy "admins delete quote requests" on public.quote_requests for delete to authenticated using (private.is_admin());

create table if not exists public.design_reviews (
  id uuid primary key default gen_random_uuid(),
  design_id uuid not null references public.designs(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  reviewer_id uuid references public.profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','approved','revision_requested','rejected')),
  customer_comment text,
  reviewer_comment text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.design_reviews enable row level security;
drop policy if exists "design owners read reviews" on public.design_reviews;
create policy "design owners read reviews" on public.design_reviews for select to authenticated using (user_id = auth.uid() or private.is_admin());
drop policy if exists "design owners request review" on public.design_reviews;
create policy "design owners request review" on public.design_reviews for insert to authenticated with check (user_id = auth.uid() and status = 'pending');
drop policy if exists "admins manage design reviews" on public.design_reviews;
create policy "admins manage design reviews" on public.design_reviews for all to authenticated using (private.is_admin()) with check (private.is_admin());

create table if not exists public.production_jobs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  job_number bigint generated by default as identity unique,
  status text not null default 'artwork_review' check (status in ('artwork_review','awaiting_approval','queued','printing','quality_check','packing','shipped','completed','on_hold','failed')),
  assigned_to uuid references public.profiles(id) on delete set null,
  target_dispatch_at timestamptz,
  production_notes text,
  quality_check jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.production_jobs enable row level security;
drop policy if exists "customers read own production jobs" on public.production_jobs;
create policy "customers read own production jobs" on public.production_jobs for select to authenticated using (exists(select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()) or private.is_admin());
drop policy if exists "admins manage production jobs" on public.production_jobs;
create policy "admins manage production jobs" on public.production_jobs for all to authenticated using (private.is_admin()) with check (private.is_admin());

create table if not exists public.company_workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  gstin text,
  billing_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.workspace_members (
  workspace_id uuid not null references public.company_workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','approver','member','viewer')),
  invited_by uuid references public.profiles(id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key(workspace_id,user_id)
);
create table if not exists public.brand_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.company_workspaces(id) on delete cascade,
  uploaded_by uuid references public.profiles(id) on delete set null,
  name text not null,
  asset_path text not null,
  asset_type text not null check (asset_type in ('logo','font','guideline','template','other')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.company_workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.brand_assets enable row level security;
create or replace function private.is_workspace_member(p_workspace_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.workspace_members m where m.workspace_id=p_workspace_id and m.user_id=p_user_id); $$;
create or replace function private.is_workspace_owner(p_workspace_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.company_workspaces w where w.id=p_workspace_id and w.owner_id=p_user_id); $$;
create or replace function private.can_manage_workspace(p_workspace_id uuid,p_user_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select private.is_workspace_owner(p_workspace_id,p_user_id) or exists(select 1 from public.workspace_members m where m.workspace_id=p_workspace_id and m.user_id=p_user_id and m.role in ('owner','admin')); $$;
revoke all on function private.is_workspace_member(uuid,uuid) from public;
revoke all on function private.is_workspace_owner(uuid,uuid) from public;
revoke all on function private.can_manage_workspace(uuid,uuid) from public;
grant execute on function private.is_workspace_member(uuid,uuid) to authenticated;
grant execute on function private.is_workspace_owner(uuid,uuid) to authenticated;
grant execute on function private.can_manage_workspace(uuid,uuid) to authenticated;

drop policy if exists "workspace members read workspace" on public.company_workspaces;
create policy "workspace members read workspace" on public.company_workspaces for select to authenticated using (owner_id = auth.uid() or private.is_workspace_member(id,auth.uid()) or private.is_admin());
drop policy if exists "customers create workspace" on public.company_workspaces;
create policy "customers create workspace" on public.company_workspaces for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "workspace owners update workspace" on public.company_workspaces;
create policy "workspace owners update workspace" on public.company_workspaces for update to authenticated using (private.can_manage_workspace(id,auth.uid()) or private.is_admin()) with check (private.can_manage_workspace(id,auth.uid()) or private.is_admin());
drop policy if exists "workspace members read membership" on public.workspace_members;
create policy "workspace members read membership" on public.workspace_members for select to authenticated using (user_id = auth.uid() or private.is_workspace_owner(workspace_id,auth.uid()) or private.is_admin());
drop policy if exists "workspace owners manage membership" on public.workspace_members;
create policy "workspace owners manage membership" on public.workspace_members for all to authenticated using (private.can_manage_workspace(workspace_id,auth.uid()) or private.is_admin()) with check (private.can_manage_workspace(workspace_id,auth.uid()) or private.is_admin());
drop policy if exists "workspace members read brand assets" on public.brand_assets;
create policy "workspace members read brand assets" on public.brand_assets for select to authenticated using (private.is_workspace_member(workspace_id,auth.uid()) or private.is_workspace_owner(workspace_id,auth.uid()) or private.is_admin());
drop policy if exists "workspace admins manage brand assets" on public.brand_assets;
create policy "workspace admins manage brand assets" on public.brand_assets for all to authenticated using (private.can_manage_workspace(workspace_id,auth.uid()) or private.is_admin()) with check (private.can_manage_workspace(workspace_id,auth.uid()) or private.is_admin());

create table if not exists public.team_size_collections (
  id uuid primary key default gen_random_uuid(),
  share_token text not null unique default encode(gen_random_bytes(24),'hex'),
  user_id uuid not null references public.profiles(id) on delete cascade,
  workspace_id uuid references public.company_workspaces(id) on delete set null,
  product_id uuid not null references public.products(id) on delete restrict,
  design_id uuid references public.designs(id) on delete set null,
  title text not null,
  variant_options jsonb not null default '{}'::jsonb,
  quantity_limit integer not null default 500 check (quantity_limit > 0 and quantity_limit <= 10000),
  deadline timestamptz,
  status text not null default 'open' check (status in ('open','closed','ordered','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.team_size_responses (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.team_size_collections(id) on delete cascade,
  full_name text not null,
  email text not null,
  size text,
  color text,
  quantity integer not null default 1 check (quantity between 1 and 20),
  address jsonb,
  note text,
  submitted_at timestamptz not null default now()
);
alter table public.team_size_collections enable row level security;
alter table public.team_size_responses enable row level security;
drop policy if exists "collection owners read and manage" on public.team_size_collections;
create policy "collection owners read and manage" on public.team_size_collections for all to authenticated using (user_id = auth.uid() or private.is_admin()) with check (user_id = auth.uid() or private.is_admin());
drop policy if exists "collection owners read responses" on public.team_size_responses;
create policy "collection owners read responses" on public.team_size_responses for select to authenticated using (exists(select 1 from public.team_size_collections c where c.id = collection_id and c.user_id = auth.uid()) or private.is_admin());
drop policy if exists "collection owners manage responses" on public.team_size_responses;
create policy "collection owners manage responses" on public.team_size_responses for all to authenticated using (exists(select 1 from public.team_size_collections c where c.id = collection_id and c.user_id = auth.uid()) or private.is_admin()) with check (exists(select 1 from public.team_size_collections c where c.id = collection_id and c.user_id = auth.uid()) or private.is_admin());

create table if not exists public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage','fixed')),
  discount_value integer not null check (discount_value > 0),
  minimum_order_paise integer not null default 0 check (minimum_order_paise >= 0),
  maximum_discount_paise integer,
  usage_limit integer,
  usage_count integer not null default 0,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.discount_codes enable row level security;
drop policy if exists "admin manages discount codes" on public.discount_codes;
create policy "admin manages discount codes" on public.discount_codes for all to authenticated using (private.is_admin()) with check (private.is_admin());

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
drop policy if exists "admins read audit logs" on public.audit_logs;
create policy "admins read audit logs" on public.audit_logs for select to authenticated using (private.is_admin());
drop policy if exists "service inserts audit logs" on public.audit_logs;
create policy "service inserts audit logs" on public.audit_logs for insert to service_role with check (true);

alter table public.designs add column if not exists workspace_id uuid references public.company_workspaces(id) on delete set null;
create index if not exists quote_requests_status_created_idx on public.quote_requests(status,created_at desc);
create index if not exists production_jobs_status_created_idx on public.production_jobs(status,created_at desc);
create index if not exists design_reviews_status_created_idx on public.design_reviews(status,created_at desc);
create index if not exists team_size_responses_collection_idx on public.team_size_responses(collection_id);
create index if not exists orders_placed_status_idx on public.orders(placed_at desc,status);

-- Creates a payment-pending order and reserves every requested variant in one transaction.
create or replace function public.create_pending_order_with_inventory(
  p_user_id uuid,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_shipping_address jsonb,
  p_customer_note text,
  p_payment_order_id text,
  p_items jsonb
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  item jsonb;
  v_product_id uuid;
  v_variant_id uuid;
  v_design_id uuid;
  v_quantity integer;
  v_base_price integer;
  v_delta integer;
  v_stock integer;
  v_reserved integer;
  v_product_name text;
  v_product_status text;
  v_sku text;
  v_variant_name text;
  v_subtotal integer := 0;
  v_line_total integer;
  v_order public.orders%rowtype;
begin
  if p_user_id is null or p_payment_order_id is null or length(p_payment_order_id) > 120 then
    raise exception 'Invalid order identity.' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Cart must contain between 1 and 30 lines.' using errcode = '22023';
  end if;
  if length(trim(coalesce(p_customer_name,''))) < 2 or position('@' in coalesce(p_customer_email,'')) < 2 then
    raise exception 'Customer contact details are invalid.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_shipping_address) <> 'object' then
    raise exception 'Shipping address is invalid.' using errcode = '22023';
  end if;

  insert into public.orders(user_id,customer_name,customer_email,customer_phone,shipping_address,billing_address,
    subtotal_paise,shipping_paise,tax_paise,discount_paise,total_paise,currency,status,payment_status,
    payment_provider,payment_order_id,customer_note)
  values(p_user_id,trim(p_customer_name),lower(trim(p_customer_email)),p_customer_phone,p_shipping_address,p_shipping_address,
    0,0,0,0,0,'INR','pending','pending','razorpay',p_payment_order_id,left(p_customer_note,1000))
  returning * into v_order;

  for item in select value from jsonb_array_elements(p_items) loop
    v_product_id := nullif(item->>'product_id','')::uuid;
    v_variant_id := nullif(item->>'variant_id','')::uuid;
    v_design_id := nullif(item->>'design_id','')::uuid;
    v_quantity := (item->>'quantity')::integer;
    if v_product_id is null or v_variant_id is null or v_quantity is null or v_quantity < 1 or v_quantity > 500 then
      raise exception 'Invalid product, variant or quantity.' using errcode = '22023';
    end if;

    select p.name,p.sku,p.base_price_paise,p.status,v.name,v.price_delta_paise,v.stock_on_hand,v.stock_reserved
      into v_product_name,v_sku,v_base_price,v_product_status,v_variant_name,v_delta,v_stock,v_reserved
      from public.products p join public.product_variants v on v.product_id=p.id
      where p.id=v_product_id and v.id=v_variant_id and p.status='active' and v.is_active
      for update of v;
    if not found then
      raise exception 'A product variant is no longer available.' using errcode = 'P0001';
    end if;
    if v_stock - v_reserved < v_quantity then
      raise exception 'Insufficient stock for %.',v_variant_name using errcode = 'P0001';
    end if;
    if v_design_id is not null and not exists(
      select 1 from public.designs d where d.id=v_design_id and d.user_id=p_user_id and d.product_id=v_product_id
    ) then
      raise exception 'A saved design does not belong to this customer and product.' using errcode = '42501';
    end if;

    v_line_total := (v_base_price + v_delta) * v_quantity;
    if v_line_total < 0 or v_line_total > 2000000000 or v_subtotal + v_line_total > 2000000000 then
      raise exception 'Order total is outside supported limits.' using errcode = '22003';
    end if;
    v_subtotal := v_subtotal + v_line_total;

    update public.product_variants set stock_reserved=stock_reserved+v_quantity where id=v_variant_id;
    insert into public.order_items(order_id,product_id,variant_id,design_id,product_name,product_sku,variant_label,
      quantity,unit_price_paise,line_total_paise,artwork_snapshot)
    values(v_order.id,v_product_id,v_variant_id,v_design_id,v_product_name,v_sku,v_variant_name,
      v_quantity,v_base_price+v_delta,v_line_total,
      case when v_design_id is null then '{}'::jsonb else jsonb_build_object('design_id',v_design_id) end);
  end loop;

  update public.orders set subtotal_paise=v_subtotal,total_paise=v_subtotal where id=v_order.id returning * into v_order;
  return jsonb_build_object('id',v_order.id,'order_number',v_order.order_number,'total_paise',v_order.total_paise,
    'payment_order_id',v_order.payment_order_id);
end;
$$;
revoke all on function public.create_pending_order_with_inventory(uuid,text,text,text,jsonb,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.create_pending_order_with_inventory(uuid,text,text,text,jsonb,text,text,jsonb) to service_role;

-- Payment capture is idempotent. It consumes the reservation only once.
create or replace function public.confirm_order_payment(p_payment_order_id text,p_payment_id text,p_amount_paise integer)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  item record;
begin
  select * into v_order from public.orders where payment_order_id=p_payment_order_id for update;
  if not found then raise exception 'Order not found.' using errcode='P0002'; end if;
  if v_order.total_paise <> p_amount_paise then raise exception 'Captured amount does not match order total.' using errcode='22023'; end if;
  if v_order.payment_status='paid' then return v_order.id; end if;
  if v_order.payment_status <> 'pending' then raise exception 'Order is not awaiting payment.' using errcode='P0001'; end if;

  for item in select variant_id,quantity from public.order_items where order_id=v_order.id and variant_id is not null loop
    update public.product_variants
      set stock_on_hand=stock_on_hand-item.quantity,
          stock_reserved=stock_reserved-item.quantity
      where id=item.variant_id and stock_on_hand >= item.quantity and stock_reserved >= item.quantity;
    if not found then raise exception 'Inventory reservation is inconsistent.' using errcode='P0001'; end if;
  end loop;
  update public.orders set payment_status='paid',status='confirmed',payment_reference=p_payment_id where id=v_order.id;
  insert into public.production_jobs(order_id,status)
    values(v_order.id,'artwork_review')
    on conflict(order_id) do nothing;
  return v_order.id;
end;
$$;
revoke all on function public.confirm_order_payment(text,text,integer) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(text,text,integer) to service_role;

-- Failed or cancelled payment releases a pending stock reservation. Repeated calls are harmless.
create or replace function public.release_order_inventory(p_payment_order_id text,p_new_payment_status text default 'failed')
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  item record;
begin
  if p_new_payment_status not in ('failed','unpaid','refunded') then raise exception 'Invalid payment status.'; end if;
  select * into v_order from public.orders where payment_order_id=p_payment_order_id for update;
  if not found then return null; end if;
  if v_order.payment_status='paid' then raise exception 'Paid inventory cannot be released by this function.'; end if;
  if v_order.payment_status in ('failed','unpaid','refunded') then return v_order.id; end if;
  for item in select variant_id,quantity from public.order_items where order_id=v_order.id and variant_id is not null loop
    update public.product_variants set stock_reserved=greatest(0,stock_reserved-item.quantity) where id=item.variant_id;
  end loop;
  update public.orders set payment_status=p_new_payment_status where id=v_order.id;
  return v_order.id;
end;
$$;
revoke all on function public.release_order_inventory(text,text) from public, anon, authenticated;
grant execute on function public.release_order_inventory(text,text) to service_role;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at=now(); return new; end; $$;
do $$
declare t text;
begin
  foreach t in array array['quote_requests','design_reviews','production_jobs','company_workspaces','team_size_collections'] loop
    execute format('drop trigger if exists %I_touch_updated_at on public.%I',t,t);
    execute format('create trigger %I_touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()',t,t);
  end loop;
end $$;
