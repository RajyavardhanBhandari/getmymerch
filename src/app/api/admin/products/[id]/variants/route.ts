import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {createAdminClient} from "@/lib/supabase/admin";
import {isRecord} from "@/lib/payments/razorpay";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const {id:productId}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid variant payload."},{status:400});
  const name=typeof body.name==="string"?body.name.trim():"";const stock=Math.floor(Number(body.stock));const priceDelta=Number(body.price_delta);
  const size=typeof body.size==="string"?body.size.trim().slice(0,60):null;const color=typeof body.color==="string"?body.color.trim().slice(0,60):null;const sku=typeof body.sku==="string"&&body.sku.trim()?body.sku.trim().slice(0,64):null;
  if(name.length<1||name.length>80||!Number.isInteger(stock)||stock<0||stock>100000||!Number.isFinite(priceDelta)||priceDelta< -100000||priceDelta>100000)return NextResponse.json({error:"Enter a variant name, stock quantity and valid price adjustment."},{status:400});
  const {data:product,error:productError}=await supabase.from("products").select("id").eq("id",productId).maybeSingle();if(productError||!product)return NextResponse.json({error:"Product not found."},{status:404});
  const {data:variant,error}=await supabase.from("product_variants").insert({product_id:productId,name,sku,size,color,price_delta_paise:Math.round(priceDelta*100),stock_on_hand:stock,is_active:body.is_active!==false}).select("id,name,sku,size,color,price_delta_paise,stock_on_hand,stock_reserved,is_active").single();
  if(error)throw error;
  const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"product.variant_created",entity_type:"product_variant",entity_id:variant.id,metadata:{product_id:productId,name,sku}});
  return NextResponse.json({variant},{status:201});
 }catch(error){console.error("admin_create_variant_failed",error);return NextResponse.json({error:"Could not create this variant. Check its name and SKU uniqueness."},{status:400})}
}
