import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { isRecord } from "@/lib/payments/razorpay";
function slugify(value:string){return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)}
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
 for(const row of rows)for(const other of rows){if(row===other||row.variant_id!==other.variant_id)continue;const rowEnd=row.max_quantity??Infinity,otherEnd=other.max_quantity??Infinity;if(row.min_quantity<=otherEnd&&other.min_quantity<=rowEnd&&row.min_quantity!==other.min_quantity)throw new Error("Pricing tier quantity ranges must not overlap within the same product or variant.");}
 return rows;
}
export async function POST(request:NextRequest){
 const {supabase,authorized,userId}=await requireAdmin();
 if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid product payload."},{status:400});
  const name=typeof body.name==="string"?body.name.trim():"";const category=typeof body.category==="string"?body.category.trim():"";
  const price=Number(body.price);const stock=Math.floor(Number(body.stock??0));
  if(name.length<3||category.length<2||!Number.isFinite(price)||price<=0||price>1000000||!Number.isInteger(stock)||stock<0||stock>100000)return NextResponse.json({error:"Enter a product name, category, valid price and stock quantity."},{status:400});
  const priceTiers=parseTiers(body.price_tiers);const slug=slugify(typeof body.slug==="string"?body.slug:name);const sku=typeof body.sku==="string"&&body.sku.trim()?body.sku.trim().slice(0,64):null;
  const {data:product,error}=await supabase.from("products").insert({name,slug,description:typeof body.description==="string"?body.description.slice(0,4000):"",category,base_price_paise:Math.round(price*100),sku,status:body.status==="active"?"active":"draft",featured:body.featured===true,images:parseImages(body.images)}).select("id,name,slug,base_price_paise,sku,status").single();
  if(error||!product)throw error||new Error("Product creation did not return a product.");
  const variants=Array.isArray(body.variants)?body.variants:[{name:"Standard",stock}];
  const variantRows=variants.slice(0,100).map((v:unknown,i:number)=>{
   if(!isRecord(v))throw new Error("A product variant is invalid.");
   const variantName=typeof v.name==="string"?v.name.trim():"";const variantStock=Math.floor(Number(v.stock??stock));const delta=Math.round(Number(v.price_delta??0)*100);
   if(!variantName||!Number.isInteger(variantStock)||variantStock<0||variantStock>100000||!Number.isFinite(delta))throw new Error("A product variant has invalid name, price or stock.");
   return {product_id:product.id,name:variantName,sku:typeof v.sku==="string"&&v.sku.trim()?v.sku.trim().slice(0,64):null,size:typeof v.size==="string"?v.size:null,color:typeof v.color==="string"?v.color:null,price_delta_paise:delta,stock_on_hand:variantStock,is_active:true};
  });
  const {data:createdVariants,error:variantError}=await supabase.from("product_variants").insert(variantRows).select("id");
  if(variantError){await supabase.from("products").delete().eq("id",product.id);throw variantError;}
  if(priceTiers?.length){
   const allowed=new Set((createdVariants||[]).map(v=>v.id));
   if(priceTiers.some(t=>t.variant_id&&!allowed.has(t.variant_id)))throw new Error("A pricing tier references a variant not created for this product.");
   const {error:tierError}=await supabase.rpc("admin_replace_product_price_tiers",{p_product_id:product.id,p_tiers:priceTiers.map(t=>({variant_id:t.variant_id,min_quantity:t.min_quantity,max_quantity:t.max_quantity,unit_price_paise:t.unit_price_paise,label:t.label,is_active:true}))});
   if(tierError){await supabase.from("products").delete().eq("id",product.id);throw tierError;}
  }
  return NextResponse.json({product},{status:201});
 }catch(error){console.error("admin_create_product_failed",error);return NextResponse.json({error:error instanceof Error?error.message:"Unable to create product."},{status:400})}
}
