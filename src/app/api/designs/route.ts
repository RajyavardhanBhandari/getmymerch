import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isRecord } from "@/lib/payments/razorpay";
export const runtime="nodejs";
const MAX_IMAGE_BYTES=10*1024*1024;
function decodeImageDataUrl(value:unknown){
 if(typeof value!=="string")return null;
 const match=value.match(/^data:(image\/(?:png|jpeg|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/);
 if(!match)return null;
 const mime=match[1],buffer=Buffer.from(match[2],"base64");
 if(!buffer.length||buffer.length>MAX_IMAGE_BYTES)return null;
 if(mime==="image/svg+xml"){
  const svg=buffer.toString("utf8");
  if(/<script|<foreignObject|onload\s*=|javascript:/i.test(svg))return null;
 }
 return {mime,buffer,extension:mime==="image/jpeg"?"jpg":mime==="image/svg+xml"?"svg":mime.split("/")[1]};
}
export async function POST(request:NextRequest){
 try{
  const auth=await createClient();const {data:claimsData}=await auth.auth.getClaims();const claims=claimsData?.claims as {sub?:string}|undefined;
  if(!claims?.sub)return NextResponse.json({error:"Sign in to save your design."},{status:401});
  const body:unknown=await request.json();if(!isRecord(body)||typeof body.product_id!=="string"||!Array.isArray(body.layers)||body.layers.length>40)return NextResponse.json({error:"Invalid design payload."},{status:400});
  const db=createAdminClient();const {data:product,error:productError}=await db.from("products").select("id,name,status").eq("id",body.product_id).eq("status","active").maybeSingle();
  if(productError||!product)return NextResponse.json({error:"Selected product is no longer available."},{status:404});
  const designId=randomUUID(),safeLayers:Record<string,unknown>[]=[],paths:string[]=[];let totalBytes=0;
  for(const raw of body.layers){
   if(!isRecord(raw)||typeof raw.id!=="string"||!["image","text","shape","icon"].includes(String(raw.type)))return NextResponse.json({error:"Design contains an invalid layer."},{status:400});
   const layer:Record<string,unknown>={id:raw.id,type:raw.type,name:typeof raw.name==="string"?raw.name.slice(0,60):"Layer",x:Number.isFinite(raw.x)?Math.max(0,Math.min(100,Number(raw.x))):50,y:Number.isFinite(raw.y)?Math.max(0,Math.min(100,Number(raw.y))):50,width:Number.isFinite(raw.width)?Math.max(1,Math.min(100,Number(raw.width))):30,rotation:Number.isFinite(raw.rotation)?Math.max(-180,Math.min(180,Number(raw.rotation))):0,opacity:Number.isFinite(raw.opacity)?Math.max(0,Math.min(100,Number(raw.opacity))):100,visible:raw.visible!==false,locked:raw.locked===true,side:raw.side==="back"?"back":"front"};
   if(raw.type==="image"){
    const asset=decodeImageDataUrl(raw.src);if(!asset)return NextResponse.json({error:"One of the uploaded artwork files is invalid or too large."},{status:400});
    totalBytes+=asset.buffer.byteLength;if(totalBytes>25*1024*1024)return NextResponse.json({error:"Combined artwork is larger than 25 MB."},{status:413});
    const path=claims.sub+"/"+designId+"/"+String(raw.id).replace(/[^a-zA-Z0-9_-]/g,"").slice(0,32)+"."+asset.extension;
    const {error:uploadError}=await db.storage.from("customer-artwork").upload(path,asset.buffer,{contentType:asset.mime,upsert:false});
    if(uploadError)throw uploadError;
    paths.push(path);layer.asset_path=path;layer.crop=raw.crop===true;
    if(!safeLayers.some(l=>l.type==="image"))layer.is_primary_artwork=true;
   }else if(raw.type==="text"){
    layer.text=typeof raw.text==="string"?raw.text.slice(0,120):"";layer.fontFamily=typeof raw.fontFamily==="string"?raw.fontFamily.slice(0,40):"Arial";layer.fontSize=Number.isFinite(raw.fontSize)?Math.max(8,Math.min(120,Number(raw.fontSize))):30;layer.color=typeof raw.color==="string"&&/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color:"#20251f";layer.bold=raw.bold===true;
   }else{layer.shape=typeof raw.shape==="string"?raw.shape.slice(0,20):"";layer.color=typeof raw.color==="string"&&/^#[0-9a-f]{6}$/i.test(raw.color)?raw.color:"#d9a94f";}
   safeLayers.push(layer);
  }
  const title=typeof body.title==="string"?body.title.slice(0,80):product.name+" design";
  const editorState={version:1,product_name:product.name,garment:typeof body.garment==="string"?body.garment:"tee",side:body.side==="back"?"back":"front",garment_color:typeof body.garment_color==="string"&&/^#[0-9a-f]{6}$/i.test(body.garment_color)?body.garment_color:"#f4f3ed",variant_id:typeof body.variant_id==="string"?body.variant_id:null,layers:safeLayers};
  const primaryPath=paths[0]||null;
  const {data:design,error:insertError}=await db.from("designs").insert({id:designId,user_id:claims.sub,product_id:product.id,title,artwork_path:primaryPath,preview_path:null,editor_state:editorState,print_ready:false}).select("id,title,created_at").single();
  if(insertError){if(paths.length)await db.storage.from("customer-artwork").remove(paths);throw insertError}
  return NextResponse.json({design,asset_count:paths.length});
 }catch(error){console.error("design_save_failed",error);return NextResponse.json({error:"Design could not be saved. Please try again."},{status:500})}
}
