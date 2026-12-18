import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
export const dynamic="force-dynamic";
export async function GET(){
 const {supabase,authorized}=await requireAdmin();
 if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const [ordersResult,productsResult,quotesResult,designsResult,jobsResult,customersResult,settingsResult,auditLogsResult,ordersCountResult,paidCountResult,customersCountResult,activeProductsCountResult,activeVariantsCountResult,pendingQuotesCountResult,pendingDesignReviewsCountResult,productionJobsCountResult]=await Promise.all([
   supabase.from("orders").select("id,order_number,user_id,customer_name,customer_email,customer_phone,status,payment_status,total_paise,carrier_name,tracking_number,tracking_url,shipped_at,delivered_at,placed_at,order_items(id,product_name,variant_label,quantity,unit_price_paise,line_total_paise)").order("placed_at",{ascending:false}).limit(100),
   supabase.from("products").select("id,name,slug,description,category,base_price_paise,sku,status,featured,images,product_variants(id,name,sku,size,color,price_delta_paise,stock_on_hand,stock_reserved,is_active),product_price_tiers(id,variant_id,min_quantity,max_quantity,unit_price_paise,label)").order("created_at",{ascending:false}).limit(200),
   supabase.from("quote_requests").select("id,user_id,company_name,contact_name,email,phone,request_type,items,quantity_estimate,target_delivery_date,budget_min_paise,budget_max_paise,notes,internal_note,status,quoted_amount_paise,quote_valid_until,created_at").order("created_at",{ascending:false}).limit(100),
   supabase.from("design_reviews").select("id,design_id,user_id,status,customer_comment,reviewer_comment,created_at,profiles(full_name,email),designs(id,title,product_id,artwork_path,print_ready,products(name))").order("created_at",{ascending:false}).limit(100),
   supabase.from("production_jobs").select("id,job_number,order_id,status,target_dispatch_at,production_notes,created_at,orders(order_number,customer_name,customer_email)").order("created_at",{ascending:false}).limit(100),
   supabase.from("profiles").select("id,email,full_name,created_at").order("created_at",{ascending:false}).limit(500),
   supabase.from("store_settings").select("value").eq("key","checkout_pricing").maybeSingle(),
   supabase.from("audit_logs").select("id,actor_id,action,entity_type,entity_id,metadata,created_at,profiles(full_name,email)").order("created_at",{ascending:false}).limit(200),
   supabase.from("orders").select("id",{count:"exact",head:true}),
   supabase.from("orders").select("id",{count:"exact",head:true}).eq("payment_status","paid"),
   supabase.from("profiles").select("id",{count:"exact",head:true}),
   supabase.from("products").select("id",{count:"exact",head:true}).eq("status","active"),
   supabase.from("product_variants").select("id",{count:"exact",head:true}).eq("is_active",true),
   supabase.from("quote_requests").select("id",{count:"exact",head:true}).in("status",["submitted","reviewing"]),
   supabase.from("design_reviews").select("id",{count:"exact",head:true}).eq("status","pending"),
   supabase.from("production_jobs").select("id",{count:"exact",head:true})
  ]);
  for(const result of [ordersResult,productsResult,quotesResult,designsResult,jobsResult,customersResult,settingsResult,auditLogsResult,ordersCountResult,paidCountResult,customersCountResult,activeProductsCountResult,activeVariantsCountResult,pendingQuotesCountResult,pendingDesignReviewsCountResult,productionJobsCountResult])if(result.error)throw result.error;
  const orders=ordersResult.data||[],products=productsResult.data||[];
  const paidTotalPages=Math.ceil((paidCountResult.count||0)/1000),activeVariantPages=Math.ceil((activeVariantsCountResult.count||0)/1000);
  const [paidTotals,variantStock]=await Promise.all([
   Promise.all(Array.from({length:paidTotalPages},async(_,page)=>{const result=await supabase.from("orders").select("total_paise").eq("payment_status","paid").order("placed_at",{ascending:false}).range(page*1000,page*1000+999);if(result.error)throw result.error;return result.data||[]})),
   Promise.all(Array.from({length:activeVariantPages},async(_,page)=>{const result=await supabase.from("product_variants").select("stock_on_hand,stock_reserved").eq("is_active",true).range(page*1000,page*1000+999);if(result.error)throw result.error;return result.data||[]}))
  ]);
  const revenue=paidTotals.flat().reduce((sum,o)=>sum+Number(o.total_paise||0),0);
  const lowStockVariants=variantStock.flat().filter(v=>Number(v.stock_on_hand)-Number(v.stock_reserved)<10).length;
  return NextResponse.json({
   integrations:{supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)&&(process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY)),razorpay_checkout:Boolean(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET),razorpay_webhook:Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),transactional_email:Boolean(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM)},
   metrics:{gross_sales_paise:revenue,paid_orders:paidCountResult.count||0,total_orders:ordersCountResult.count||0,customers:customersCountResult.count||0,active_products:activeProductsCountResult.count||0,low_stock_variants:lowStockVariants,pending_quotes:pendingQuotesCountResult.count||0,pending_design_reviews:pendingDesignReviewsCountResult.count||0,production_jobs:productionJobsCountResult.count||0},
   orders,products,quotes:quotesResult.data||[],designReviews:designsResult.data||[],productionJobs:jobsResult.data||[],customers:customersResult.data||[],auditLogs:auditLogsResult.data||[],settings:settingsResult.data?.value||{flat_shipping_paise:0,free_shipping_threshold_paise:0,gst_percent:0,prices_include_tax:false}
  });
 }catch(error){console.error("admin_dashboard_failed",error);return NextResponse.json({error:"Unable to load admin data. Confirm that the latest database migrations have been applied."},{status:503})}
}
