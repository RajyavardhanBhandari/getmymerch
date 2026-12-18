import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const {supabase,authorized}=await requireAdmin();
 if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const params=request.nextUrl.searchParams;const page=Math.max(1,Math.min(100000,Math.floor(Number(params.get("page")||1))||1));const pageSize=Math.max(1,Math.min(1000,Math.floor(Number(params.get("pageSize")||50))||50));
 const query=(params.get("q")||"").trim().slice(0,80).replace(/[^a-zA-Z0-9\\s@.+_-]/g,"");
 let builder=supabase.from("orders").select("id,order_number,user_id,customer_name,customer_email,customer_phone,status,payment_status,total_paise,internal_note,carrier_name,tracking_number,tracking_url,shipped_at,delivered_at,placed_at,order_items(id,product_name,variant_label,quantity,unit_price_paise,line_total_paise)",{count:"exact"}).order("placed_at",{ascending:false});
 if(query){const clauses=["customer_name.ilike.%"+query+"%","customer_email.ilike.%"+query+"%"];if(/^\\d+$/.test(query))clauses.push("order_number.eq."+Number(query));builder=builder.or(clauses.join(","))}
 const start=(page-1)*pageSize;const {data,error,count}=await builder.range(start,start+pageSize-1);
 if(error){console.error("admin_orders_read_failed",error);return NextResponse.json({error:"Unable to load orders."},{status:503})}
 return NextResponse.json({orders:data||[],total:count||0,page,pageSize});
}
