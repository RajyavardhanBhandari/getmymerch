import { NextResponse,type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isRecord } from "@/lib/payments/razorpay";
const states=["artwork_review","awaiting_approval","queued","printing","quality_check","packing","shipped","completed","on_hold","failed"];
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const {id}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid production update."},{status:400});const patch:Record<string,unknown>={};
  if(typeof body.status==="string"&&states.includes(body.status))patch.status=body.status;
  if(typeof body.production_notes==="string")patch.production_notes=body.production_notes.slice(0,3000);
  if(isRecord(body.quality_check))patch.quality_check=body.quality_check;
  if(body.target_dispatch_at!==undefined){if(body.target_dispatch_at===null||body.target_dispatch_at==="")patch.target_dispatch_at=null;else if(typeof body.target_dispatch_at==="string"){const dispatchDate=new Date(body.target_dispatch_at);if(!Number.isFinite(dispatchDate.getTime()))return NextResponse.json({error:"Enter a valid target dispatch date."},{status:400});patch.target_dispatch_at=dispatchDate.toISOString()}else return NextResponse.json({error:"Target dispatch date must be a valid date."},{status:400});}
  if(!Object.keys(patch).length)return NextResponse.json({error:"No supported production changes provided."},{status:400});
  const {data,error}=await supabase.from("production_jobs").update(patch).eq("id",id).select("*").single();if(error)throw error;const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"production.updated",entity_type:"production_job",entity_id:id,metadata:patch});return NextResponse.json({job:data});
 }catch(error){console.error("production_update_failed",error);return NextResponse.json({error:"Could not update the production job."},{status:400})}
}
