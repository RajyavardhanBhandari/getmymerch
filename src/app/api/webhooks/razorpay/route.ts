import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyHmac } from "@/lib/payments/razorpay";
import {queueOrderConfirmation} from "@/lib/email/order-confirmation";
export const runtime="nodejs";
type RazorpayWebhook={event?:string;payload?:{payment?:{entity?:{id?:string;order_id?:string;status?:string;amount?:number}};order?:{entity?:{id?:string}};refund?:{entity?:{id?:string;payment_id?:string;amount?:number;status?:string;notes?:{refund_record_id?:string};error_reason?:string;error_description?:string}}}};
export async function POST(request:NextRequest){
 const secret=process.env.RAZORPAY_WEBHOOK_SECRET;
 if(!secret)return NextResponse.json({error:"Webhook is not configured."},{status:503});
 const raw=await request.text();const signature=request.headers.get("x-razorpay-signature")||"";const eventId=request.headers.get("x-razorpay-event-id")||"";
 if(!signature||!eventId||!verifyHmac(raw,signature,secret))return NextResponse.json({error:"Invalid webhook signature or event id."},{status:400});
 try{
  const payload=JSON.parse(raw) as RazorpayWebhook;
  const eventType=payload.event||"unknown";const payment=payload.payload?.payment?.entity;
  const paymentOrderId=payment?.order_id||payload.payload?.order?.entity?.id;const paymentId=payment?.id;
  const db=createAdminClient();
  const {error:eventError}=await db.from("payment_events").upsert({provider:"razorpay",provider_event_id:eventId,event_type:eventType,payload,processing_status:"received"},{onConflict:"provider,provider_event_id",ignoreDuplicates:true});
  if(eventError)throw eventError;
  if(paymentOrderId&&(eventType==="payment.captured"||eventType==="order.paid")){
   if(!paymentId||!Number.isInteger(payment?.amount))throw new Error("Captured event is missing payment id or amount.");
   const {data:confirmedId,error}=await db.rpc("confirm_order_payment",{p_payment_order_id:paymentOrderId,p_payment_id:paymentId,p_amount_paise:payment?.amount});
   if(error)throw error;
   if(confirmedId)await queueOrderConfirmation(String(confirmedId));
  }else if(paymentOrderId&&eventType==="payment.failed"){
   const {error}=await db.rpc("release_order_inventory",{p_payment_order_id:paymentOrderId,p_new_payment_status:"failed"});
   if(error)throw error;
  }
  const refundEntity=payload.payload?.refund?.entity;
  if((eventType==="refund.processed"||eventType==="refund.failed")&&refundEntity?.id){
   const refundQuery=refundEntity.notes?.refund_record_id
    ?db.from("order_refunds").select("id,order_id,amount_paise,status").eq("id",refundEntity.notes.refund_record_id).maybeSingle()
    :db.from("order_refunds").select("id,order_id,amount_paise,status").eq("provider_refund_id",refundEntity.id).maybeSingle();
   const {data:refundRecord,error:refundReadError}=await refundQuery;
   if(refundReadError)throw refundReadError;
   if(refundRecord){
    const nextStatus=eventType==="refund.processed"?"processed":"failed";
    const {error:refundUpdateError}=await db.from("order_refunds").update({status:nextStatus,provider_refund_id:refundEntity.id,provider_payload:payload,last_error:nextStatus==="failed"?(refundEntity.error_description||refundEntity.error_reason||"Provider reported refund failure."):null}).eq("id",refundRecord.id);
    if(refundUpdateError)throw refundUpdateError;
    if(nextStatus==="processed"){
     const {data:order,error:orderReadError}=await db.from("orders").select("total_paise").eq("id",refundRecord.order_id).maybeSingle();if(orderReadError)throw orderReadError;
     const {data:processedRows,error:sumError}=await db.from("order_refunds").select("amount_paise").eq("order_id",refundRecord.order_id).eq("status","processed");if(sumError)throw sumError;
     const refundedTotal=(processedRows||[]).reduce((sum,row)=>sum+Number(row.amount_paise||0),0);
     if(order&&refundedTotal>=Number(order.total_paise))await db.from("orders").update({payment_status:"refunded",status:"refunded"}).eq("id",refundRecord.order_id).eq("payment_status","paid");
    }
   }
  }
  const {error:processedError}=await db.from("payment_events").update({processing_status:"processed",processed_at:new Date().toISOString()}).eq("provider","razorpay").eq("provider_event_id",eventId);
  if(processedError)throw processedError;
  return NextResponse.json({received:true});
 }catch(error){
  console.error("razorpay_webhook_failed",error);
  return NextResponse.json({error:"Webhook processing failed. Provider may retry."},{status:500});
 }
}
