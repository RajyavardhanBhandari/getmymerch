import { NextResponse,type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isRecord } from "@/lib/payments/razorpay";
const slugify=(s:string)=>s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70);
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const {id}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid product update."},{status:400});
  const patch:Record<string,unknown>={};if(typeof body.name==="string"){const v=body.name.trim();if(v.length<3||v.length>120)return NextResponse.json({error:"Product name must contain 3–120 characters."},{status:400});patch.name=v;patch.slug=slugify(typeof body.slug==="string"?body.slug:v)}
  if(typeof body.description==="string")patch.description=body.description.slice(0,4000);if(typeof body.category==="string")patch.category=body.category.slice(0,80);
  if(body.price!==undefined){const n=Number(body.price);if(!Number.isFinite(n)||n<=0||n>1000000)return NextResponse.json({error:"Invalid product price."},{status:400});patch.base_price_paise=Math.round(n*100)}
  if(["draft","active","archived"].includes(String(body.status)))patch.status=body.status;
  if(typeof body.featured==="boolean")patch.featured=body.featured;if(Array.isArray(body.images))patch.images=body.images.slice(0,12);
  if(Object.keys(patch).length===0)return NextResponse.json({error:"No supported fields to update."},{status:400});
  const {data,error}=await supabase.from("products").update(patch).eq("id",id).select("id,name,slug,status,category,base_price_paise,sku,featured,images").single();if(error)throw error;
  const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"product.updated",entity_type:"product",entity_id:id,metadata:patch});return NextResponse.json({product:data});
 }catch(error){console.error("admin_product_update_failed",error);return NextResponse.json({error:"Could not update this product. Check its SKU and slug are unique."},{status:400})}
}
export async function DELETE(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const {id}=await params;const {data,error}=await supabase.from("products").update({status:"archived"}).eq("id",id).select("id,name,status").single();if(error)throw error;const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"product.archived",entity_type:"product",entity_id:id,metadata:{name:data.name}});return NextResponse.json({product:data})}catch(error){console.error("admin_product_archive_failed",error);return NextResponse.json({error:"Could not archive this product."},{status:400})}
}
