import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export default async function AdminLayout({children}:{children:React.ReactNode}){
 const hasConfig=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
 if(!hasConfig){
  if(process.env.NODE_ENV==="development")return <>{children}</>;
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",background:"#f5f6f2",fontFamily:"Arial,sans-serif",padding:24}}><section style={{maxWidth:520,background:"#fff",padding:32,border:"1px solid #e5e8e0"}}><h1 style={{fontSize:26}}>Admin setup required</h1><p style={{fontSize:14,lineHeight:1.7,color:"#687166"}}>The production admin area is locked until Supabase authentication and an administrator account are configured. This prevents demo controls from being exposed as a live admin panel.</p><Link href="/" style={{color:"#304936"}}>Return to storefront</Link></section></main>;
 }
 const supabase=await createClient();const {data,error}=await supabase.auth.getClaims();
 const subject=(data?.claims as {sub?:string}|undefined)?.sub;
 if(error||!subject)redirect("/login?next=/admin");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",subject).maybeSingle();
 if(profile?.role!=="admin")return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",background:"#f5f6f2",fontFamily:"Arial,sans-serif",padding:24}}><section style={{maxWidth:520,background:"#fff",padding:32,border:"1px solid #e5e8e0"}}><h1 style={{fontSize:26}}>Administrator access only</h1><p style={{fontSize:14,lineHeight:1.7,color:"#687166"}}>Your account is signed in, but it does not have the admin role.</p><form action="/auth/signout" method="post"><button style={{border:0,background:"#304936",color:"white",padding:"11px 15px",cursor:"pointer"}}>Sign out</button></form><p><Link href="/" style={{color:"#304936"}}>Return to storefront</Link></p></section></main>;
 return <>{children}</>;
}
