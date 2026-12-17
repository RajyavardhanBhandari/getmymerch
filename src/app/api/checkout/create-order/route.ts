import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { razorpayAuthHeader } from "@/lib/payments/razorpay";
import { isRecord } from "@/lib/payments/razorpay";
export const runtime = "nodejs";
type ItemInput={product_id:string;variant_id?:string;design_id?:string;quantity:number};
function validAddress(v:unknown){if(!isRecord(v))return false;return ["recipient_name","phone","line1","city","state","postal_code"].every(k=>typeof v[k]==="string"&&String(v[k]).trim().length>0)}
export async function POST(request:NextRequest){
 try{
  const auth=await createClient();const {data:claimsData}=await auth.auth.getClaims();const claims=claimsData?.claims as {sub?:string;email?:string}|undefined;
  if(!claims?.sub)return NextResponse.json({error:"Sign in before checkout."},{status:401});
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid checkout payload."},{status:400});
  const {customer_name,customer_email,customer_phone,shipping_address,items,customer_note}=body;
  if(typeof customer_name!=="string"||customer_name.trim().length<2)return NextResponse.json({error:"Enter the recipient's name."},{status:400});
  const email=typeof customer_email==="string"?customer_email:claims.email;
  if(typeof email!=="string"||!/^\S+@\S+\.\S+$/.test(email))return NextResponse.json({error:"Enter a valid email address."},{status:400});
  if(!validAddress(shipping_address))return NextResponse.json({error:"Complete the shipping address."},{status:400});
  if(!Array.isArray(items)||items.length<1||items.length>30)return NextResponse.json({error:"Your cart is empty or contains too many different items."},{status:400});
  const parsed:ItemInput[]=[];
  for(const raw of items){if(!isRecord(raw)||typeof raw.product_id!=="string"||!Number.isInteger(raw.quantity)||Number(raw.quantity)<1||Number(raw.quantity)>500)return NextResponse.json({error:"One or more cart items are invalid."},{status:400});parsed.push({product_id:raw.product_id,variant_id:typeof raw.variant_id==="string"?raw.variant_id:undefined,design_id:typeof raw.design_id==="string"?raw.design_id:undefined,quantity:Number(raw.quantity)})}
  const keyId=process.env.RAZORPAY_KEY_ID,keySecret=process.env.RAZORPAY_KEY_SECRET;
  if(!keyId||!keySecret)return NextResponse.json({error:"Online checkout is not configured yet. Contact the store team."},{status:503});
  const db=createAdminClient();const orderItems:{product_id:string;variant_id:string|null;design_id:string|null;product_name:string;product_sku:string|null;variant_label:string|null;quantity:number;unit_price_paise:number;line_total_paise:number;artwork_snapshot:Record<string,unknown>}[]=[];
  let subtotal=0;
  for(const item of parsed){
   const {data:product,error:productError}=await db.from("products").select("id,name,sku,base_price_paise,status").eq("id",item.product_id).eq("status","active").maybeSingle();
   if(productError||!product)return NextResponse.json({error:"A product in your cart is no longer available."},{status:409});
   let unitPrice=Number(product.base_price_paise),variantLabel:string|null=null;
   if(item.variant_id){
    const {data:variant,error:variantError}=await db.from("product_variants").select("id,name,size,color,price_delta_paise,stock_on_hand,is_active").eq("id",item.variant_id).eq("product_id",product.id).eq("is_active",true).maybeSingle();
    if(variantError||!variant)return NextResponse.json({error:"A selected product variant is unavailable."},{status:409});
    if(Number(variant.stock_on_hand)<item.quantity)return NextResponse.json({error:"Not enough stock for "+product.name+" ("+variant.name+")."},{status:409});
    unitPrice+=Number(variant.price_delta_paise);variantLabel=variant.name;
   }
   let artwork:Record<string,unknown>={};
   if(item.design_id){
    const {data:design,error:designError}=await db.from("designs").select("id,title,preview_path,editor_state,product_id,user_id").eq("id",item.design_id).eq("user_id",claims.sub).maybeSingle();
    if(designError||!design||design.product_id!==product.id)return NextResponse.json({error:"A saved design could not be verified."},{status:409});
    artwork={design_id:design.id,title:design.title,preview_path:design.preview_path,editor_state:design.editor_state};
   }
   const line=unitPrice*item.quantity;if(!Number.isSafeInteger(line)||line<0)return NextResponse.json({error:"Invalid product pricing."},{status:400});
   subtotal+=line;orderItems.push({product_id:product.id,variant_id:item.variant_id??null,design_id:item.design_id??null,product_name:product.name,product_sku:product.sku,variant_label:variantLabel,quantity:item.quantity,unit_price_paise:unitPrice,line_total_paise:line,artwork_snapshot:artwork});
  }
  if(!Number.isSafeInteger(subtotal)||subtotal<100)return NextResponse.json({error:"The order total is below the payment provider minimum."},{status:400});
  // Shipping/tax remain zero until the store's shipping and tax configuration is provisioned.
  const shipping=0,tax=0,discount=0,total=subtotal+shipping+tax-discount;
  const rpResponse=await fetch("https://api.razorpay.com/v1/orders",{method:"POST",headers:{"Authorization":razorpayAuthHeader(keyId,keySecret),"Content-Type":"application/json"},body:JSON.stringify({amount:total,currency:"INR",receipt:"GMM-"+Date.now(),notes:{customer_id:claims.sub}}),cache:"no-store"});
  const rpData=await rpResponse.json() as {id?:string;error?:{description?:string}};
  if(!rpResponse.ok||!rpData.id)return NextResponse.json({error:rpData.error?.description||"Payment provider could not create the order."},{status:502});
  const {data:order,error:orderError}=await db.from("orders").insert({user_id:claims.sub,customer_name:customer_name.trim(),customer_email:email,customer_phone:typeof customer_phone==="string"?customer_phone:null,shipping_address,billing_address:shipping_address,subtotal_paise:subtotal,shipping_paise:shipping,tax_paise:tax,discount_paise:discount,total_paise:total,currency:"INR",status:"pending",payment_status:"pending",payment_provider:"razorpay",payment_order_id:rpData.id,customer_note:typeof customer_note==="string"?customer_note.slice(0,1000):null}).select("id,order_number,total_paise,payment_order_id").single();
  if(orderError||!order){return NextResponse.json({error:"Unable to save your order. Please contact support before retrying."},{status:500})}
  const rows=orderItems.map(i=>({...i,order_id:order.id}));
  const {error:itemError}=await db.from("order_items").insert(rows);
  if(itemError){await db.from("orders").delete().eq("id",order.id);return NextResponse.json({error:"Unable to save order items. Please contact support."},{status:500})}
  return NextResponse.json({order_id:order.id,order_number:order.order_number,razorpay_order_id:rpData.id,amount:total,currency:"INR",key_id:keyId,customer:{name:customer_name,email,contact:customer_phone||""}});
 }catch(error){console.error("checkout_create_order_failed",error);return NextResponse.json({error:"Checkout could not be completed. Please try again."},{status:500})}
}
