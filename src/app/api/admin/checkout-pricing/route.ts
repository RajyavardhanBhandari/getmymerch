import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {isRecord} from "@/lib/payments/razorpay";
export const dynamic="force-dynamic";
const defaults={flat_shipping_paise:0,free_shipping_threshold_paise:0,gst_percent:0,prices_include_tax:false,currency:"INR"};
function parse(value:unknown){
 if(!isRecord(value))return null;
 const shipping=Number(value.flat_shipping_paise),threshold=Number(value.free_shipping_threshold_paise),gst=Number(value.gst_percent);
 if(!Number.isInteger(shipping)||shipping<0||shipping>100000000||!Number.isInteger(threshold)||threshold<0||threshold>2000000000||!Number.isFinite(gst)||gst<0||gst>28||typeof value.prices_include_tax!=="boolean")return null;
 return {flat_shipping_paise:shipping,free_shipping_threshold_paise:threshold,gst_percent:gst,prices_include_tax:value.prices_include_tax,currency:"INR"};
}
export async function GET(){
 const {supabase,authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 const {data,error}=await supabase.from("store_settings").select("value").eq("key","checkout_pricing").maybeSingle();
 if(error)return NextResponse.json({error:"Could not load checkout pricing settings."},{status:503});
 return NextResponse.json({settings:parse(data?.value)||defaults});
}
export async function PATCH(request:NextRequest){
 const {supabase,authorized,userId}=await requireAdmin();if(!authorized||!userId)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid settings."},{status:400});
  const settings=parse(body.settings);if(!settings)return NextResponse.json({error:"Enter valid shipping values and a GST rate between 0 and 28%."},{status:400});
  const {data,error}=await supabase.from("store_settings").upsert({key:"checkout_pricing",value:settings,updated_at:new Date().toISOString()},{onConflict:"key"}).select("value").single();
  if(error)throw error;
  return NextResponse.json({settings:data.value});
 }catch(error){console.error("checkout_pricing_settings_failed",error);return NextResponse.json({error:"Could not save checkout pricing settings."},{status:500})}
}
