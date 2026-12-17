-- Admin-managed discount codes with atomic usage reservations at checkout.
alter table public.discount_codes
 add column if not exists reserved_count integer not null default 0;
alter table public.discount_codes
 drop constraint if exists discount_codes_reserved_count_check;
alter table public.discount_codes
 add constraint discount_codes_reserved_count_check
 check (reserved_count >= 0 and usage_count >= 0 and (usage_limit is null or usage_count + reserved_count <= usage_limit));
create unique index if not exists discount_codes_upper_code_unique on public.discount_codes(upper(code));

alter table public.orders
 add column if not exists discount_code_id uuid references public.discount_codes(id) on delete set null,
 add column if not exists discount_code text;

create or replace function public.preview_discount_code(p_code text,p_subtotal_paise integer)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare c public.discount_codes%rowtype;v_discount integer;
begin
 if p_code is null or length(trim(p_code))<2 or p_subtotal_paise is null or p_subtotal_paise<0 then
  raise exception 'Enter a valid discount code and cart subtotal.' using errcode='22023';
 end if;
 select * into c from public.discount_codes where upper(code)=upper(trim(p_code)) and is_active;
 if not found then raise exception 'This discount code is invalid or inactive.' using errcode='P0001';end if;
 if c.starts_at is not null and c.starts_at>now() then raise exception 'This discount code is not active yet.' using errcode='P0001';end if;
 if c.expires_at is not null and c.expires_at<=now() then raise exception 'This discount code has expired.' using errcode='P0001';end if;
 if c.usage_limit is not null and c.usage_count+c.reserved_count>=c.usage_limit then raise exception 'This discount code has reached its usage limit.' using errcode='P0001';end if;
 if p_subtotal_paise<c.minimum_order_paise then raise exception 'The cart does not meet the minimum order value for this code.' using errcode='P0001';end if;
 if c.discount_type='percentage' then v_discount:=round(p_subtotal_paise*(c.discount_value::numeric/100))::integer;
 else v_discount:=least(p_subtotal_paise,c.discount_value);end if;
 if c.maximum_discount_paise is not null then v_discount:=least(v_discount,c.maximum_discount_paise);end if;
 v_discount:=greatest(0,least(v_discount,p_subtotal_paise));
 return jsonb_build_object('id',c.id,'code',c.code,'discount_type',c.discount_type,'discount_value',c.discount_value,
  'minimum_order_paise',c.minimum_order_paise,'maximum_discount_paise',c.maximum_discount_paise,'discount_paise',v_discount);
end;
$$;
revoke all on function public.preview_discount_code(text,integer) from public,anon;
grant execute on function public.preview_discount_code(text,integer) to service_role;

-- Replace checkout order creation to reserve coupon usage and calculate tax on the discounted subtotal.
create or replace function public.create_pending_order_with_inventory(
 p_user_id uuid,p_customer_name text,p_customer_email text,p_customer_phone text,p_shipping_address jsonb,
 p_customer_note text,p_payment_order_id text,p_items jsonb,p_discount_code text
) returns jsonb language plpgsql set search_path=public
as $$
declare
 item jsonb;v_product_id uuid;v_variant_id uuid;v_design_id uuid;v_quantity integer;
 v_base integer;v_delta integer;v_stock integer;v_reserved integer;v_product_name text;v_sku text;v_variant_name text;
 v_unit integer;v_line integer;v_subtotal integer:=0;v_order public.orders%rowtype;v_settings jsonb:='{}'::jsonb;
 v_flat_shipping integer:=0;v_free_threshold integer:=0;v_shipping integer:=0;v_gst_rate numeric:=0;
 v_tax integer:=0;v_total integer:=0;v_prices_include_tax boolean:=false;
 v_coupon public.discount_codes%rowtype;v_discount integer:=0;v_discount_code text:=null;
