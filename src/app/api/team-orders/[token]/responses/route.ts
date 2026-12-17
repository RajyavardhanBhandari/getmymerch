import {NextResponse,type NextRequest} from "next/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {isRecord} from "@/lib/payments/razorpay";
export async function POST(request:NextRequest,{params}:{params:Promise<{token:string}>}){
 try{const {token}=await params;if(!/^[a-f0-9]{32,80}$/i.test(token))return NextResponse.json({error:"Collection not found."},{status:404});
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid response."},{status:400});
  const name=typeof body.full_name==="string"?body.full_name.trim():"",email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:"Enter your name and valid email."},{status:400});
  const qty=Math.floor(Number(body.quantity??1));if(!Number.isInteger(qty)||qty<1||qty>20)return NextResponse.json({error:"Quantity must be between 1 and 20."},{status:400});
  const db=createAdminClient();const {data,error}=await db.rpc("submit_team_size_response",{p_share_token:token,p_full_name:name,p_email:email,p_size:typeof body.size==="string"?body.size:"",p_color:typeof body.color==="string"?body.color:"",p_quantity:qty,p_note:typeof body.note==="string"?body.note.slice(0,500):null});
  if(error){const msg=error.message.toLowerCase().includes("deadline")||error.message.toLowerCase().includes("limit")||error.message.toLowerCase().includes("accepting")?error.message:"Could not accept the response. Please check the collection and try again.";return NextResponse.json({error:msg},{status:409})}
  return NextResponse.json({submitted:true,response_id:data},{status:201});
 }catch(error){console.error("team_size_submit_failed",error);return NextResponse.json({error:"Could not submit your size. Please try again."},{status:400})}
}
