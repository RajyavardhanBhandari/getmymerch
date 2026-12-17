import {NextResponse,type NextRequest} from "next/server";
import {requireAdmin} from "@/lib/auth/require-admin";
import {isRecord} from "@/lib/payments/razorpay";
export async function PATCH(request:NextRequest){
 const {supabase,authorized}=await requireAdmin();if(!authorized)return NextResponse.json({error:"Administrator access required."},{status:403});
 try{
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid checkout settings."},{status:400});
  const flat=Math.round(Number(body.flat_shipping_rupees)*100),threshold=Math.round(Number(body.free_shipping_threshold_rupees)*100),gst=Number(body.gst_percent);
  const include=body.prices_include_tax===true;
  if(!Number.isInteger(flat)||flat<0||flat>10000000||!Number.isInteger(threshold)||threshold<0||threshold>100000000||!Number.isFinite(gst)||gst<0||gst>28)return NextResponse.json({error:"Enter valid shipping, free-shipping threshold and GST values (0–28%)."},{status:400});
  const value={flat_shipping_paise:flat,free_shipping_threshold_paise:threshold,gst_percent:gst,prices_include_tax:include,currency:"INR"};
  const {error}=await supabase.from("store_settings").upsert({key:"checkout_pricing",value},{onConflict:"key"});if(error)throw error;
  return NextResponse.json({settings:value});
 }catch(error){console.error("admin_checkout_settings_failed",error);return NextResponse.json({error:"Unable to save checkout settings."},{status:400})}
}
