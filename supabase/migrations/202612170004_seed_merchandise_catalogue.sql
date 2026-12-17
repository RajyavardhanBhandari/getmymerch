-- Initial preview catalogue. Replace photography and specs with approved supplier assets before selling.
insert into public.products (slug,name,description,category,base_price_paise,sku,status,featured,images)
values
('everyday-classic-tee','Everyday Classic Tee','A soft, everyday cotton tee ready for your brand artwork.','Apparel',49900,'GMM-TEE-001','active',true,'[{"url":"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=85","alt":"Classic white T-shirt"}]'::jsonb),
('heavyweight-oversized-tee','Heavyweight Oversized Tee','A relaxed heavyweight silhouette for team and creator drops.','Apparel',69900,'GMM-TEE-002','active',true,'[{"url":"https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900&q=85","alt":"Oversized T-shirt"}]'::jsonb),
('signature-cotton-hoodie','Signature Cotton Hoodie','A warm layer with room for a bold custom print.','Apparel',119900,'GMM-HOD-001','active',true,'[{"url":"https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&q=85","alt":"Cotton hoodie"}]'::jsonb),
('everyday-canvas-tote','Everyday Canvas Tote','A reusable canvas carry-all for your brand.','Bags',34900,'GMM-TOT-001','active',false,'[{"url":"https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=900&q=85","alt":"Canvas tote bag"}]'::jsonb),
('creator-crew-sweatshirt','Creator Crew Sweatshirt','A comfortable crew sweatshirt for communities and teams.','Apparel',89900,'GMM-SWT-001','active',false,'[{"url":"https://images.unsplash.com/photo-1578681994506-b8f463449011?w=900&q=85","alt":"Crew sweatshirt"}]'::jsonb),
('essential-coffee-mug','Essential Coffee Mug','An everyday ceramic mug for branded gifting.','Drinkware',24900,'GMM-MUG-001','active',false,'[{"url":"https://images.unsplash.com/photo-1514228742587-6b1558f87870?w=900&q=85","alt":"Ceramic coffee mug"}]'::jsonb)
on conflict (slug) do nothing;

insert into public.product_variants (product_id,name,sku,size,color,price_delta_paise,stock_on_hand,is_active)
select p.id, s.size || ' / ' || c.color, p.sku || '-' || s.code || '-' || c.code, s.size, c.color, 0, 100, true
from public.products p
cross join (values ('S','S'),('M','M'),('L','L'),('XL','XL'),('2XL','2X')) as s(size,code)
cross join (values ('White','WH'),('Black','BK')) as c(color,code)
where p.slug in ('everyday-classic-tee','heavyweight-oversized-tee','signature-cotton-hoodie','creator-crew-sweatshirt')
on conflict (sku) do nothing;

insert into public.product_variants (product_id,name,sku,size,color,price_delta_paise,stock_on_hand,is_active)
select id,'Standard / Natural',sku || '-STD-NAT', 'Standard','Natural',0,100,true from public.products
where slug='everyday-canvas-tote'
on conflict (sku) do nothing;

insert into public.product_variants (product_id,name,sku,size,color,price_delta_paise,stock_on_hand,is_active)
select id,'Standard / White',sku || '-STD-WH','Standard','White',0,100,true from public.products
where slug='essential-coffee-mug'
on conflict (sku) do nothing;

create index if not exists products_status_category_idx on public.products(status,category);
create index if not exists product_variants_product_id_idx on public.product_variants(product_id);
create index if not exists orders_user_placed_at_idx on public.orders(user_id,placed_at desc);
create index if not exists orders_payment_order_id_idx on public.orders(payment_order_id);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
