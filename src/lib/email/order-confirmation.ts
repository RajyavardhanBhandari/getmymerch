import {createAdminClient} from "@/lib/supabase/admin";
type OrderMail={id:string;order_number:number;customer_name:string;customer_email:string;subtotal_paise:number;shipping_paise:number;tax_paise:number;discount_paise:number;total_paise:number;order_items:{product_name:string;variant_label:string|null;quantity:number;line_total_paise:number}[]};
const escapeHtml=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]||char));
const money=(paise:number)=>"₹"+(Number(paise||0)/100).toLocaleString("en-IN",{maximumFractionDigits:2});
export async function queueOrderConfirmation(orderId:string){
 try{
  const db=createAdminClient();
  const {data:order,error:orderError}=await db.from("orders").select("id,order_number,customer_name,customer_email,subtotal_paise,shipping_paise,tax_paise,discount_paise,total_paise,order_items(product_name,variant_label,quantity,line_total_paise)").eq("id",orderId).maybeSingle();
  if(orderError||!order)return;
  const o=order as OrderMail;const key="order-confirmation:"+o.id;
  const itemRows=(o.order_items||[]).map(item=>"<tr><td style='padding:10px;border-bottom:1px solid #eee'>"+escapeHtml(item.product_name)+(item.variant_label?" · "+escapeHtml(item.variant_label):"")+"</td><td style='padding:10px;border-bottom:1px solid #eee;text-align:center'>"+Number(item.quantity)+"</td><td style='padding:10px;border-bottom:1px solid #eee;text-align:right'>"+money(item.line_total_paise)+"</td></tr>").join("");
  const html="<div style='font-family:Arial,sans-serif;color:#26362a;max-width:640px;margin:auto;padding:24px'><div style='font-size:22px;font-weight:bold'>getmymerch.</div><h1 style='font-size:26px'>Order confirmed!</h1><p>Hi "+escapeHtml(o.customer_name)+", thanks for placing your order. Your payment is confirmed and your merch is moving into production.</p><p style='background:#f3f5ef;padding:14px'><strong>Order #"+escapeHtml(o.order_number)+"</strong></p><table style='width:100%;border-collapse:collapse'><thead><tr><th style='text-align:left;padding:10px'>Item</th><th>Qty</th><th style='text-align:right'>Amount</th></tr></thead><tbody>"+itemRows+"</tbody></table><div style='margin-top:18px;text-align:right'><p>Subtotal: "+money(o.subtotal_paise)+"</p>"+(o.discount_paise?"<p>Discount: −"+money(o.discount_paise)+"</p>":"")+"<p>Shipping: "+money(o.shipping_paise)+"</p><p>Tax: "+money(o.tax_paise)+"</p><h2>Total paid: "+money(o.total_paise)+"</h2></div><p style='margin-top:26px;color:#7d867a'>We will share shipment updates as your order progresses. If you need help, reply to this email.</p></div>";
  const subject="GetMyMerch order confirmed · #"+o.order_number;
  const {error:insertError}=await db.from("email_outbox").upsert({idempotency_key:key,recipient_email:o.customer_email,subject,html_body:html},{onConflict:"idempotency_key",ignoreDuplicates:true});
  if(insertError){console.error("email_outbox_insert_failed",insertError);return}
  const {data:row,error:readError}=await db.from("email_outbox").select("id,status,attempts").eq("idempotency_key",key).maybeSingle();
  if(readError||!row||row.status==="sent"||row.status==="sending")return;
  const apiKey=process.env.RESEND_API_KEY,from=process.env.EMAIL_FROM;
  if(!apiKey||!from)return; // Leave it queued until delivery credentials are configured.
  const {data:claimed,error:claimError}=await db.from("email_outbox").update({status:"sending",attempts:Number(row.attempts||0)+1,last_error:null}).eq("id",row.id).eq("status",row.status).select("id").maybeSingle();
  if(claimError||!claimed)return;
  try{
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify({from,to:[o.customer_email],subject,html}),cache:"no-store"});
   const result=await response.json() as {id?:string;message?:string};
   if(!response.ok||!result.id)throw new Error(result.message||"Email provider rejected the message.");
   await db.from("email_outbox").update({status:"sent",provider_message_id:result.id,sent_at:new Date().toISOString(),last_error:null}).eq("id",row.id).eq("status","sending");
  }catch(error){
   const message=error instanceof Error?error.message:"Email delivery failed.";
   await db.from("email_outbox").update({status:"failed",last_error:message.slice(0,1000)}).eq("id",row.id).eq("status","sending");
   console.error("order_confirmation_email_failed",error);
  }
 }catch(error){console.error("queue_order_confirmation_failed",error)}
}
