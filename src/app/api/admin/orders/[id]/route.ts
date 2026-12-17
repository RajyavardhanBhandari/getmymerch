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
  if(Object.keys(patch).length===0)return NextResponse.json({error:"No valid order updates provided."},{status:400});
  if(patch.status==="cancelled"&&existing.payment_status!=="paid"&&existing.payment_order_id){const adminDb=createAdminClient();const {error:releaseError}=await adminDb.rpc("release_order_inventory",{p_payment_order_id:existing.payment_order_id,p_new_payment_status:"unpaid"});if(releaseError)throw releaseError;}
  const {data:updated,error}=await supabase.from("orders").update(patch).eq("id",id).select("id,order_number,status,payment_status,internal_note,updated_at").single();
  if(error)throw error;
  const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"order.updated",entity_type:"order",entity_id:id,metadata:patch});
  if(patch.status){const jobStatus=patch.status==="shipped"?"shipped":patch.status==="delivered"?"completed":patch.status==="processing"?"printing":null;if(jobStatus)await admin.from("production_jobs").update({status:jobStatus}).eq("order_id",id);}
  return NextResponse.json({order:updated});
 }catch(error){console.error("admin_order_update_failed",error);return NextResponse.json({error:"Could not update this order."},{status:500})}
}
