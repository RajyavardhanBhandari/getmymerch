import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {isRecord} from "@/lib/payments/razorpay";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 try{
  const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
  if(!userId)return NextResponse.json({error:"Sign in required."},{status:401});
  const {id}=await params;const body:unknown=await request.json();if(!isRecord(body)||!["approved","rejected"].includes(String(body.response)))return NextResponse.json({error:"Choose accept or decline."},{status:400});
  const {data,error}=await supabase.from("quote_requests").update({status:body.response}).eq("id",id).eq("user_id",userId).eq("status","quoted").select("id,status,quoted_amount_paise,quote_valid_until").maybeSingle();
  if(error||!data)return NextResponse.json({error:"This quotation is no longer awaiting your response."},{status:409});
  return NextResponse.json({quote:data});
 }catch(error){console.error("quote_response_failed",error);return NextResponse.json({error:"Could not save your quote response."},{status:500})}
}