begin
 if p_user_id is null or p_payment_order_id is null or length(p_payment_order_id)>120 then raise exception 'Invalid order identity.' using errcode='22023';end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>30 then raise exception 'Cart must contain between 1 and 30 lines.' using errcode='22023';end if;
 if length(trim(coalesce(p_customer_name,'')))<2 or position('@' in coalesce(p_customer_email,''))<2 then raise exception 'Customer contact details are invalid.' using errcode='22023';end if;
 if jsonb_typeof(p_shipping_address)<>'object' then raise exception 'Shipping address is invalid.' using errcode='22023';end if;
 select value into v_settings from public.store_settings where key='checkout_pricing';
 v_flat_shipping:=greatest(0,coalesce(nullif(v_settings->>'flat_shipping_paise','')::integer,0));
 v_free_threshold:=greatest(0,coalesce(nullif(v_settings->>'free_shipping_threshold_paise','')::integer,0));
 v_gst_rate:=greatest(0,least(28,coalesce(nullif(v_settings->>'gst_percent','')::numeric,0)));
 v_prices_include_tax:=coalesce((v_settings->>'prices_include_tax')::boolean,false);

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

 if nullif(trim(coalesce(p_discount_code,'')),'') is not null then
  select * into v_coupon from public.discount_codes where upper(code)=upper(trim(p_discount_code)) and is_active for update;
  if not found then raise exception 'This discount code is invalid or inactive.' using errcode='P0001';end if;
  if v_coupon.starts_at is not null and v_coupon.starts_at>now() then raise exception 'This discount code is not active yet.' using errcode='P0001';end if;
  if v_coupon.expires_at is not null and v_coupon.expires_at<=now() then raise exception 'This discount code has expired.' using errcode='P0001';end if;
  if v_coupon.usage_limit is not null and v_coupon.usage_count+v_coupon.reserved_count>=v_coupon.usage_limit then raise exception 'This discount code has reached its usage limit.' using errcode='P0001';end if;
  if v_subtotal<v_coupon.minimum_order_paise then raise exception 'The cart does not meet the minimum order value for this code.' using errcode='P0001';end if;
  if v_coupon.discount_type='percentage' then v_discount:=round(v_subtotal*(v_coupon.discount_value::numeric/100))::integer;
  else v_discount:=least(v_subtotal,v_coupon.discount_value);end if;
  if v_coupon.maximum_discount_paise is not null then v_discount:=least(v_discount,v_coupon.maximum_discount_paise);end if;
  v_discount:=greatest(0,least(v_discount,v_subtotal));
  update public.discount_codes set reserved_count=reserved_count+1 where id=v_coupon.id;
  v_discount_code:=v_coupon.code;
 end if;

 if v_free_threshold>0 and (v_subtotal-v_discount)>=v_free_threshold then v_shipping:=0;else v_shipping:=v_flat_shipping;end if;
 if v_gst_rate>0 then
  if v_prices_include_tax then v_tax:=round((v_subtotal-v_discount)-((v_subtotal-v_discount)/(1+(v_gst_rate/100))))::integer;
  else v_tax:=round((v_subtotal-v_discount)*(v_gst_rate/100))::integer;end if;
 end if;
 v_total:=(v_subtotal-v_discount)+v_shipping+case when v_prices_include_tax then 0 else v_tax end;
 if v_total<100 or v_total>2000000000 then raise exception 'Order total is outside supported payment limits.' using errcode='22003';end if;
 update public.orders set subtotal_paise=v_subtotal,discount_paise=v_discount,discount_code_id=v_coupon.id,discount_code=v_discount_code,shipping_paise=v_shipping,tax_paise=v_tax,total_paise=v_total where id=v_order.id returning * into v_order;
 return jsonb_build_object('id',v_order.id,'order_number',v_order.order_number,'subtotal_paise',v_order.subtotal_paise,'discount_paise',v_order.discount_paise,'shipping_paise',v_order.shipping_paise,'tax_paise',v_order.tax_paise,'total_paise',v_order.total_paise,'payment_order_id',v_order.payment_order_id,'discount_code',v_order.discount_code);
