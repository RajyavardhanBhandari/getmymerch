create table if not exists public.order_refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  payment_id text not null,
  idempotency_key text not null unique,
  amount_paise integer not null check (amount_paise >= 100),
  reason text not null,
  status text not null default 'requested' check (status in ('requested','processed','failed')),
  provider_refund_id text unique,
  provider_payload jsonb not null default '{}'::jsonb,
  last_error text,
  requested_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.order_refunds enable row level security;
drop policy if exists "admins read order refunds" on public.order_refunds;
create policy "admins read order refunds" on public.order_refunds for select to authenticated using (private.is_admin());
create index if not exists order_refunds_order_created_idx on public.order_refunds(order_id,created_at desc);

create or replace function public.reserve_order_refund(
  p_order_id uuid,p_amount_paise integer,p_reason text,p_actor_id uuid,p_idempotency_key text
) returns uuid language plpgsql security definer set search_path=public
as $$
declare v_order public.orders%rowtype;v_existing public.order_refunds%rowtype;v_refund_id uuid;v_refunded integer;
begin
 select * into v_existing from public.order_refunds where idempotency_key=p_idempotency_key;
 if found then
  if v_existing.order_id<>p_order_id or v_existing.amount_paise<>p_amount_paise or v_existing.reason<>left(trim(p_reason),500) then
   raise exception 'Idempotency key was already used with a different refund request.' using errcode='22023';
  end if;
  return v_existing.id;
 end if;
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found.' using errcode='P0002';end if;
 -- Recheck the request key after serializing on the order row to make concurrent retries converge.
 select * into v_existing from public.order_refunds where idempotency_key=p_idempotency_key;
 if found then
  if v_existing.order_id<>p_order_id or v_existing.amount_paise<>p_amount_paise or v_existing.reason<>left(trim(p_reason),500) then
   raise exception 'Idempotency key was already used with a different refund request.' using errcode='22023';
  end if;
  return v_existing.id;
 end if;
 if v_order.payment_status<>'paid' or v_order.payment_reference is null then
  raise exception 'Only captured, not-yet-fully-refunded payments can be refunded.' using errcode='P0001';
 end if;
 if p_amount_paise<100 or p_amount_paise>v_order.total_paise then
  raise exception 'Refund amount must be at least ₹1 and no more than the order total.' using errcode='22023';
 end if;
 select coalesce(sum(amount_paise),0)::integer into v_refunded from public.order_refunds
  where order_id=p_order_id and status in ('requested','processed');
 if v_refunded+p_amount_paise>v_order.total_paise then
  raise exception 'The refund would exceed the remaining refundable balance.' using errcode='22023';
 end if;
 insert into public.order_refunds(order_id,payment_id,idempotency_key,amount_paise,reason,requested_by)
 values(p_order_id,v_order.payment_reference,p_idempotency_key,p_amount_paise,left(trim(p_reason),500),p_actor_id)
 returning id into v_refund_id;
 return v_refund_id;
end;
$$;
revoke all on function public.reserve_order_refund(uuid,integer,text,uuid,text) from public,anon,authenticated;
grant execute on function public.reserve_order_refund(uuid,integer,text,uuid,text) to service_role;
