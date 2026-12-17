import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(){
 const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
 if(!userId)return NextResponse.json({error:"Sign in to view your quotations."},{status:401});
 const {data,error}=await supabase.from("quote_requests").select("id,company_name,contact_name,request_type,items,quantity_estimate,target_delivery_date,budget_min_paise,budget_max_paise,notes,status,quoted_amount_paise,quote_valid_until,created_at,updated_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(100);
 if(error){console.error("customer_quotes_list_failed",error);return NextResponse.json({error:"Could not load your quotations."},{status:503})}
 return NextResponse.json({quotes:data||[]});
}
