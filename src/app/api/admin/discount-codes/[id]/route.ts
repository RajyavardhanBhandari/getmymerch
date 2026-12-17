import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {createAdminClient} from "@/lib/supabase/admin";
import {isRecord} from "@/lib/payments/razorpay";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const {id}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid discount update."},{status:400});
  const patch:Record<string,unknown>={};
  if(typeof body.is_active==="boolean")patch.is_active=body.is_active;
  if(body.usage_limit!==undefined){const n=body.usage_limit===null||body.usage_limit===""?null:Math.floor(Number(body.usage_limit));if(n!==null&&(!Number.isInteger(n)||n<1||n>10000000))return NextResponse.json({error:"Usage limit must be a positive integer or empty."},{status:400});patch.usage_limit=n;}
  if(body.expires_at!==undefined){if(body.expires_at===null||body.expires_at==="")patch.expires_at=null;else{const d=new Date(String(body.expires_at));if(!Number.isFinite(d.getTime()))return NextResponse.json({error:"Expiry date is invalid."},{status:400});patch.expires_at=d.toISOString();}}
  if(!Object.keys(patch).length)return NextResponse.json({error:"No supported changes provided."},{status:400});
  const {data,error}=await supabase.from("discount_codes").update(patch).eq("id",id).select("id,code,discount_type,discount_value,minimum_order_paise,maximum_discount_paise,usage_limit,usage_count,reserved_count,starts_at,expires_at,is_active").single();if(error)throw error;
  const db=createAdminClient();await db.from("audit_logs").insert({actor_id:userId,action:"discount.updated",entity_type:"discount_code",entity_id:id,metadata:patch});
  return NextResponse.json({discount:data});
 }catch(error){console.error("admin_discount_update_failed",error);return NextResponse.json({error:"Could not update this discount code."},{status:400})}
}
