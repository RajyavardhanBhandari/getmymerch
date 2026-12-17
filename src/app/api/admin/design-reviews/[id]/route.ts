import { NextResponse,type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isRecord } from "@/lib/payments/razorpay";
const states=["pending","approved","revision_requested","rejected"];
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const {id}=await params;const body:unknown=await request.json();if(!isRecord(body)||typeof body.status!=="string"||!states.includes(body.status))return NextResponse.json({error:"Choose a valid review decision."},{status:400});
  const patch={status:body.status,reviewer_id:userId,reviewer_comment:typeof body.reviewer_comment==="string"?body.reviewer_comment.slice(0,3000):null,reviewed_at:new Date().toISOString()};
  const {data,error}=await supabase.from("design_reviews").update(patch).eq("id",id).select("*").single();if(error)throw error;
  if(body.status==="approved")await supabase.from("designs").update({print_ready:true}).eq("id",data.design_id);
  const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"design_review."+body.status,entity_type:"design_review",entity_id:id,metadata:{reviewer_comment:patch.reviewer_comment}});return NextResponse.json({review:data});
 }catch(error){console.error("design_review_update_failed",error);return NextResponse.json({error:"Could not update the design review."},{status:400})}
}
