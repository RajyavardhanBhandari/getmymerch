import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyHmac } from "@/lib/payments/razorpay";
export const runtime="nodejs";
export async function POST(request:NextRequest){
 const secret=process.env.RAZORPAY_WEBHOOK_SECRET;
 if(!secret)return NextResponse.json({error:"Webhook is not configured."},{status:503});
 const raw=await request.text();const signature=request.headers.get("x-razorpay-signature")||"";const eventId=request.headers.get("x-razorpay-event-id")||"";
 if(!signature||!eventId||!verifyHmac(raw,signature,secret))return NextResponse.json({error:"Invalid webhook signature or event id."},{status:400});
 try{
  const payload=JSON.parse(raw) as {event?:string;payload?:{payment?:{entity?:{id?:string;order_id?:string;status?:string}};order?:{entity?:{id?:string}}}};
  const eventType=payload.event||"unknown";
  const db=createAdminClient();
  const {error:eventError}=await db.from("payment_events").upsert({provider:"razorpay",provider_event_id:eventId,event_type:eventType,payload,processing_status:"received"},{onConflict:"provider,provider_event_id",ignoreDuplicates:true});
  if(eventError)throw eventError;
  const payment=payload.payload?.payment?.entity;
  const paymentOrderId=payment?.order_id||payload.payload?.order?.entity?.id;
  const paymentId=payment?.id;
  if(paymentOrderId&&(eventType==="payment.captured"||eventType==="order.paid")){
   const {error:updateError}=await db.from("orders").update({payment_status:"paid",status:"confirmed",payment_reference:paymentId||null}).eq("payment_order_id",paymentOrderId);
   if(updateError)throw updateError;
  }else if(paymentOrderId&&eventType==="payment.failed"){
   const {error:updateError}=await db.from("orders").update({payment_status:"failed"}).eq("payment_order_id",paymentOrderId).eq("payment_status","pending");
   if(updateError)throw updateError;
  }
  await db.from("payment_events").update({processing_status:"processed",processed_at:new Date().toISOString()}).eq("provider","razorpay").eq("provider_event_id",eventId);
  return NextResponse.json({received:true});
 }catch(error){console.error("razorpay_webhook_failed",error);return NextResponse.json({error:"Webhook processing failed. Provider may retry."},{status:500})}
}
