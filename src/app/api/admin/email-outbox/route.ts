import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {createAdminClient} from "@/lib/supabase/admin";
import {queueOrderConfirmation} from "@/lib/email/order-confirmation";
export const dynamic="force-dynamic";
export async function GET(){
 const {authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const db=createAdminClient();const {data,error}=await db.from("email_outbox").select("id,idempotency_key,recipient_email,subject,status,attempts,provider_message_id,last_error,created_at,sent_at").order("created_at",{ascending:false}).limit(500);
 if(error){console.error("admin_email_outbox_read_failed",error);return NextResponse.json({error:"Unable to load email delivery log."},{status:503})}
 return NextResponse.json({emails:data||[]});
}
export async function POST(request:NextRequest){
 const {authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const body:unknown=await request.json();if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Invalid retry request."},{status:400});
  const orderId=(body as Record<string,unknown>).order_id;if(typeof orderId!=="string"||orderId.length>80)return NextResponse.json({error:"A valid order id is required."},{status:400});
  await queueOrderConfirmation(orderId);
  const db=createAdminClient();const {data,error}=await db.from("email_outbox").select("id,status,attempts,last_error").eq("idempotency_key","order-confirmation:"+orderId).maybeSingle();
  if(error||!data)return NextResponse.json({error:"Email outbox record was not found."},{status:404});
  return NextResponse.json({email:data});
 }catch(error){console.error("admin_email_retry_failed",error);return NextResponse.json({error:"Could not retry email delivery."},{status:503})}
}
