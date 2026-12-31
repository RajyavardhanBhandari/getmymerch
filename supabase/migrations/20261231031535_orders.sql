-- Orders, their items, artwork and payments.
-- Only the orders API may read or change these, with the secret key. Money is in paise.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  request_id uuid not null unique,
  request_hash text not null,
  status text not null default 'pending_payment' check (status in ('pending_payment', 'paid')),
  test boolean not null,
  contact jsonb not null,
  subtotal integer not null check (subtotal > 0),
  delivery integer not null check (delivery >= 0),
  total integer not null,
  provider_order_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  check (total = subtotal + delivery),
  check ((status = 'paid') = (paid_at is not null))
);
create index orders_status_created on public.orders (status, created_at desc);

create table public.order_items (
  order_id uuid not null references public.orders on delete cascade,
  position smallint not null,
  -- The item exactly as confirmed: product, colour, options, design in mm, sizes and names.
  details jsonb not null,
  qty integer not null check (qty > 0),
  unit integer not null check (unit > 0),
  total integer not null check (total = qty * unit),
  primary key (order_id, position)
);

create table public.order_files (
  order_id uuid not null references public.orders on delete cascade,
  file_id uuid not null,
  name text not null,
  width integer not null,
  height integer not null,
  original boolean not null,
  type text,
  bytes integer,
  uploaded_at timestamptz,
  primary key (order_id, file_id)
);

create table public.payments (
  id text primary key,
  order_id uuid not null references public.orders on delete restrict,
  amount integer not null,
  status text not null check (status in ('created', 'authorized', 'captured', 'refunded', 'failed')),
  method text,
  problem text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order on public.payments (order_id, created_at desc);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_files enable row level security;
alter table public.payments enable row level security;
revoke all on public.orders, public.order_items, public.order_files, public.payments from anon, authenticated;
grant select, insert, update, delete on public.orders, public.order_items, public.order_files, public.payments to service_role;

-- One order as the API expects it.
create function public.get_order(p_number text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'number', o.number, 'status', o.status, 'test', o.test, 'createdAt', o.created_at, 'paidAt', o.paid_at,
    'contact', o.contact, 'subtotal', o.subtotal, 'delivery', o.delivery, 'total', o.total, 'providerOrderId', o.provider_order_id,
    'items', (select jsonb_agg(i.details || jsonb_build_object('qty', i.qty, 'unit', i.unit, 'total', i.total) order by i.position)
              from public.order_items i where i.order_id = o.id),
    'files', (select coalesce(jsonb_agg(jsonb_build_object('id', f.file_id, 'name', f.name, 'w', f.width, 'h', f.height,
                'original', f.original, 'type', f.type, 'uploaded', f.uploaded_at is not null) order by f.file_id), '[]')
              from public.order_files f where f.order_id = o.id),
    'paymentProblem', case when o.status = 'paid' then null else
      (select p.problem from public.payments p where p.order_id = o.id order by p.updated_at desc limit 1) end)
  from public.orders o where o.number = p_number
$$;

create function public.find_order_by_payment(p_provider_order_id text) returns jsonb
language sql stable set search_path = '' as $$
  select public.get_order(o.number) from public.orders o where o.provider_order_id = p_provider_order_id
$$;

create function public.create_order(p_order jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_id uuid;
  v_old public.orders;
begin
  insert into public.orders (number, request_id, request_hash, test, contact, subtotal, delivery, total)
  values (p_order->>'number', (p_order->>'requestId')::uuid, p_order->>'requestHash', (p_order->>'test')::boolean,
          p_order->'contact', (p_order->>'subtotal')::integer, (p_order->>'delivery')::integer, (p_order->>'total')::integer)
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

create function public.set_payment_order(p_number text, p_provider_order_id text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  update public.orders set provider_order_id = p_provider_order_id where number = p_number and provider_order_id is null;
  return public.get_order(p_number);
end $$;

create function public.mark_file_uploaded(p_number text, p_file_id uuid, p_type text, p_bytes integer) returns jsonb
language plpgsql set search_path = '' as $$
begin
  update public.order_files f set type = p_type, bytes = p_bytes, uploaded_at = now()
  from public.orders o where o.id = f.order_id and o.number = p_number and f.file_id = p_file_id;
  return public.get_order(p_number);
end $$;

create function public.record_payment(p_number text, p_payment jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_order public.orders;
begin
  select * into strict v_order from public.orders where number = p_number for update;
  if (p_payment->>'amount')::integer <> v_order.total or p_payment->>'providerOrderId' is distinct from v_order.provider_order_id then
    raise exception 'payment does not match order %', p_number;
  end if;

  insert into public.payments as p (id, order_id, amount, status, method, problem)
  values (p_payment->>'id', v_order.id, (p_payment->>'amount')::integer, p_payment->>'status', p_payment->>'method', p_payment->>'problem')
  on conflict (id) do update
    set status = excluded.status, method = excluded.method, problem = excluded.problem, updated_at = now()
    -- A late message must not undo a payment that already arrived.
    where p.order_id = excluded.order_id and (p.status not in ('captured', 'refunded') or excluded.status = 'refunded');

  if p_payment->>'status' = 'captured' then
    update public.orders set status = 'paid', paid_at = now() where id = v_order.id and status = 'pending_payment';
  end if;
  return public.get_order(p_number);
end $$;

-- New functions can be called by everyone unless told otherwise.
revoke execute on function
  public.get_order(text), public.find_order_by_payment(text), public.create_order(jsonb), public.set_payment_order(text, text),
  public.mark_file_uploaded(text, uuid, text, integer), public.record_payment(text, jsonb)
from public, anon, authenticated;
grant execute on function
  public.get_order(text), public.find_order_by_payment(text), public.create_order(jsonb), public.set_payment_order(text, text),
  public.mark_file_uploaded(text, uuid, text, integer), public.record_payment(text, jsonb)
to service_role;

-- Customers' original artwork. Private: there is no public address and no policy.
insert into storage.buckets (id, name, public, file_size_limit)
values ('order-artwork', 'order-artwork', false, 26214400)
on conflict (id) do nothing;
