import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const {supabase,authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const params=request.nextUrl.searchParams;const page=Math.max(1,Math.min(100000,Math.floor(Number(params.get("page")||1))||1));const pageSize=Math.max(1,Math.min(1000,Math.floor(Number(params.get("pageSize")||50))||50));const query=(params.get("q")||"").trim().slice(0,80).replace(/[^a-zA-Z0-9\s@._+-]/g,"");
 let builder=supabase.from("newsletter_subscribers").select("id,email,subscribed_at,source",{count:"exact"}).order("subscribed_at",{ascending:false});
 if(query)builder=builder.ilike("email","%"+query+"%");
 const start=(page-1)*pageSize;const {data,error,count}=await builder.range(start,start+pageSize-1);
 if(error){console.error("admin_newsletter_read_failed",error);return NextResponse.json({error:"Unable to load newsletter subscribers."},{status:503})}
 return NextResponse.json({subscribers:data||[],total:count||0,page,pageSize});
}
