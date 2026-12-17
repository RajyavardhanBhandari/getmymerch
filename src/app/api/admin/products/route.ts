import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { isRecord } from "@/lib/payments/razorpay";
function slugify(value:string){return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)}
export async function POST(request:NextRequest){
 const {supabase,authorized,userId}=await requireAdmin();
 if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid product payload."},{status:400});
  const name=typeof body.name==="string"?body.name.trim():"";const category=typeof body.category==="string"?body.category.trim():"";
  const price=Number(body.price);const stock=Math.floor(Number(body.stock??0));
  if(name.length<3||category.length<2||!Number.isFinite(price)||price<=0||price>1000000||!Number.isInteger(stock)||stock<0||stock>100000)return NextResponse.json({error:"Enter a product name, category, valid price and stock quantity."},{status:400});
  const slug=slugify(typeof body.slug==="string"?body.slug:name);const sku=typeof body.sku==="string"&&body.sku.trim()?body.sku.trim().slice(0,64):null;
  const {data:product,error}=await supabase.from("products").insert({name,slug,description:typeof body.description==="string"?body.description.slice(0,4000):"",category,base_price_paise:Math.round(price*100),sku,status:body.status==="active"?"active":"draft",featured:body.featured===true,images:Array.isArray(body.images)?body.images.slice(0,12):[]}).select("id,name,slug,base_price_paise,sku,status").single();
  if(error||!product)throw error||new Error("Product creation did not return a product.");
  const variants=Array.isArray(body.variants)?body.variants:[{name:"Standard",stock}];
  const variantRows=variants.slice(0,100).map((v:unknown,i:number)=>{
   if(!isRecord(v))throw new Error("A product variant is invalid.");
   const variantName=typeof v.name==="string"?v.name.trim():"";const variantStock=Math.floor(Number(v.stock??stock));const delta=Math.round(Number(v.price_delta??0)*100);
   if(!variantName||!Number.isInteger(variantStock)||variantStock<0||variantStock>100000||!Number.isFinite(delta))throw new Error("A product variant has invalid name, price or stock.");
   return {product_id:product.id,name:variantName,sku:typeof v.sku==="string"&&v.sku.trim()?v.sku.trim().slice(0,64):null,size:typeof v.size==="string"?v.size:null,color:typeof v.color==="string"?v.color:null,price_delta_paise:delta,stock_on_hand:variantStock,is_active:true};
  });
  const {error:variantError}=await supabase.from("product_variants").insert(variantRows);
  if(variantError){await supabase.from("products").delete().eq("id",product.id);throw variantError;}
  return NextResponse.json({product},{status:201});
 }catch(error){console.error("admin_create_product_failed",error);return NextResponse.json({error:error instanceof Error?error.message:"Unable to create product."},{status:400})}
}
