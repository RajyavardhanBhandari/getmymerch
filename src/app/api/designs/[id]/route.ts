import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
export const dynamic="force-dynamic";
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
 try{
  const {id}=await params;const auth=await createClient();const {data:claimsData}=await auth.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
  if(!userId)return NextResponse.json({error:"Sign in to open this design."},{status:401});
  const {data:design,error}=await auth.from("designs").select("id,title,product_id,artwork_path,preview_path,editor_state,print_ready,created_at,products(name,category,images)").eq("id",id).eq("user_id",userId).maybeSingle();
  if(error||!design)return NextResponse.json({error:"Saved design not found."},{status:404});
  const db=createAdminClient();const state=(design.editor_state||{}) as {layers?:Record<string,unknown>[]};
  const layers=await Promise.all((state.layers||[]).map(async layer=>{
   if(typeof layer.asset_path!=="string")return layer;
   const {data,error:signedError}=await db.storage.from("customer-artwork").createSignedUrl(layer.asset_path,3600);
   if(signedError||!data?.signedUrl)return {...layer,src:null};
   return {...layer,src:data.signedUrl};
  }));
  return NextResponse.json({design:{...design,editor_state:{...state,layers}}});
 }catch(error){console.error("design_fetch_failed",error);return NextResponse.json({error:"Unable to open saved design."},{status:500})}
}
