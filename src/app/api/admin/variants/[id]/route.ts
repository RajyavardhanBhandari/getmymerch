import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {createAdminClient} from "@/lib/supabase/admin";
import {isRecord} from "@/lib/payments/razorpay";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const {id}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid variant update."},{status:400});
  const patch:Record<string,unknown>={};
  if(typeof body.name==="string"){const name=body.name.trim();if(name.length<1||name.length>100)return NextResponse.json({error:"Variant name must be 1–100 characters."},{status:400});patch.name=name}
  if(typeof body.sku==="string")patch.sku=body.sku.trim().slice(0,64)||null;
  if(body.stock!==undefined){const stock=Math.floor(Number(body.stock));if(!Number.isInteger(stock)||stock<0||stock>100000)return NextResponse.json({error:"Stock must be between 0 and 100,000."},{status:400});patch.stock_on_hand=stock}
  if(body.price_delta!==undefined){const delta=Number(body.price_delta);if(!Number.isFinite(delta)||Math.abs(delta)>1000000)return NextResponse.json({error:"Invalid variant price adjustment."},{status:400});patch.price_delta_paise=Math.round(delta*100)}
  if(typeof body.is_active==="boolean")patch.is_active=body.is_active;
  if(!Object.keys(patch).length)return NextResponse.json({error:"No changes supplied."},{status:400});
  const {data:existing,error:readError}=await supabase.from("product_variants").select("id,product_id,stock_reserved").eq("id",id).maybeSingle();if(readError||!existing)return NextResponse.json({error:"Variant not found."},{status:404});
  if(patch.stock_on_hand!==undefined&&Number(patch.stock_on_hand)<Number(existing.stock_reserved))return NextResponse.json({error:"On-hand stock cannot be lower than units currently reserved for pending payments."},{status:409});
  const {data,error}=await supabase.from("product_variants").update(patch).eq("id",id).select("id,product_id,name,sku,size,color,price_delta_paise,stock_on_hand,stock_reserved,is_active").single();if(error)throw error;
  const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"variant.updated",entity_type:"product_variant",entity_id:id,metadata:patch});
  return NextResponse.json({variant:data});
 }catch(error){console.error("admin_variant_update_failed",error);return NextResponse.json({error:"Could not update this variant. SKU and product variant names must be unique."},{status:400})}
}
