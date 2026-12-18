import { NextResponse,type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isRecord } from "@/lib/payments/razorpay";
const slugify=(s:string)=>s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70);
function parseImages(raw:unknown){
 if(raw===undefined)return [];
 if(!Array.isArray(raw)||raw.length>12)throw new Error("Add up to 12 product images.");
 return raw.map((entry:unknown)=>{
  if(!entry||typeof entry!=="object"||Array.isArray(entry))throw new Error("A product image entry is invalid.");
  const item=entry as Record<string,unknown>;if(typeof item.url!=="string"||item.url.length>2000)throw new Error("Each product image needs a valid URL.");
  try{const url=new URL(item.url);if(url.protocol!=="https:"&&url.protocol!=="http:")throw new Error("invalid protocol");return {url:url.toString(),alt:typeof item.alt==="string"?item.alt.slice(0,160):null}}
  catch{throw new Error("Product image URLs must be absolute HTTP or HTTPS URLs.")}
 });
}
function parseTiers(raw:unknown){
 if(raw===undefined)return null;
 if(!Array.isArray(raw)||raw.length>40)throw new Error("Add up to 40 pricing tiers.");
 const rows=raw.map((v:unknown)=>{
  if(!v||typeof v!=="object"||Array.isArray(v))throw new Error("A pricing tier is invalid.");
  const x=v as Record<string,unknown>;const min=Math.floor(Number(x.min_quantity));const max=x.max_quantity===null||x.max_quantity===""||x.max_quantity===undefined?null:Math.floor(Number(x.max_quantity));const price=Number(x.unit_price);
  if(!Number.isInteger(min)||min<1||min>100000||(max!==null&&(!Number.isInteger(max)||max<min))||!Number.isFinite(price)||price<=0||price>1000000)throw new Error("Each tier needs a valid quantity range and unit price.");
  return {variant_id:typeof x.variant_id==="string"&&x.variant_id?x.variant_id:null,min_quantity:min,max_quantity:max,unit_price_paise:Math.round(price*100),label:typeof x.label==="string"?x.label.slice(0,60):null,is_active:true};
 });
 for(const row of rows)for(const other of rows){if(row===other||row.variant_id!==other.variant_id)continue;const end=row.max_quantity??Infinity,otherEnd=other.max_quantity??Infinity;if(row.min_quantity<=otherEnd&&other.min_quantity<=end&&row.min_quantity!==other.min_quantity)throw new Error("Pricing ranges must not overlap for the same scope.");}
 return rows;
}

export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const {id}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid product update."},{status:400});
  const tiers=parseTiers(body.price_tiers);const patch:Record<string,unknown>={};if(typeof body.name==="string"){const v=body.name.trim();if(v.length<3||v.length>120)return NextResponse.json({error:"Product name must contain 3–120 characters."},{status:400});patch.name=v;patch.slug=slugify(typeof body.slug==="string"?body.slug:v)}
  if(typeof body.description==="string")patch.description=body.description.slice(0,4000);if(typeof body.category==="string")patch.category=body.category.slice(0,80);
  if(body.price!==undefined){const n=Number(body.price);if(!Number.isFinite(n)||n<=0||n>1000000)return NextResponse.json({error:"Invalid product price."},{status:400});patch.base_price_paise=Math.round(n*100)}
  if(["draft","active","archived"].includes(String(body.status)))patch.status=body.status;
  if(typeof body.featured==="boolean")patch.featured=body.featured;if(body.images!==undefined)patch.images=parseImages(body.images);
  if(Object.keys(patch).length===0)return NextResponse.json({error:"No supported fields to update."},{status:400});
  const {data,error}=await supabase.from("products").update(patch).eq("id",id).select("id,name,slug,status,category,base_price_paise,sku,featured,images").single();if(error)throw error;
  if(tiers!==null){
   const {data:variantRows,error:variantReadError}=await supabase.from("product_variants").select("id").eq("product_id",id);
   if(variantReadError)throw variantReadError;
   const allowedIds=new Set((variantRows||[]).map(v=>v.id));
   if(tiers.some(t=>t.variant_id&&!allowedIds.has(t.variant_id)))return NextResponse.json({error:"A pricing tier references a variant that does not belong to this product."},{status:400});
   const {error:tierError}=await supabase.rpc("admin_replace_product_price_tiers",{p_product_id:id,p_tiers:tiers.map(t=>({variant_id:t.variant_id,min_quantity:t.min_quantity,max_quantity:t.max_quantity,unit_price_paise:t.unit_price_paise,label:t.label,is_active:true}))});
   if(tierError)throw tierError;
  }
  const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"product.updated",entity_type:"product",entity_id:id,metadata:{...patch,price_tiers_updated:tiers!==null}});return NextResponse.json({product:data});
 }catch(error){console.error("admin_product_update_failed",error);return NextResponse.json({error:"Could not update this product. Check its SKU and slug are unique."},{status:400})}
}
export async function DELETE(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const {id}=await params;const {data,error}=await supabase.from("products").update({status:"archived"}).eq("id",id).select("id,name,status").single();if(error)throw error;const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"product.archived",entity_type:"product",entity_id:id,metadata:{name:data.name}});return NextResponse.json({product:data})}catch(error){console.error("admin_product_archive_failed",error);return NextResponse.json({error:"Could not archive this product."},{status:400})}
}
