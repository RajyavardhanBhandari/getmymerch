import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const revalidate=60;
export async function GET(){
 try{
  const supabase=await createClient();
  const {data,error}=await supabase.from("products").select("id,slug,name,description,category,base_price_paise,sku,featured,images,product_variants(id,name,sku,size,color,price_delta_paise,stock_on_hand,is_active)").eq("status","active").order("featured",{ascending:false}).order("created_at",{ascending:false});
  if(error)throw error;
  const products=(data||[]).map((p:any)=>({id:p.id,slug:p.slug,name:p.name,description:p.description||"",category:p.category,price:Number(p.base_price_paise)/100,sku:p.sku,image:Array.isArray(p.images)&&p.images[0]?.url?p.images[0].url:"",featured:Boolean(p.featured),variants:(p.product_variants||[]).filter((v:any)=>v.is_active).map((v:any)=>({id:v.id,name:v.name,sku:v.sku,size:v.size,color:v.color,price_delta:Number(v.price_delta_paise)/100,stock:Number(v.stock_on_hand)}))}));
  return NextResponse.json({products},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=300"}});
 }catch(error){console.error("catalog_read_failed",error);return NextResponse.json({error:"Live catalogue is not configured."},{status:503})}
}
