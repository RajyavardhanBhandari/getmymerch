import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(){
 const auth=await createClient();const {data:claimsData}=await auth.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
 if(!userId)return NextResponse.json({error:"Sign in to view saved designs."},{status:401});
 const {data,error}=await auth.from("designs").select("id,title,product_id,print_ready,created_at,updated_at,products(name,category,images)").eq("user_id",userId).order("updated_at",{ascending:false}).limit(100);
 if(error){console.error("design_list_failed",error);return NextResponse.json({error:"Could not load saved designs."},{status:500})}
 return NextResponse.json({designs:data||[]});
}
