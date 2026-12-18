import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
export async function POST(request:NextRequest){
 try{
  const body:unknown=await request.json();
  if(!body||typeof body!=="object"||Array.isArray(body))return NextResponse.json({error:"Enter a valid email address."},{status:400});
  const raw=(body as Record<string,unknown>).email;
  if(typeof raw!=="string")return NextResponse.json({error:"Enter a valid email address."},{status:400});
  const email=raw.trim().toLowerCase();
  if(email.length<6||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:"Enter a valid email address."},{status:400});
  const supabase=await createClient();
  const {error}=await supabase.from("newsletter_subscribers").insert({email,source:"storefront"});
  if(error&&error.code!=="23505"){
   console.error("newsletter_subscription_failed",error);
   return NextResponse.json({error:"Newsletter signup is temporarily unavailable. Please try again."},{status:503});
  }
  return NextResponse.json({message:"You're on the list. Thanks for subscribing!"},{status:200});
 }catch(error){console.error("newsletter_route_failed",error);return NextResponse.json({error:"Newsletter signup is temporarily unavailable."},{status:503})}
}
