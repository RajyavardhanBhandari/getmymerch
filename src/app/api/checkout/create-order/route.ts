import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { razorpayAuthHeader, isRecord } from "@/lib/payments/razorpay";
export const runtime = "nodejs";
type ItemInput={product_id:string;variant_id:string;design_id:string;quantity:number};
function validAddress(v:unknown){if(!isRecord(v))return false;return ["recipient_name","phone","line1","city","state","postal_code"].every(k=>typeof v[k]==="string"&&String(v[k]).trim().length>0)}
export async function POST(request:NextRequest){
 try{
  const auth=await createClient();const {data:claimsData}=await auth.auth.getClaims();const claims=claimsData?.claims as {sub?:string;email?:string}|undefined;
  if(!claims?.sub)return NextResponse.json({error:"Sign in before checkout."},{status:401});
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid checkout payload."},{status:400});
  const {customer_name,customer_email,customer_phone,shipping_address,items,customer_note}=body; 
  const discountCode=typeof body.discount_code==="string"?body.discount_code.trim().toUpperCase():null;
  if(typeof customer_name!=="string"||customer_name.trim().length<2)return NextResponse.json({error:"Enter the recipient's name."},{status:400});
  const email=typeof customer_email==="string"?customer_email:claims.email;
  if(typeof email!=="string"||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:"Enter a valid email address."},{status:400});
  if(!validAddress(shipping_address))return NextResponse.json({error:"Complete the shipping address."},{status:400});
  if(!Array.isArray(items)||items.length<1||items.length>30)return NextResponse.json({error:"Your cart is empty or contains too many different items."},{status:400});
  const parsed:ItemInput[]=[];
  for(const raw of items){
   if(!isRecord(raw)||typeof raw.product_id!=="string"||typeof raw.variant_id!=="string"||typeof raw.design_id!=="string"||!Number.isInteger(raw.quantity)||Number(raw.quantity)<1||Number(raw.quantity)>500)return NextResponse.json({error:"Each custom item must include a product, variant, saved design and valid quantity."},{status:400});
   parsed.push({product_id:raw.product_id,variant_id:raw.variant_id,design_id:raw.design_id,quantity:Number(raw.quantity)});
  }
  const keyId=process.env.RAZORPAY_KEY_ID,keySecret=process.env.RAZORPAY_KEY_SECRET;
  if(!keyId||!keySecret)return NextResponse.json({error:"Online checkout is not configured yet. Contact the store team."},{status:503});
  const db=createAdminClient(); 
  const {error:expiryError}=await db.rpc("release_expired_pending_orders",{p_min_age_seconds:1800,p_limit:100}); 
  if(expiryError)throw expiryError; 
  let subtotal=0;
  for(const item of parsed){
   const {data:product,error:productError}=await db.from("products").select("id,name,base_price_paise,status").eq("id",item.product_id).eq("status","active").maybeSingle();
   if(productError||!product)return NextResponse.json({error:"A product in your cart is no longer available."},{status:409});
   const {data:variant,error:variantError}=await db.from("product_variants").select("id,name,price_delta_paise,stock_on_hand,stock_reserved,is_active").eq("id",item.variant_id).eq("product_id",product.id).eq("is_active",true).maybeSingle();
   if(variantError||!variant)return NextResponse.json({error:"A selected product variant is unavailable."},{status:409});
   if(Number(variant.stock_on_hand)-Number(variant.stock_reserved)<item.quantity)return NextResponse.json({error:"Not enough available stock for "+product.name+" ("+variant.name+")."},{status:409});
   const {data:design,error:designError}=await db.from("designs").select("id,product_id,user_id").eq("id",item.design_id).eq("user_id",claims.sub).maybeSingle();
   if(designError||!design||design.product_id!==product.id)return NextResponse.json({error:"A saved design could not be verified."},{status:409});
   const [productTiers,variantTiers]=await Promise.all([
    db.from("product_price_tiers").select("min_quantity,max_quantity,unit_price_paise").eq("product_id",product.id).is("variant_id",null).eq("is_active",true).lte("min_quantity",item.quantity).order("min_quantity",{ascending:false}).limit(20),
    db.from("product_price_tiers").select("min_quantity,max_quantity,unit_price_paise").eq("product_id",product.id).eq("variant_id",variant.id).eq("is_active",true).lte("min_quantity",item.quantity).order("min_quantity",{ascending:false}).limit(20)
   ]);
   if(productTiers.error||variantTiers.error)throw productTiers.error||variantTiers.error;
   const valid=(tier:{min_quantity:number;max_quantity:number|null;unit_price_paise:number}|undefined)=>tier&& (tier.max_quantity===null||tier.max_quantity>=item.quantity);
   const selectedTier=(variantTiers.data||[]).find(valid)||(productTiers.data||[]).find(valid);
   const unitPrice=selectedTier?Number(selectedTier.unit_price_paise):Number(product.base_price_paise)+Number(variant.price_delta_paise);
   const line=unitPrice*item.quantity;
   if(!Number.isSafeInteger(line)||line<=0||subtotal+line>2000000000)return NextResponse.json({error:"Invalid order pricing."},{status:400});
   subtotal+=line;
  }
  if(subtotal<100)return NextResponse.json({error:"The order subtotal is below the payment provider minimum."},{status:400});
  const {data:pricingRow,error:pricingError}=await db.from("store_settings").select("value").eq("key","checkout_pricing").maybeSingle();
  if(pricingError)throw pricingError;
  const pricing=(pricingRow?.value&&typeof pricingRow.value==="object"?pricingRow.value:{}) as Record<string,unknown>;
  const flatShipping=Math.max(0,Math.round(Number(pricing.flat_shipping_paise??0)||0));
  const freeThreshold=Math.max(0,Math.round(Number(pricing.free_shipping_threshold_paise??0)||0));
  const gstPercent=Math.max(0,Math.min(28,Number(pricing.gst_percent??0)||0));
  const pricesIncludeTax=pricing.prices_include_tax===true;
  let discount=0;
  if(discountCode){
   const {data:preview,error:discountError}=await db.rpc("preview_discount_code",{p_code:discountCode,p_subtotal_paise:subtotal});
   if(discountError||!preview)return NextResponse.json({error:discountError?.message||"Discount code could not be applied."},{status:400});
   discount=Math.max(0,Math.min(subtotal,Number(preview.discount_paise)||0));
  }
  const discountedSubtotal=subtotal-discount;
  const shipping=freeThreshold>0&&discountedSubtotal>=freeThreshold?0:flatShipping;
  const tax=gstPercent>0?Math.round(pricesIncludeTax?discountedSubtotal-(discountedSubtotal/(1+gstPercent/100)):discountedSubtotal*gstPercent/100):0;
  const total=discountedSubtotal+shipping+(pricesIncludeTax?0:tax);
  if(!Number.isSafeInteger(total)||total<100||total>2000000000)return NextResponse.json({error:"The order total is outside supported payment limits."},{status:400});
  const rpResponse=await fetch("https://api.razorpay.com/v1/orders",{method:"POST",headers:{"Authorization":razorpayAuthHeader(keyId,keySecret),"Content-Type":"application/json"},body:JSON.stringify({amount:total,currency:"INR",receipt:"GMM-"+Date.now(),notes:{customer_id:claims.sub}}),cache:"no-store"});
  const rpData=await rpResponse.json() as {id?:string;error?:{description?:string}};
  if(!rpResponse.ok||!rpData.id)return NextResponse.json({error:rpData.error?.description||"Payment provider could not create the order."},{status:502});
  const {data:order,error:orderError}=await db.rpc("create_pending_order_with_inventory",{
   p_user_id:claims.sub,p_customer_name:customer_name.trim(),p_customer_email:email,
   p_customer_phone:typeof customer_phone==="string"?customer_phone:null,
   p_shipping_address:shipping_address,p_customer_note:typeof customer_note==="string"?customer_note.slice(0,1000):null,
   p_payment_order_id:rpData.id,p_items:parsed,p_discount_code:discountCode
  });
  if(orderError||!order){
   console.error("atomic_order_reservation_failed",orderError);
   const message=orderError?.message||"Unable to reserve inventory for this order.";
   const status=message.toLowerCase().includes("stock")||message.toLowerCase().includes("available")?409:500;
   return NextResponse.json({error:status===409?"Some selected items are no longer available. Refresh your cart and try again.":"Unable to reserve your order. Please contact support before retrying."},{status});
  }
  if(Number(order.total_paise)!==total){
   await db.rpc("release_order_inventory",{p_payment_order_id:rpData.id,p_new_payment_status:"failed"});
   return NextResponse.json({error:"Pricing changed while your order was being prepared. Please review the updated total and try again."},{status:409});
  }
  return NextResponse.json({order_id:order.id,order_number:order.order_number,razorpay_order_id:rpData.id,subtotal_paise:order.subtotal_paise,shipping_paise:order.shipping_paise,tax_paise:order.tax_paise,amount:order.total_paise,currency:"INR",key_id:keyId,customer:{name:customer_name,email,contact:customer_phone||""}});
 }catch(error){console.error("checkout_create_order_failed",error);return NextResponse.json({error:"Checkout could not be completed. Please try again."},{status:500})}
}
