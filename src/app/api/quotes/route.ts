import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {isRecord} from "@/lib/payments/razorpay";
export async function POST(request:NextRequest){
 try{
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid enquiry."},{status:400});
  const contact=typeof body.contact_name==="string"?body.contact_name.trim():"";const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  if(contact.length<2||email.length>320||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:"Enter a valid contact name and email."},{status:400});
  const qty=body.quantity_estimate===undefined?null:Number(body.quantity_estimate);
  if(qty!==null&&(!Number.isInteger(qty)||qty<1||qty>100000))return NextResponse.json({error:"Enter a valid estimated quantity."},{status:400});
  const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub||null;
  const payload={user_id:userId,company_name:typeof body.company_name==="string"?body.company_name.trim().slice(0,180):null,contact_name:contact,email,phone:typeof body.phone==="string"?body.phone.slice(0,30):null,request_type:["bulk_merchandise","corporate_gifting","sample","event","custom"].includes(String(body.request_type))?body.request_type:"bulk_merchandise",items:Array.isArray(body.items)?body.items.slice(0,30):[],quantity_estimate:qty,target_delivery_date:typeof body.target_delivery_date==="string"?body.target_delivery_date:null,budget_min_paise:body.budget_min===undefined?null:Math.round(Number(body.budget_min)*100),budget_max_paise:body.budget_max===undefined?null:Math.round(Number(body.budget_max)*100),notes:typeof body.notes==="string"?body.notes.slice(0,3000):null,status:"submitted"};
  const {data,error}=await supabase.from("quote_requests").insert(payload).select("id,status,created_at").single();if(error)throw error;
  return NextResponse.json({quote:data},{status:201});
 }catch(error){console.error("quote_request_failed",error);return NextResponse.json({error:"Could not submit your enquiry. Please try again."},{status:400})}
}
