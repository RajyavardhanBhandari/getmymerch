import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {isRecord} from "@/lib/payments/razorpay";

const requestTypes=["bulk_merchandise","corporate_gifting","sample","event","custom"];
function parseBudget(value:unknown,label:string){
 if(value===undefined||value===null||value==="")return null;
 const amount=Number(value);
 if(!Number.isFinite(amount)||amount<0||amount>100000000)return {error:label+" must be a valid amount."};
 return Math.round(amount*100);
}
function sanitizeItems(raw:unknown){
 if(raw===undefined)return [];
 if(!Array.isArray(raw)||raw.length>30)throw new Error("Include no more than 30 requested items.");
 return raw.map((item)=>{
  if(!isRecord(item))throw new Error("Each requested item must be an object.");
  const clean:Record<string,string|number|boolean|null>={};
  for(const [key,value] of Object.entries(item).slice(0,20)){
   const safeKey=key.replace(/[^a-zA-Z0-9_]/g,"").slice(0,40);if(!safeKey)continue;
   if(typeof value==="string")clean[safeKey]=value.trim().slice(0,240);
   else if(typeof value==="number"&&Number.isFinite(value))clean[safeKey]=value;
   else if(typeof value==="boolean"||value===null)clean[safeKey]=value;
  }
  return clean;
 });
}
export async function POST(request:NextRequest){
 try{
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid enquiry."},{status:400});
  const contact=typeof body.contact_name==="string"?body.contact_name.trim():"";
  const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  if(contact.length<2||contact.length>180||email.length>320||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))return NextResponse.json({error:"Enter a valid contact name and email."},{status:400});
  const qty=body.quantity_estimate===undefined||body.quantity_estimate===null||body.quantity_estimate===""?null:Number(body.quantity_estimate);
  if(qty!==null&&(!Number.isInteger(qty)||qty<1||qty>100000))return NextResponse.json({error:"Enter a valid estimated quantity."},{status:400});
  const budgetMin=parseBudget(body.budget_min,"Minimum budget"),budgetMax=parseBudget(body.budget_max,"Maximum budget");
  if(typeof budgetMin==="object"&&budgetMin!==null)return NextResponse.json({error:budgetMin.error},{status:400});
  if(typeof budgetMax==="object"&&budgetMax!==null)return NextResponse.json({error:budgetMax.error},{status:400});
  const minPaise=budgetMin as number|null,maxPaise=budgetMax as number|null;
  if(minPaise!==null&&maxPaise!==null&&minPaise>maxPaise)return NextResponse.json({error:"Minimum budget cannot exceed maximum budget."},{status:400});
  const delivery=typeof body.target_delivery_date==="string"&&body.target_delivery_date?body.target_delivery_date:null;
  if(delivery&&(!/^\\d{4}-\\d{2}-\\d{2}$/.test(delivery)||!Number.isFinite(new Date(delivery+"T00:00:00Z").getTime())))return NextResponse.json({error:"Enter a valid required-by date."},{status:400});
  const items=sanitizeItems(body.items);
  const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub||null;
  const payload={user_id:userId,company_name:typeof body.company_name==="string"?body.company_name.trim().slice(0,180)||null:null,contact_name:contact,email,phone:typeof body.phone==="string"?body.phone.trim().slice(0,30)||null:null,request_type:requestTypes.includes(String(body.request_type))?body.request_type:"bulk_merchandise",items,quantity_estimate:qty,target_delivery_date:delivery,budget_min_paise:minPaise,budget_max_paise:maxPaise,notes:typeof body.notes==="string"?body.notes.slice(0,3000):null,status:"submitted"};
  const {data,error}=await supabase.from("quote_requests").insert(payload).select("id,status,created_at").single();if(error)throw error;
  return NextResponse.json({quote:data},{status:201});
 }catch(error){console.error("quote_request_failed",error);return NextResponse.json({error:error instanceof Error?error.message:"Could not submit your enquiry. Please try again."},{status:400})}
}
