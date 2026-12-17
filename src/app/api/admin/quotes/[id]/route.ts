import { NextResponse,type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { isRecord } from "@/lib/payments/razorpay";
const states=["submitted","reviewing","quoted","approved","rejected","converted","closed"];
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{const {id}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid quote update."},{status:400});const patch:Record<string,unknown>={};
  if(typeof body.status==="string"&&states.includes(body.status))patch.status=body.status;
  if(typeof body.internal_note==="string")patch.internal_note=body.internal_note.slice(0,3000);
  if(body.quoted_amount!==undefined){const n=Number(body.quoted_amount);if(!Number.isFinite(n)||n<0||n>100000000)return NextResponse.json({error:"Invalid quote value."},{status:400});patch.quoted_amount_paise=Math.round(n*100)}
  if(typeof body.quote_valid_until==="string")patch.quote_valid_until=new Date(body.quote_valid_until).toISOString();
  if(!Object.keys(patch).length)return NextResponse.json({error:"No supported quote changes provided."},{status:400});
  const {data,error}=await supabase.from("quote_requests").update(patch).eq("id",id).select("*").single();if(error)throw error;const admin=createAdminClient();await admin.from("audit_logs").insert({actor_id:userId,action:"quote.updated",entity_type:"quote_request",entity_id:id,metadata:patch});return NextResponse.json({quote:data});
 }catch(error){console.error("admin_quote_update_failed",error);return NextResponse.json({error:"Could not update this quotation."},{status:400})}
}
