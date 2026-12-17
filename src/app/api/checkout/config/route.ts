import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
const defaults={flat_shipping_paise:0,free_shipping_threshold_paise:0,gst_percent:0,prices_include_tax:false,currency:"INR"};
export async function GET(){
 try{
  const supabase=await createClient();const {data,error}=await supabase.from("store_settings").select("value").eq("key","checkout_pricing").maybeSingle();if(error)throw error;
  const value=(data?.value&&typeof data.value==="object"?data.value:{}) as Record<string,unknown>;
  return NextResponse.json({pricing:{...defaults,...value}});
 }catch(error){console.error("checkout_config_read_failed",error);return NextResponse.json({pricing:defaults})}
}