end;
$$;
revoke all on function public.create_pending_order_with_inventory(uuid,text,text,text,jsonb,text,text,jsonb) from public,anon,authenticated;
revoke all on function public.create_pending_order_with_inventory(uuid,text,text,text,jsonb,text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.create_pending_order_with_inventory(uuid,text,text,text,jsonb,text,text,jsonb,text) to service_role;
drop function public.create_pending_order_with_inventory(uuid,text,text,text,jsonb,text,text,jsonb);

-- Consume coupon capacity only after payment capture.
create or replace function public.confirm_order_payment(p_payment_order_id text,p_payment_id text,p_amount_paise integer)
returns uuid language plpgsql set search_path=public
as $$
declare v_order public.orders%rowtype;item record;
begin
 select * into v_order from public.orders where payment_order_id=p_payment_order_id for update;
 if not found then raise exception 'Order not found.' using errcode='P0002';end if;
 if v_order.total_paise<>p_amount_paise then raise exception 'Captured amount does not match order total.' using errcode='22023';end if;
 if v_order.payment_status='paid' then return v_order.id;end if;
 if v_order.payment_status<>'pending' then raise exception 'Order is not awaiting payment.' using errcode='P0001';end if;
 for item in select variant_id,quantity from public.order_items where order_id=v_order.id and variant_id is not null loop
  update public.product_variants set stock_on_hand=stock_on_hand-item.quantity,stock_reserved=stock_reserved-item.quantity
   where id=item.variant_id and stock_on_hand>=item.quantity and stock_reserved>=item.quantity;
  if not found then raise exception 'Inventory reservation is inconsistent.' using errcode='P0001';end if;
 end loop;
 if v_order.discount_code_id is not null then
  update public.discount_codes set reserved_count=greatest(0,reserved_count-1),usage_count=usage_count+1 where id=v_order.discount_code_id;
 end if;
 update public.orders set payment_status='paid',status='confirmed',payment_reference=p_payment_id where id=v_order.id;
 insert into public.production_jobs(order_id,status) values(v_order.id,'artwork_review') on conflict(order_id) do nothing;
 return v_order.id;
end;
$$;
revoke all on function public.confirm_order_payment(text,text,integer) from public,anon,authenticated;
grant execute on function public.confirm_order_payment(text,text,integer) to service_role;

-- Release coupon reservation on abandoned, failed or cancelled payment.
create or replace function public.release_order_inventory(p_payment_order_id text,p_new_payment_status text default 'failed')
returns uuid language plpgsql set search_path=public
as $$
declare v_order public.orders%rowtype;item record;
begin
 if p_new_payment_status not in ('failed','unpaid','refunded') then raise exception 'Invalid payment status.';end if;
 select * into v_order from public.orders where payment_order_id=p_payment_order_id for update;
 if not found then return null;end if;
 if v_order.payment_status='paid' then raise exception 'Paid inventory cannot be released by this function.';end if;
 if v_order.payment_status in ('failed','unpaid','refunded') then return v_order.id;end if;
 for item in select variant_id,quantity from public.order_items where order_id=v_order.id and variant_id is not null loop
  update public.product_variants set stock_reserved=greatest(0,stock_reserved-item.quantity) where id=item.variant_id;
 end loop;
 if v_order.discount_code_id is not null then update public.discount_codes set reserved_count=greatest(0,reserved_count-1) where id=v_order.discount_code_id;end if;
 update public.orders set payment_status=p_new_payment_status,status=case when status='pending' then 'cancelled' else status end where id=v_order.id;
 return v_order.id;
end;
$$;
revoke all on function public.release_order_inventory(text,text) from public,anon,authenticated;
grant execute on function public.release_order_inventory(text,text) to service_role;
