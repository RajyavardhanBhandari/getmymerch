-- Admin-configurable quantity pricing. Amounts are stored in paise.
create table if not exists public.product_price_tiers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete cascade,
  min_quantity integer not null check (min_quantity >= 1 and min_quantity <= 100000),
  max_quantity integer check (max_quantity is null or max_quantity >= min_quantity),
  unit_price_paise integer not null check (unit_price_paise >= 1),
  label text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.product_price_tiers enable row level security;
drop policy if exists "public reads active price tiers" on public.product_price_tiers;
create policy "public reads active price tiers" on public.product_price_tiers for select to anon,authenticated using (
 is_active and exists(select 1 from public.products p where p.id=product_id and p.status='active')
);
drop policy if exists "admins manage price tiers" on public.product_price_tiers;
create policy "admins manage price tiers" on public.product_price_tiers for all to authenticated using (private.is_admin()) with check (private.is_admin());
create unique index if not exists product_price_tier_scope_min_unique
 on public.product_price_tiers(product_id,coalesce(variant_id,'00000000-0000-0000-0000-000000000000'::uuid),min_quantity);
create index if not exists product_price_tiers_lookup_idx
 on public.product_price_tiers(product_id,variant_id,min_quantity desc) where is_active=true;
drop trigger if exists product_price_tiers_touch_updated_at on public.product_price_tiers;
create trigger product_price_tiers_touch_updated_at before update on public.product_price_tiers for each row execute function public.touch_updated_at();

-- Replace order reservation function so quantity tier selection and stock reservation
-- happen in one database transaction, using admin-authored unit prices.
create or replace function public.create_pending_order_with_inventory(
 p_user_id uuid,p_customer_name text,p_customer_email text,p_customer_phone text,p_shipping_address jsonb,
 p_customer_note text,p_payment_order_id text,p_items jsonb
) returns jsonb language plpgsql set search_path=public
as $$
declare
 item jsonb;v_product_id uuid;v_variant_id uuid;v_design_id uuid;v_quantity integer;
 v_base integer;v_delta integer;v_stock integer;v_reserved integer;v_product_name text;v_sku text;v_variant_name text;
 v_unit integer;v_line integer;v_subtotal integer:=0;v_order public.orders%rowtype;
begin
 if p_user_id is null or p_payment_order_id is null or length(p_payment_order_id)>120 then raise exception 'Invalid order identity.' using errcode='22023';end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>30 then raise exception 'Cart must contain between 1 and 30 lines.' using errcode='22023';end if;
 if length(trim(coalesce(p_customer_name,'')))<2 or position('@' in coalesce(p_customer_email,''))<2 then raise exception 'Customer contact details are invalid.' using errcode='22023';end if;
 if jsonb_typeof(p_shipping_address)<>'object' then raise exception 'Shipping address is invalid.' using errcode='22023';end if;
 insert into public.orders(user_id,customer_name,customer_email,customer_phone,shipping_address,billing_address,subtotal_paise,shipping_paise,tax_paise,discount_paise,total_paise,currency,status,payment_status,payment_provider,payment_order_id,customer_note)
 values(p_user_id,trim(p_customer_name),lower(trim(p_customer_email)),p_customer_phone,p_shipping_address,p_shipping_address,0,0,0,0,0,'INR','pending','pending','razorpay',p_payment_order_id,left(p_customer_note,1000))
 returning * into v_order;
 for item in select value from jsonb_array_elements(p_items) loop
  v_product_id:=nullif(item->>'product_id','')::uuid;v_variant_id:=nullif(item->>'variant_id','')::uuid;v_design_id:=nullif(item->>'design_id','')::uuid;v_quantity:=(item->>'quantity')::integer;
  if v_product_id is null or v_variant_id is null or v_quantity is null or v_quantity<1 or v_quantity>500 then raise exception 'Invalid product, variant or quantity.' using errcode='22023';end if;
  select p.name,p.sku,p.base_price_paise,v.name,v.price_delta_paise,v.stock_on_hand,v.stock_reserved
   into v_product_name,v_sku,v_base,v_variant_name,v_delta,v_stock,v_reserved
   from public.products p join public.product_variants v on v.product_id=p.id
   where p.id=v_product_id and v.id=v_variant_id and p.status='active' and v.is_active for update of v;
  if not found then raise exception 'A product variant is no longer available.' using errcode='P0001';end if;
  if v_stock-v_reserved<v_quantity then raise exception 'Insufficient stock for %.',v_variant_name using errcode='P0001';end if;
  if v_design_id is not null and not exists(select 1 from public.designs d where d.id=v_design_id and d.user_id=p_user_id and d.product_id=v_product_id) then raise exception 'Saved design ownership could not be verified.' using errcode='42501';end if;
  select t.unit_price_paise into v_unit from public.product_price_tiers t
   where t.product_id=v_product_id and t.is_active and t.min_quantity<=v_quantity and (t.max_quantity is null or t.max_quantity>=v_quantity)
   and (t.variant_id=v_variant_id or t.variant_id is null)
   order by (t.variant_id is not null) desc,t.min_quantity desc limit 1;
  v_unit:=coalesce(v_unit,v_base+v_delta);
  if v_unit<1 or v_unit>2000000000 then raise exception 'Invalid configured unit price.' using errcode='22003';end if;
  v_line:=v_unit*v_quantity;
  if v_line>2000000000 or v_subtotal+v_line>2000000000 then raise exception 'Order total is outside supported limits.' using errcode='22003';end if;
  v_subtotal:=v_subtotal+v_line;
  update public.product_variants set stock_reserved=stock_reserved+v_quantity where id=v_variant_id;
  insert into public.order_items(order_id,product_id,variant_id,design_id,product_name,product_sku,variant_label,quantity,unit_price_paise,line_total_paise,artwork_snapshot)
  values(v_order.id,v_product_id,v_variant_id,v_design_id,v_product_name,v_sku,v_variant_name,v_quantity,v_unit,v_line,
   case when v_design_id is null then '{}'::jsonb else jsonb_build_object('design_id',v_design_id) end);
 end loop;
 update public.orders set subtotal_paise=v_subtotal,total_paise=v_subtotal where id=v_order.id returning * into v_order;
 return jsonb_build_object('id',v_order.id,'order_number',v_order.order_number,'total_paise',v_order.total_paise,'payment_order_id',v_order.payment_order_id);
end;
$$;
revoke all on function public.create_pending_order_with_inventory(uuid,text,text,text,jsonb,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_pending_order_with_inventory(uuid,text,text,text,jsonb,text,text,jsonb) to service_role;
