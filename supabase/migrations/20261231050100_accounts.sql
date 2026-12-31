-- Customer accounts and their saved designs. Supabase Auth only checks the emailed code;
-- the orders API keeps its own sessions, so signed-in browsers never touch the database.

create table public.customers (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  -- The address of the latest order, to fill in the next one.
  contact jsonb,
  created_at timestamptz not null default now()
);

create table public.customer_sessions (
  -- SHA-256 of the cookie, so a copy of this table signs nobody in.
  token_hash text primary key,
  customer_id uuid not null references public.customers on delete cascade,
  expires_at timestamptz not null
);
create index customer_sessions_customer on public.customer_sessions (customer_id);

-- Codes asked for and tried for one email address, so a code cannot be guessed. Holds a hash, not the address.
create table public.sign_in_tries (
  email_hash text not null,
  kind text not null check (kind in ('send', 'check')),
  hour timestamptz not null,
  tries integer not null default 1,
  primary key (email_hash, kind, hour)
);

create table public.saved_designs (
  customer_id uuid not null references public.customers on delete cascade,
  id uuid not null,
  name text not null check (length(name) between 1 and 60),
  slug text not null,
  -- colour, options and design, in the same shape as an order item
  details jsonb not null,
  file_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (customer_id, id)
);

create table public.design_files (
  customer_id uuid not null references public.customers on delete cascade,
  file_id uuid not null,
  name text not null,
  original boolean not null,
  type text,
  bytes integer not null default 0,
  uploaded_at timestamptz,
  primary key (customer_id, file_id)
);

alter table public.orders add column customer_id uuid references public.customers on delete set null;
create index orders_customer on public.orders (customer_id, created_at desc) where customer_id is not null;

alter table public.customers enable row level security;
alter table public.customer_sessions enable row level security;
alter table public.sign_in_tries enable row level security;
alter table public.saved_designs enable row level security;
alter table public.design_files enable row level security;
revoke all on public.customers, public.customer_sessions, public.sign_in_tries, public.saved_designs, public.design_files from anon, authenticated;
grant select, insert, update, delete on public.customers, public.customer_sessions, public.sign_in_tries, public.saved_designs, public.design_files to service_role;

-- True while this address may still ask for, or try, a code in this hour.
create function public.allow_sign_in_try(p_email_hash text, p_kind text, p_max integer) returns boolean
language plpgsql set search_path = '' as $$
declare v_tries integer;
begin
  delete from public.sign_in_tries where hour < now() - interval '1 day';
  insert into public.sign_in_tries as t (email_hash, kind, hour) values (p_email_hash, p_kind, date_trunc('hour', now()))
  on conflict (email_hash, kind, hour) do update set tries = t.tries + 1
  returning tries into v_tries;
  return v_tries <= p_max;
end $$;

create function public.start_session(p_id uuid, p_email text, p_token_hash text, p_days integer) returns jsonb
language plpgsql set search_path = '' as $$
begin
  insert into public.customers (id, email) values (p_id, p_email) on conflict (id) do update set email = excluded.email;
  delete from public.customer_sessions where expires_at < now();
  insert into public.customer_sessions (token_hash, customer_id, expires_at) values (p_token_hash, p_id, now() + make_interval(days => p_days));
  return public.get_session(p_token_hash);
end $$;

create function public.get_session(p_token_hash text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'email', c.email, 'contact', c.contact)
  from public.customer_sessions s join public.customers c on c.id = s.customer_id
  where s.token_hash = p_token_hash and s.expires_at > now()
$$;

create function public.end_session(p_token_hash text) returns boolean
language sql set search_path = '' as $$
  with gone as (delete from public.customer_sessions where token_hash = p_token_hash returning 1) select exists (select 1 from gone)
$$;

-- Puts an order in an account and remembers its address. An order that has an owner keeps it.
create function public.claim_order(p_customer uuid, p_number text) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.orders set customer_id = p_customer where number = p_number and customer_id is null;
  if not found then return false; end if;
  update public.customers c set contact = o.contact from public.orders o
  where c.id = p_customer and o.number = p_number
    and not exists (select 1 from public.orders n where n.customer_id = p_customer and n.created_at > o.created_at);
  return true;
