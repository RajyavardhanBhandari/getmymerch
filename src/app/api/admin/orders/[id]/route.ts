import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isRecord } from "@/lib/payments/razorpay";
const allowed=["pending","confirmed","processing","shipped","delivered","cancelled"] as const;
type OrderStatus=typeof allowed[number];
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const {id}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid update."},{status:400});
  const {data:existing,error:readError}=await supabase.from("orders").select("id,status,payment_status,payment_order_id").eq("id",id).maybeSingle();
  if(readError||!existing)return NextResponse.json({error:"Order not found."},{status:404});
  const patch:Record<string,unknown>={};
  if(typeof body.status==="string"&&(allowed as readonly string[]).includes(body.status)){
   if(body.status==="cancelled"&&existing.payment_status==="paid")return NextResponse.json({error:"Paid orders must go through the refund workflow before cancellation."},{status:409});
   if(existing.status==="delivered"||existing.status==="refunded"||existing.status==="cancelled")return NextResponse.json({error:"This order is in a terminal state."},{status:409});
   patch.status=body.status as OrderStatus;
  }
  if(typeof body.internal_note==="string")patch.internal_note=body.internal_note.slice(0,2000);
  if(body.carrier_name!==undefined){if(typeof body.carrier_name!=="string"||body.carrier_name.length>100)return NextResponse.json({error:"Carrier name must be 100 characters or fewer."},{status:400});patch.carrier_name=body.carrier_name.trim()||null;}
  if(body.tracking_number!==undefined){if(typeof body.tracking_number!=="string"||body.tracking_number.length>120)return NextResponse.json({error:"Tracking number must be 120 characters or fewer."},{status:400});patch.tracking_number=body.tracking_number.trim()||null;}
  if(body.tracking_url!==undefined){if(typeof body.tracking_url!=="string"||body.tracking_url.length>1000)return NextResponse.json({error:"Tracking URL must be 1,000 characters or fewer."},{status:400});const value=body.tracking_url.trim();if(value){try{const url=new URL(value);if(url.protocol!=="https:")throw new Error("https required");patch.tracking_url=url.toString()}catch{return NextResponse.json({error:"Tracking link must be a valid HTTPS URL."},{status:400})}}else patch.tracking_url=null;}
  if(body.status==="shipped"&&!existing.status?.includes("shipped"))patch.shipped_at=new Date().toISOString();
  if(body.status==="delivered")patch.delivered_at=new Date().toISOString();
  if(Object.keys(patch).length===0)return NextResponse.json({error:"No valid order updates provided."},{status:400});
  if(patch.status==="cancelled"&&existing.payment_status!=="paid"&&existing.payment_order_id){const adminDb=createAdminClient();const {error:releaseError}=await adminDb.rpc("release_order_inventory",{p_payment_order_id:existing.payment_order_id,p_new_payment_status:"unpaid"});if(releaseError)throw releaseError;}
  const {data:updated,error}=await supabase.from("orders").update(patch).eq("id",id).select("id,order_number,status,payment_status,internal_note,carrier_name,tracking_number,tracking_url,shipped_at,delivered_at,updated_at").single();
  if(error)throw error;
  const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"order.updated",entity_type:"order",entity_id:id,metadata:patch});
  if(patch.status){const jobStatus=patch.status==="shipped"?"shipped":patch.status==="delivered"?"completed":patch.status==="processing"?"printing":null;if(jobStatus)await admin.from("production_jobs").update({status:jobStatus}).eq("order_id",id);}
  return NextResponse.json({order:updated});
 }catch(error){console.error("admin_order_update_failed",error);return NextResponse.json({error:"Could not update this order."},{status:500})}
}
