import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";

export const dynamic="force-dynamic";
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type CartInput={product_id:string;variant_id:string;design_id:string;quantity:number};
type CartRow={product_id:string;variant_id:string;design_id:string;quantity:number;products:{name:string;base_price_paise:number;images:unknown;product_price_tiers:{id:string;variant_id:string|null;min_quantity:number;max_quantity:number|null;unit_price_paise:number;label:string|null}[]}|null;product_variants:{name:string;sku:string|null;price_delta_paise:number}|null};
function imageUrl(images:unknown){if(!Array.isArray(images))return "";const first=images[0] as {url?:unknown}|undefined;return typeof first?.url==="string"?first.url:""}

export async function GET(){
 try{
  const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
  if(!userId)return NextResponse.json({error:"Sign in to sync your cart."},{status:401});
  const {data,error}=await supabase.from("customer_cart_items").select("product_id,variant_id,design_id,quantity,products!inner(name,base_price_paise,images,product_price_tiers(id,variant_id,min_quantity,max_quantity,unit_price_paise,label)),product_variants!inner(name,sku,price_delta_paise)").eq("user_id",userId).order("updated_at",{ascending:false});
  if(error)throw error;
  const rows=(data||[]) as unknown as CartRow[];
  const items=rows.filter(row=>row.products&&row.product_variants).map(row=>{
   const product=row.products!,variant=row.product_variants!;
   const base=Number(product.base_price_paise||0)/100,delta=Number(variant.price_delta_paise||0)/100;
   return {product_id:row.product_id,variant_id:row.variant_id,design_id:row.design_id,name:product.name,variant_name:variant.name,unit_price:base+delta,base_price:base+delta,price_tiers:(product.product_price_tiers||[]).map(t=>({variant_id:t.variant_id,min_quantity:t.min_quantity,max_quantity:t.max_quantity,unit_price:Number(t.unit_price_paise)/100})),cart_variant_id:row.variant_id,image:imageUrl(product.images),quantity:row.quantity};
  });
  return NextResponse.json({items});
 }catch(error){console.error("cart_read_failed",error);return NextResponse.json({error:"Saved cart is temporarily unavailable."},{status:503})}
}

export async function POST(request:NextRequest){
 try{
  const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
  if(!userId)return NextResponse.json({error:"Sign in to sync your cart."},{status:401});
  const body:unknown=await request.json();if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid cart payload."},{status:400});
  const input=(body as {items?:unknown}).items;if(!Array.isArray(input)||input.length>30)return NextResponse.json({error:"Cart must contain at most 30 items."},{status:400});
  const unique=new Map<string,CartInput>();
  for(const raw of input){
   if(!raw||typeof raw!=="object"||Array.isArray(raw))return NextResponse.json({error:"A cart item is invalid."},{status:400});
   const item=raw as Record<string,unknown>;
   if(typeof item.product_id!=="string"||!idPattern.test(item.product_id)||typeof item.variant_id!=="string"||!idPattern.test(item.variant_id)||typeof item.design_id!=="string"||!idPattern.test(item.design_id)||!Number.isInteger(item.quantity)||Number(item.quantity)<1||Number(item.quantity)>500)return NextResponse.json({error:"A cart item has invalid product, variant, design or quantity."},{status:400});
   unique.set(item.design_id,{product_id:item.product_id,variant_id:item.variant_id,design_id:item.design_id,quantity:Number(item.quantity)});
  }
  const rows:Record<string,unknown>[]=[];
  for(const item of unique.values()){
   const {data:design,error:designError}=await supabase.from("designs").select("id,product_id").eq("id",item.design_id).eq("user_id",userId).maybeSingle();
   if(designError||!design||design.product_id!==item.product_id)return NextResponse.json({error:"A saved design could not be verified for this account."},{status:409});
   const {data:variant,error:variantError}=await supabase.from("product_variants").select("id").eq("id",item.variant_id).eq("product_id",item.product_id).eq("is_active",true).maybeSingle();
   if(variantError||!variant)return NextResponse.json({error:"A selected product option is unavailable."},{status:409});
   rows.push({...item,user_id:userId,updated_at:new Date().toISOString()});
  }
  if(rows.length){const {error}=await supabase.from("customer_cart_items").upsert(rows,{onConflict:"user_id,design_id"});if(error)throw error}
  return NextResponse.json({saved:rows.length});
 }catch(error){console.error("cart_save_failed",error);return NextResponse.json({error:"Saved cart could not be updated."},{status:503})}
}

export async function DELETE(request:NextRequest){
 try{
  const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
  if(!userId)return NextResponse.json({error:"Sign in to sync your cart."},{status:401});
  const designId=request.nextUrl.searchParams.get("design_id");
  if(designId&&!idPattern.test(designId))return NextResponse.json({error:"Invalid cart item."},{status:400});
  let query=supabase.from("customer_cart_items").delete().eq("user_id",userId);
  if(designId)query=query.eq("design_id",designId);
  const {error}=await query;if(error)throw error;
  return NextResponse.json({removed:true});
 }catch(error){console.error("cart_clear_failed",error);return NextResponse.json({error:"Saved cart could not be cleared."},{status:503})}
}