end $$;

-- Paid orders, and unpaid ones that are recent enough to finish.
create function public.customer_orders(p_customer uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.get_order(o.number) order by o.created_at desc), '[]') from (
    select number, created_at from public.orders
    where customer_id = p_customer and (status = 'paid' or created_at > now() - interval '2 days')
    order by created_at desc limit 50) o
$$;

create function public.customer_designs(p_customer uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(d.details || jsonb_build_object('id', d.id, 'name', d.name, 'slug', d.slug, 'updatedAt', d.updated_at,
    'files', (select coalesce(jsonb_agg(jsonb_build_object('id', f.file_id, 'name', f.name, 'original', f.original, 'uploaded', f.uploaded_at is not null)), '[]')
              from public.design_files f where f.customer_id = d.customer_id and f.file_id = any (d.file_ids))) order by d.updated_at desc), '[]')
  from public.saved_designs d where d.customer_id = p_customer
$$;

-- Forgets pictures that no saved design uses any more, and returns their ids so the files can go too.
create function public.drop_design_files(p_customer uuid) returns jsonb
language sql set search_path = '' as $$
  with gone as (
    delete from public.design_files f where f.customer_id = p_customer
      and not exists (select 1 from public.saved_designs d where d.customer_id = p_customer and f.file_id = any (d.file_ids))
    returning f.file_id)
  select coalesce(jsonb_agg(file_id), '[]') from gone
$$;

-- Returns the ids of pictures that are no longer needed, or {"refused": "full"}.
create function public.save_design(p_customer uuid, p_design jsonb, p_max integer) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.customers where id = p_customer for update;
  if not exists (select 1 from public.saved_designs where customer_id = p_customer and id = (p_design->>'id')::uuid)
     and (select count(*) from public.saved_designs where customer_id = p_customer) >= p_max then
    return '{"refused": "full"}';
  end if;
  insert into public.saved_designs as d (customer_id, id, name, slug, details, file_ids)
  values (p_customer, (p_design->>'id')::uuid, p_design->>'name', p_design->>'slug', p_design->'details',
          array(select (f->>'id')::uuid from jsonb_array_elements(p_design->'files') f))
  on conflict (customer_id, id) do update
    set name = excluded.name, slug = excluded.slug, details = excluded.details, file_ids = excluded.file_ids, updated_at = now();
  insert into public.design_files (customer_id, file_id, name, original)
  select p_customer, (f->>'id')::uuid, f->>'name', (f->>'original')::boolean from jsonb_array_elements(p_design->'files') f
  on conflict do nothing;
  return public.drop_design_files(p_customer);
end $$;

create function public.delete_design(p_customer uuid, p_id uuid) returns jsonb
language plpgsql set search_path = '' as $$
begin
  delete from public.saved_designs where customer_id = p_customer and id = p_id;
  return public.drop_design_files(p_customer);
end $$;

-- One picture of this customer's, with how much they already store.
create function public.get_design_file(p_customer uuid, p_file uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', f.file_id, 'name', f.name, 'uploaded', f.uploaded_at is not null,
    'stored', (select coalesce(sum(x.bytes), 0) from public.design_files x where x.customer_id = p_customer))
  from public.design_files f where f.customer_id = p_customer and f.file_id = p_file
$$;

create function public.mark_design_file(p_customer uuid, p_file uuid, p_type text, p_bytes integer) returns boolean
language sql set search_path = '' as $$
  with done as (update public.design_files set type = p_type, bytes = p_bytes, uploaded_at = now()
    where customer_id = p_customer and file_id = p_file returning 1) select exists (select 1 from done)
$$;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_catalog.pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'allow_sign_in_try', 'start_session', 'get_session', 'end_session', 'claim_order', 'customer_orders', 'customer_designs',
    'drop_design_files', 'save_design', 'delete_design', 'get_design_file', 'mark_design_file')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
