import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
export const dynamic="force-dynamic";
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {supabase,authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const {id}=await params;
 const {data:customer,error:customerError}=await supabase.from("profiles").select("id,email,full_name,created_at").eq("id",id).maybeSingle();
 if(customerError){console.error("admin_customer_detail_read_failed",customerError);return NextResponse.json({error:"Unable to load customer."},{status:503})}
 if(!customer)return NextResponse.json({error:"Customer not found."},{status:404});
 const [ordersResult,countResult,paidResult]=await Promise.all([
  supabase.from("orders").select("id,order_number,status,payment_status,total_paise,placed_at,carrier_name,tracking_number,tracking_url,order_items(id,product_name,variant_label,quantity,unit_price_paise,line_total_paise)").eq("user_id",id).order("placed_at",{ascending:false}).limit(100),
  supabase.from("orders").select("id",{count:"exact",head:true}).eq("user_id",id),
  supabase.from("orders").select("total_paise",{count:"exact"}).eq("user_id",id).eq("payment_status","paid").range(0,999)
 ]);
 if(ordersResult.error||countResult.error||paidResult.error){console.error("admin_customer_orders_read_failed",ordersResult.error||countResult.error||paidResult.error);return NextResponse.json({error:"Unable to load customer order history."},{status:503})}
 const paidPages=Math.ceil((paidResult.count||0)/1000);const additionalPaidRows=await Promise.all(Array.from({length:Math.max(0,paidPages-1)},async(_,page)=>{const result=await supabase.from("orders").select("total_paise").eq("user_id",id).eq("payment_status","paid").range((page+1)*1000,(page+1)*1000+999);if(result.error)throw result.error;return result.data||[]})).catch(error=>{console.error("admin_customer_lifetime_value_failed",error);return null});if(!additionalPaidRows)return NextResponse.json({error:"Unable to calculate customer lifetime value."},{status:503});const lifetimeValue=[...(paidResult.data||[]),...additionalPaidRows.flat()].reduce((sum,o)=>sum+Number(o.total_paise||0),0);
 return NextResponse.json({customer,orders:ordersResult.data||[],metrics:{total_orders:countResult.count||0,paid_orders:paidResult.count||0,lifetime_value_paise:lifetimeValue}});
}
