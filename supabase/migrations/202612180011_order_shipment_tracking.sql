-- Shipment tracking details recorded by fulfilment/admin tools.
alter table public.orders
 add column if not exists carrier_name text,
 add column if not exists tracking_number text,
 add column if not exists tracking_url text,
 add column if not exists shipped_at timestamptz,
 add column if not exists delivered_at timestamptz;

alter table public.orders
 drop constraint if exists orders_tracking_url_https_check;
alter table public.orders
 add constraint orders_tracking_url_https_check
 check (tracking_url is null or tracking_url ~ '^https://');

create index if not exists orders_tracking_number_idx
 on public.orders(tracking_number) where tracking_number is not null;
