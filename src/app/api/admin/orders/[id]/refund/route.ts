import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {createAdminClient} from "@/lib/supabase/admin";
import {razorpayAuthHeader,isRecord} from "@/lib/payments/razorpay";
export const runtime="nodejs";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const {id:orderId}=await params;const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid refund request."},{status:400});
  const amountRupees=Number(body.amount_rupees);const amountPaise=Math.round(amountRupees*100);const reason=typeof body.reason==="string"?body.reason.trim():"";const idempotencyKey=typeof body.idempotency_key==="string"?body.idempotency_key:"";
  if(!Number.isFinite(amountRupees)||amountPaise<100||amountPaise>2000000000||reason.length<2||reason.length>500||!/^[A-Za-z0-9_-]{10,64}$/.test(idempotencyKey))return NextResponse.json({error:"Enter a valid refund amount, reason and request key."},{status:400});
  const keyId=process.env.RAZORPAY_KEY_ID,keySecret=process.env.RAZORPAY_KEY_SECRET;if(!keyId||!keySecret)return NextResponse.json({error:"Razorpay refund credentials are not configured."},{status:503});
  const db=createAdminClient();const {data:order,error:orderError}=await db.from("orders").select("id,order_number,payment_reference,payment_status,total_paise,customer_email").eq("id",orderId).maybeSingle();
  if(orderError||!order)return NextResponse.json({error:"Order not found."},{status:404});
  const {data:refundId,error:reserveError}=await db.rpc("reserve_order_refund",{p_order_id:orderId,p_amount_paise:amountPaise,p_reason:reason,p_actor_id:userId,p_idempotency_key:idempotencyKey});
  if(reserveError||!refundId)return NextResponse.json({error:reserveError?.message||"Could not reserve refund."},{status:409});
  const {data:refund,error:refundReadError}=await db.from("order_refunds").select("id,idempotency_key,amount_paise,status,provider_refund_id,provider_payload").eq("id",refundId).maybeSingle();
  if(refundReadError||!refund)return NextResponse.json({error:"Refund record could not be loaded."},{status:500});
  if(refund.status==="processed")return NextResponse.json({refund,alreadyProcessed:true});
  const providerResponse=await fetch("https://api.razorpay.com/v1/payments/"+encodeURIComponent(String(order.payment_reference))+"/refund",{method:"POST",headers:{"Authorization":razorpayAuthHeader(keyId,keySecret),"Content-Type":"application/json","X-Refund-Idempotency":idempotencyKey},body:JSON.stringify({amount:amountPaise,notes:{order_id:order.order_number,refund_record_id:refund.id,reason}}),cache:"no-store"});
  const providerData=await providerResponse.json() as {id?:string;status?:string;amount?:number;payment_id?:string;error?:{description?:string;code?:string}};
  if(!providerResponse.ok||!providerData.id){
   const definitive=providerResponse.status>=400&&providerResponse.status<500&&providerResponse.status!==409;
   if(definitive)await db.from("order_refunds").update({status:"failed",provider_payload:providerData,last_error:providerData.error?.description||"Provider rejected refund."}).eq("id",refund.id);
   return NextResponse.json({error:providerData.error?.description||"Refund request is not confirmed yet. Retry with the same request key."},{status:providerResponse.status===409?409:502});
  }
  const status=providerData.status==="processed"?"processed":providerData.status==="failed"?"failed":"requested";
  const {data:updatedRefund,error:updateError}=await db.from("order_refunds").update({status,provider_refund_id:providerData.id,provider_payload:providerData,last_error:status==="failed"?"Provider reported a failed refund.":null}).eq("id",refund.id).select("id,idempotency_key,amount_paise,status,provider_refund_id,provider_payload").single();
  if(updateError)throw updateError;
  if(status==="processed"){
   const {data:sumRows,error:sumError}=await db.from("order_refunds").select("amount_paise").eq("order_id",orderId).eq("status","processed");
   if(sumError)throw sumError;const processedTotal=(sumRows||[]).reduce((sum,row)=>sum+Number(row.amount_paise||0),0);
   if(processedTotal>=Number(order.total_paise))await db.from("orders").update({payment_status:"refunded",status:"refunded"}).eq("id",orderId).eq("payment_status","paid");
  }
  await db.from("audit_logs").insert({actor_id:userId,action:"order.refund_requested",entity_type:"order_refund",entity_id:refund.id,metadata:{order_id:orderId,amount_paise:amountPaise,reason,status,provider_refund_id:providerData.id}});
  return NextResponse.json({refund:updatedRefund});
 }catch(error){console.error("admin_refund_failed",error);return NextResponse.json({error:"Unable to issue refund. Retry using the same request key if the provider request may have been accepted."},{status:500})}
}
