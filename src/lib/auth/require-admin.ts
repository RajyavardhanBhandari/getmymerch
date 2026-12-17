import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function requireAdmin(){
  const supabase=await createClient();
  const {data,error}=await supabase.auth.getClaims();
  const userId=(data?.claims as {sub?:string}|undefined)?.sub;
  if(error||!userId)return {supabase,userId:null as string|null,authorized:false};
  const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",userId).maybeSingle();
  if(profileError||profile?.role!=="admin")return {supabase,userId,authorized:false};
  return {supabase,userId,authorized:true};
}
