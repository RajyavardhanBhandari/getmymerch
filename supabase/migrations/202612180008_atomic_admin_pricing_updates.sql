-- Atomically replace all quantity pricing for a product.
create or replace function public.admin_replace_product_price_tiers(p_product_id uuid,p_tiers jsonb)
returns integer
language plpgsql
security definer
set search_path=public,private
as $$
declare
 t jsonb;v_variant uuid;v_min integer;v_max integer;v_price integer;v_label text;v_active boolean;v_count integer:=0;v_product uuid;
begin
 if not private.is_admin() then raise exception 'Administrator access required.' using errcode='42501';end if;
 if p_tiers is null or jsonb_typeof(p_tiers)<>'array' or jsonb_array_length(p_tiers)>40 then raise exception 'Provide no more than 40 pricing tiers.' using errcode='22023';end if;
 select id into v_product from public.products where id=p_product_id for update;
 if not found then raise exception 'Product not found.' using errcode='P0002';end if;
 delete from public.product_price_tiers where product_id=p_product_id;
 for t in select value from jsonb_array_elements(p_tiers) loop
  if jsonb_typeof(t)<>'object' then raise exception 'A price tier is invalid.' using errcode='22023';end if;
  v_variant:=nullif(t->>'variant_id','')::uuid;
  v_min:=(t->>'min_quantity')::integer;
  v_max:=nullif(t->>'max_quantity','')::integer;
  v_price:=(t->>'unit_price_paise')::integer;
  v_label:=left(coalesce(t->>'label',''),60);
  v_active:=coalesce((t->>'is_active')::boolean,true);
  if v_min is null or v_min<1 or v_min>100000 or (v_max is not null and v_max<v_min) or v_price is null or v_price<1 or v_price>100000000 then
   raise exception 'Each tier needs a valid quantity range and unit price.' using errcode='22023';
  end if;
  if v_variant is not null and not exists(select 1 from public.product_variants v where v.id=v_variant and v.product_id=p_product_id) then
   raise exception 'A tier references a variant from another product.' using errcode='22023';
  end if;
  if exists(select 1 from public.product_price_tiers p where p.product_id=p_product_id and coalesce(p.variant_id,'00000000-0000-0000-0000-000000000000'::uuid)=coalesce(v_variant,'00000000-0000-0000-0000-000000000000'::uuid)
   and int4range(p.min_quantity,coalesce(p.max_quantity,2147483647),'[]') && int4range(v_min,coalesce(v_max,2147483647),'[]')) then
   raise exception 'Quantity ranges overlap for this product or variant.' using errcode='22023';
  end if;
  insert into public.product_price_tiers(product_id,variant_id,min_quantity,max_quantity,unit_price_paise,label,is_active)
  values(p_product_id,v_variant,v_min,v_max,v_price,nullif(v_label,''),v_active);
  v_count:=v_count+1;
 end loop;
 return v_count;
end;
$$;
revoke all on function public.admin_replace_product_price_tiers(uuid,jsonb) from public,anon;
grant execute on function public.admin_replace_product_price_tiers(uuid,jsonb) to authenticated;
