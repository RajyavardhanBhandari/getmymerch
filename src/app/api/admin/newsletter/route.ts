import {NextResponse} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
export const dynamic="force-dynamic";
export async function GET(){
 const {supabase,authorized}=await requireAdmin();
 if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const {data,error}=await supabase.from("newsletter_subscribers").select("id,email,subscribed_at,source").order("subscribed_at",{ascending:false}).limit(1000);
 if(error){console.error("admin_newsletter_read_failed",error);return NextResponse.json({error:"Unable to load newsletter subscribers."},{status:503})}
 return NextResponse.json({subscribers:data||[]});
}
