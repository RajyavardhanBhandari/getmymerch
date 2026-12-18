import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const {supabase,authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const params=request.nextUrl.searchParams;const page=Math.max(1,Math.min(100000,Math.floor(Number(params.get("page")||1))||1));const pageSize=Math.max(1,Math.min(1000,Math.floor(Number(params.get("pageSize")||50))||50));const query=(params.get("q")||"").trim().slice(0,80).replace(/[^a-zA-Z0-9\s@._+-]/g,"");
 let builder=supabase.from("audit_logs").select("id,actor_id,action,entity_type,entity_id,metadata,created_at,profiles(full_name,email)",{count:"exact"}).order("created_at",{ascending:false});
 if(query)builder=builder.or("action.ilike.%"+query+"%,entity_type.ilike.%"+query+"%,entity_id.ilike.%"+query+"%");
 const start=(page-1)*pageSize;const {data,error,count}=await builder.range(start,start+pageSize-1);
 if(error){console.error("admin_audit_log_read_failed",error);return NextResponse.json({error:"Unable to load audit trail."},{status:503})}
 return NextResponse.json({logs:data||[],total:count||0,page,pageSize});
}
