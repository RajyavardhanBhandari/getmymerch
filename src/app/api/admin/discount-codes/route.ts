import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {createAdminClient} from "@/lib/supabase/admin";
import {isRecord} from "@/lib/payments/razorpay";
function validCode(value:string){return /^[A-Z0-9_-]{3,32}$/.test(value)}
export async function GET(){
 const {supabase,authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const {data,error}=await supabase.from("discount_codes").select("id,code,discount_type,discount_value,minimum_order_paise,maximum_discount_paise,usage_limit,usage_count,reserved_count,starts_at,expires_at,is_active,created_at").order("created_at",{ascending:false}).limit(200);
 if(error)return NextResponse.json({error:"Could not load discount codes."},{status:503});
 return NextResponse.json({discounts:data||[]});
}
export async function POST(request:NextRequest){
 const {supabase,userId,authorized}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid discount code."},{status:400});
  const code=typeof body.code==="string"?body.code.trim().toUpperCase():"";
  const type=body.discount_type==="percentage"?"percentage":body.discount_type==="fixed"?"fixed":null;
  const value=Number(body.discount_value);
  const minimum=Math.round(Number(body.minimum_order_rupees??0)*100);
  const maximum=body.maximum_discount_rupees===undefined||body.maximum_discount_rupees===""?null:Math.round(Number(body.maximum_discount_rupees)*100);
  const usage=body.usage_limit===undefined||body.usage_limit===""?null:Math.floor(Number(body.usage_limit));
  const starts=typeof body.starts_at==="string"&&body.starts_at?new Date(body.starts_at):null;
  const expires=typeof body.expires_at==="string"&&body.expires_at?new Date(body.expires_at):null;
  if(!validCode(code)||!type||!Number.isFinite(value)||!Number.isInteger(value)||value<1||(type==="percentage"&&value>100)||(type==="fixed"&&value>100000000)||!Number.isSafeInteger(minimum)||minimum<0||minimum>2000000000||(maximum!==null&&(!Number.isSafeInteger(maximum)||maximum<1||maximum>2000000000))||(usage!==null&&(!Number.isInteger(usage)||usage<1||usage>10000000))||(starts&&!Number.isFinite(starts.getTime()))||(expires&&!Number.isFinite(expires.getTime()))||(starts&&expires&&starts>=expires))return NextResponse.json({error:"Check code format, discount value, minimum order, usage limit and dates."},{status:400});
  const {data,error}=await supabase.from("discount_codes").insert({code,discount_type:type,discount_value:type==="fixed"?Math.round(value*100):value,minimum_order_paise:minimum,maximum_discount_paise:maximum,usage_limit:usage,starts_at:starts?.toISOString()||null,expires_at:expires?.toISOString()||null,is_active:true}).select("id,code,discount_type,discount_value,minimum_order_paise,maximum_discount_paise,usage_limit,usage_count,reserved_count,starts_at,expires_at,is_active").single();
  if(error)throw error;
  const db=createAdminClient();await db.from("audit_logs").insert({actor_id:userId,action:"discount.created",entity_type:"discount_code",entity_id:data.id,metadata:{code,discount_type:type}});
  return NextResponse.json({discount:data},{status:201});
 }catch(error){console.error("admin_discount_create_failed",error);return NextResponse.json({error:"Could not create this code. Check that it is unique."},{status:400})}
}
