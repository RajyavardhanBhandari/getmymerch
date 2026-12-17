import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
export const dynamic="force-dynamic";
export async function GET(_request:NextRequest,{params}:{params:Promise<{token:string}>}){
 try{const {token}=await params;const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;if(!userId)return NextResponse.json({error:"Sign in required."},{status:401});
  const {data:collection,error}=await supabase.from("team_size_collections").select("id,title,share_token,quantity_limit,deadline,status,products(name,category)").eq("share_token",token).eq("user_id",userId).maybeSingle();
  if(error||!collection)return NextResponse.json({error:"Collection not found."},{status:404});
  const {data:responses,error:responseError}=await supabase.from("team_size_responses").select("id,full_name,email,size,color,quantity,note,submitted_at").eq("collection_id",collection.id).order("submitted_at",{ascending:false});
  if(responseError)throw responseError;
  return NextResponse.json({collection,responses:responses||[]});
 }catch(error){console.error("team_collection_manage_failed",error);return NextResponse.json({error:"Unable to load team responses."},{status:500})}
}
