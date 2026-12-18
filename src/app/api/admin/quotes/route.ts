import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const {supabase,authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const params=request.nextUrl.searchParams;const page=Math.max(1,Math.min(100000,Math.floor(Number(params.get("page")||1))||1));const pageSize=Math.max(1,Math.min(1000,Math.floor(Number(params.get("pageSize")||50))||50));const query=(params.get("q")||"").trim().slice(0,80).replace(/[^a-zA-Z0-9\s@._+-]/g,"");
 let builder=supabase.from("quote_requests").select("id,user_id,company_name,contact_name,email,phone,request_type,items,quantity_estimate,target_delivery_date,budget_min_paise,budget_max_paise,notes,internal_note,status,quoted_amount_paise,quote_valid_until,created_at",{count:"exact"}).order("created_at",{ascending:false});
 if(query)builder=builder.or("company_name.ilike.%"+query+"%,contact_name.ilike.%"+query+"%,email.ilike.%"+query+"%");
 const start=(page-1)*pageSize;const {data,error,count}=await builder.range(start,start+pageSize-1);
 if(error){console.error("admin_quotes_read_failed",error);return NextResponse.json({error:"Unable to load quote requests."},{status:503})}
 return NextResponse.json({quotes:data||[],total:count||0,page,pageSize});
}
