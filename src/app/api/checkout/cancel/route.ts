import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {isRecord} from "@/lib/payments/razorpay";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const auth=await createClient();const {data:claimsData}=await auth.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
  if(!userId)return NextResponse.json({error:"Sign in required."},{status:401});
  const body:unknown=await request.json();if(!isRecord(body)||typeof body.order_id!=="string")return NextResponse.json({error:"Order reference is required."},{status:400});
  const db=createAdminClient();const {data:order,error}=await db.from("orders").select("id,user_id,payment_order_id,payment_status").eq("id",body.order_id).eq("user_id",userId).maybeSingle();
  if(error||!order)return NextResponse.json({error:"Order not found for this account."},{status:404});
  if(order.payment_status==="paid")return NextResponse.json({error:"A paid order cannot be cancelled as an unpaid checkout."},{status:409});
  if(order.payment_status!=="pending")return NextResponse.json({cancelled:true});
  const {data,error:releaseError}=await db.rpc("release_order_inventory",{p_payment_order_id:order.payment_order_id,p_new_payment_status:"unpaid"});
  if(releaseError||!data)throw releaseError||new Error("Inventory reservation was not released.");
  return NextResponse.json({cancelled:true,order_id:order.id});
 }catch(error){console.error("checkout_cancel_failed",error);return NextResponse.json({error:"Could not cancel this checkout. The unpaid reservation will expire automatically."},{status:500})}
}
