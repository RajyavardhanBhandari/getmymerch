-- Discount codes. There are none until someone adds a row; docs/accounts-and-discounts.md shows how.
-- Money is in paise.

create table public.discount_codes (
  code text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  kind text not null check (kind in ('percent', 'amount')),
  -- Percent off, or paise off.
  value integer not null check (value > 0 and (kind = 'amount' or value <= 100)),
  -- The most a percentage can take off.
  max_off integer check (max_off > 0),
  min_subtotal integer not null default 0 check (min_subtotal >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  -- Paid orders that may use the code: in total, and by one customer. Empty means no limit.
  max_uses integer check (max_uses > 0),
  max_per_customer integer default 1 check (max_per_customer > 0),
  first_order_only boolean not null default false,
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);
alter table public.discount_codes enable row level security;
revoke all on public.discount_codes from anon, authenticated;
grant select, insert, update, delete on public.discount_codes to service_role;

alter table public.orders
  add column discount integer not null default 0 check (discount >= 0),
  add column discount_code text references public.discount_codes on update cascade,
  drop constraint orders_check,
  add constraint orders_total check (total = subtotal - discount + delivery and total >= 100),
  add constraint orders_discount_code check ((discount > 0) = (discount_code is not null));
create index orders_discount on public.orders (discount_code) where discount_code is not null;
create index orders_phone on public.orders ((contact->>'phone')) where status = 'paid';
create index orders_email on public.orders (lower(contact->>'email')) where status = 'paid';

-- What a code takes off, or why it does not count: {"code", "off"} or {"refused", "minSubtotal"}.
-- Only paid orders use a code up. The order being made or paid never counts against itself:
-- p_order is its number or its request id.
create function public.quote_discount(p_code text, p_subtotal integer, p_phone text default null, p_email text default null, p_order text default null)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  c public.discount_codes;
  v_off integer;
begin
  select * into c from public.discount_codes where code = upper(p_code);
  if not found or not c.active or now() < c.starts_at then return '{"refused": "unknown"}'; end if;
  if now() >= c.ends_at then return '{"refused": "ended"}'; end if;
  if c.max_uses <= (select count(*) from public.orders o where o.discount_code = c.code and o.status = 'paid' and (p_order is null or p_order not in (o.number, o.request_id::text))) then
    return '{"refused": "used_up"}';
  end if;
  if c.max_per_customer <= (
    select count(*) from public.orders o where o.discount_code = c.code and o.status = 'paid' and (p_order is null or p_order not in (o.number, o.request_id::text))
      and (o.contact->>'phone' = p_phone or lower(o.contact->>'email') = lower(p_email))) then
    return '{"refused": "already_used"}';
  end if;
  if c.first_order_only and exists (
    select 1 from public.orders o where o.status = 'paid' and (p_order is null or p_order not in (o.number, o.request_id::text))
      and (o.contact->>'phone' = p_phone or lower(o.contact->>'email') = lower(p_email))) then
    return '{"refused": "first_order_only"}';
  end if;
  if p_subtotal < c.min_subtotal then return jsonb_build_object('refused', 'too_small', 'minSubtotal', c.min_subtotal); end if;

  -- Whole rupees, and at least one rupee is left to pay, because a payment of nothing cannot be made.
  v_off := case c.kind when 'amount' then c.value else (p_subtotal::bigint * c.value / 10000 * 100)::integer end;
  v_off := least(v_off, c.max_off, p_subtotal - 100);
  if v_off <= 0 then return '{"refused": "unknown"}'; end if;
  return jsonb_build_object('code', c.code, 'off', v_off);
end $$;

create or replace function public.get_order(p_number text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'number', o.number, 'status', o.status, 'test', o.test, 'createdAt', o.created_at, 'paidAt', o.paid_at,
    'contact', o.contact, 'subtotal', o.subtotal, 'discount', o.discount, 'discountCode', o.discount_code,
    'delivery', o.delivery, 'total', o.total, 'providerOrderId', o.provider_order_id,
    'items', (select jsonb_agg(i.details || jsonb_build_object('qty', i.qty, 'unit', i.unit, 'total', i.total) order by i.position)
              from public.order_items i where i.order_id = o.id),
    'files', (select coalesce(jsonb_agg(jsonb_build_object('id', f.file_id, 'name', f.name, 'w', f.width, 'h', f.height,
                'original', f.original, 'type', f.type, 'uploaded', f.uploaded_at is not null) order by f.file_id), '[]')
              from public.order_files f where f.order_id = o.id),
    'paymentProblem', case when o.status = 'paid' then null else
      (select p.problem from public.payments p where p.order_id = o.id order by p.updated_at desc limit 1) end)
  from public.orders o where o.number = p_number
$$;

create or replace function public.create_order(p_order jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_id uuid;
  v_old public.orders;
begin
  insert into public.orders (number, request_id, request_hash, test, contact, subtotal, discount, discount_code, delivery, total)
  values (p_order->>'number', (p_order->>'requestId')::uuid, p_order->>'requestHash', (p_order->>'test')::boolean,
          p_order->'contact', (p_order->>'subtotal')::integer, coalesce((p_order->>'discount')::integer, 0), p_order->>'discountCode',
          (p_order->>'delivery')::integer, (p_order->>'total')::integer)
  on conflict do nothing
  returning id into v_id;

  if v_id is null then
    select * into v_old from public.orders where request_id = (p_order->>'requestId')::uuid;
    if not found then return '{"refused": "number_taken"}'; end if;
    if v_old.request_hash <> p_order->>'requestHash' then return '{"refused": "reused"}'; end if;
    return public.get_order(v_old.number);
  end if;

  insert into public.order_items (order_id, position, details, qty, unit, total)
  select v_id, n, item - 'qty' - 'unit' - 'total', (item->>'qty')::integer, (item->>'unit')::integer, (item->>'total')::integer
  from jsonb_array_elements(p_order->'items') with ordinality as t(item, n);

  insert into public.order_files (order_id, file_id, name, width, height, original)
  select v_id, (f->>'id')::uuid, f->>'name', round((f->>'w')::numeric), round((f->>'h')::numeric), (f->>'original')::boolean
  from jsonb_array_elements(p_order->'files') as f;

  return public.get_order(p_order->>'number');
end $$;

revoke execute on function public.quote_discount(text, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.quote_discount(text, integer, text, text, text) to service_role;
