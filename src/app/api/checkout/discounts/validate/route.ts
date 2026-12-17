import {NextResponse,type NextRequest} from "next/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {isRecord} from "@/lib/payments/razorpay";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const body:unknown=await request.json();if(!isRecord(body)||typeof body.code!=="string"||!body.code.trim())return NextResponse.json({error:"Enter a discount code."},{status:400});
  const subtotal=Math.round(Number(body.subtotal_paise));if(!Number.isSafeInteger(subtotal)||subtotal<0||subtotal>2000000000)return NextResponse.json({error:"Invalid cart subtotal."},{status:400});
  const db=createAdminClient();const {data,error}=await db.rpc("preview_discount_code",{p_code:body.code.trim().toUpperCase(),p_subtotal_paise:subtotal});
  if(error||!data)return NextResponse.json({error:error?.message||"Discount code could not be applied."},{status:400});
  return NextResponse.json({discount:data});
 }catch(error){console.error("discount_preview_failed",error);return NextResponse.json({error:"Could not validate that discount code."},{status:400})}
}
