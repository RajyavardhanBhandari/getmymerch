-- Release unpaid reservations when customers abandon checkout.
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
 update public.orders
  set payment_status=p_new_payment_status,
      status=case when status='pending' then 'cancelled' else status end
  where id=v_order.id;
 return v_order.id;
end;
$$;
revoke all on function public.release_order_inventory(text,text) from public,anon,authenticated;
grant execute on function public.release_order_inventory(text,text) to service_role;

create or replace function public.release_expired_pending_orders(p_min_age_seconds integer default 1800,p_limit integer default 100)
returns integer language plpgsql security definer set search_path=public
as $$
declare v_order record;v_count integer:=0;
begin
 for v_order in
  select payment_order_id from public.orders
  where payment_status='pending'
    and placed_at < now()-make_interval(secs=>greatest(60,coalesce(p_min_age_seconds,1800)))
  order by placed_at
  limit greatest(1,least(500,coalesce(p_limit,100)))
  for update skip locked
 loop
  perform public.release_order_inventory(v_order.payment_order_id,'failed');
  v_count:=v_count+1;
 end loop;
 return v_count;
end;
$$;
revoke all on function public.release_expired_pending_orders(integer,integer) from public,anon,authenticated;
grant execute on function public.release_expired_pending_orders(integer,integer) to service_role;
