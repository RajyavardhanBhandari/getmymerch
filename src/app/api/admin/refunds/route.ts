import {NextResponse} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {createAdminClient} from "@/lib/supabase/admin";
export const dynamic="force-dynamic";
export async function GET(){
 const {authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const db=createAdminClient();const {data,error}=await db.from("order_refunds").select("id,order_id,payment_id,idempotency_key,amount_paise,reason,status,provider_refund_id,last_error,created_at,updated_at,orders(order_number,customer_name,customer_email)").order("created_at",{ascending:false}).limit(500);
 if(error){console.error("admin_refunds_read_failed",error);return NextResponse.json({error:"Unable to load refund ledger."},{status:503})}
 return NextResponse.json({refunds:data||[]});
}
