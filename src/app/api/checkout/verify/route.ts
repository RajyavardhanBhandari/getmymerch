import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { razorpayAuthHeader, verifyHmac } from "@/lib/payments/razorpay";
import {queueOrderConfirmation} from "@/lib/email/order-confirmation";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 try{
  const auth=await createClient();const {data:claimsData}=await auth.auth.getClaims();const claims=claimsData?.claims as {sub?:string}|undefined;
  if(!claims?.sub)return NextResponse.json({error:"Sign in required."},{status:401});
  const body=await request.json() as Record<string,unknown>;
  const orderId=typeof body.razorpay_order_id==="string"?body.razorpay_order_id:"";
  const paymentId=typeof body.razorpay_payment_id==="string"?body.razorpay_payment_id:"";
  const signature=typeof body.razorpay_signature==="string"?body.razorpay_signature:"";
  const keyId=process.env.RAZORPAY_KEY_ID,keySecret=process.env.RAZORPAY_KEY_SECRET;
  if(!orderId||!paymentId||!signature||!keyId||!keySecret)return NextResponse.json({error:"Payment verification details are incomplete."},{status:400});
  if(!verifyHmac(orderId+"|"+paymentId,signature,keySecret))return NextResponse.json({error:"Payment signature is invalid."},{status:400});
  const db=createAdminClient();const {data:order,error}=await db.from("orders").select("id,user_id,payment_order_id,payment_status,total_paise").eq("payment_order_id",orderId).eq("user_id",claims.sub).maybeSingle();
  if(error||!order)return NextResponse.json({error:"Order was not found for this account."},{status:404});
  if(order.payment_status==="paid")return NextResponse.json({verified:true,order_id:order.id});
  const paymentResponse=await fetch("https://api.razorpay.com/v1/payments/"+encodeURIComponent(paymentId),{headers:{Authorization:razorpayAuthHeader(keyId,keySecret)},cache:"no-store"});
  const payment=await paymentResponse.json() as {id?:string;order_id?:string;status?:string;amount?:number;error?:{description?:string}};
  if(!paymentResponse.ok||payment.order_id!==orderId||payment.status!=="captured"||payment.amount!==order.total_paise)return NextResponse.json({error:"Payment is not captured or the paid amount does not match the order. Please contact support."},{status:409});
  const {data:confirmedId,error:updateError}=await db.rpc("confirm_order_payment",{p_payment_order_id:orderId,p_payment_id:paymentId,p_amount_paise:payment.amount});
  if(updateError||!confirmedId)return NextResponse.json({error:"Payment was verified but inventory confirmation needs support review. Do not pay again."},{status:500});
  await queueOrderConfirmation(String(confirmedId));
  return NextResponse.json({verified:true,order_id:confirmedId});
 }catch(error){console.error("checkout_verify_failed",error);return NextResponse.json({error:"Unable to verify payment."},{status:500})}
}
