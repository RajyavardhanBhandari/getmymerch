-- Customers may respond to a quote issued by the store, but cannot set pricing or internal fields.
drop policy if exists "customers respond to own quoted requests" on public.quote_requests;
create policy "customers respond to own quoted requests" on public.quote_requests
for update to authenticated
using (user_id=auth.uid() and status='quoted')
with check (user_id=auth.uid() and status in ('approved','rejected'));
