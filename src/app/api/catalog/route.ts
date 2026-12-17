import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const dynamic="force-dynamic";
type VariantRow={id:string;name:string;sku:string|null;size:string|null;color:string|null;price_delta_paise:number;stock_on_hand:number;stock_reserved:number;is_active:boolean};
type TierRow={id:string;variant_id:string|null;min_quantity:number;max_quantity:number|null;unit_price_paise:number;label:string|null};
type ProductRow={id:string;slug:string;name:string;description:string|null;category:string;base_price_paise:number;sku:string|null;featured:boolean;images:unknown;product_variants:VariantRow[];product_price_tiers:TierRow[]};
export async function GET(){
 try{
  const supabase=await createClient();
  const {data,error}=await supabase.from("products").select("id,slug,name,description,category,base_price_paise,sku,featured,images,product_variants(id,name,sku,size,color,price_delta_paise,stock_on_hand,stock_reserved,is_active),product_price_tiers(id,variant_id,min_quantity,max_quantity,unit_price_paise,label)").eq("status","active").order("featured",{ascending:false}).order("created_at",{ascending:false});
  if(error)throw error;
  const products=((data||[]) as ProductRow[]).map(p=>({id:p.id,slug:p.slug,name:p.name,description:p.description||"",category:p.category,price:Number(p.base_price_paise)/100,sku:p.sku,image:Array.isArray(p.images)&&(p.images[0] as {url?:string})?.url?(p.images[0] as {url:string}).url:"",featured:Boolean(p.featured),variants:(p.product_variants||[]).filter(v=>v.is_active).map(v=>({id:v.id,name:v.name,sku:v.sku,size:v.size,color:v.color,price_delta:Number(v.price_delta_paise)/100,stock:Number(v.stock_on_hand)-Number(v.stock_reserved)})),price_tiers:(p.product_price_tiers||[]).filter(t=>t.min_quantity>0).sort((a,b)=>a.min_quantity-b.min_quantity).map(t=>({id:t.id,variant_id:t.variant_id,min_quantity:t.min_quantity,max_quantity:t.max_quantity,unit_price:Number(t.unit_price_paise)/100,label:t.label}))}));
  return NextResponse.json({products},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=300"}});
 }catch(error){console.error("catalog_read_failed",error);return NextResponse.json({error:"Live catalogue is not configured."},{status:503})}
}
