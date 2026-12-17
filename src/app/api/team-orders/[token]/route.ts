import {NextResponse,type NextRequest} from "next/server";
import {createAdminClient} from "@/lib/supabase/admin";
export const dynamic="force-dynamic";
export async function GET(_request:NextRequest,{params}:{params:Promise<{token:string}>}){
 try{const {token}=await params;if(!/^[a-f0-9]{32,80}$/i.test(token))return NextResponse.json({error:"Collection not found."},{status:404});const db=createAdminClient();
  const {data:c,error}=await db.from("team_size_collections").select("id,title,share_token,quantity_limit,deadline,status,products(id,name,category,images,product_variants(id,name,size,color,is_active,stock_on_hand))").eq("share_token",token).maybeSingle();
  if(error||!c||c.status!=="open"||(c.deadline&&new Date(c.deadline)<new Date()))return NextResponse.json({error:"This size collection is closed or unavailable."},{status:404});
  const {data:rows}=await db.from("team_size_responses").select("quantity").eq("collection_id",c.id);const received=(rows||[]).reduce((n,r)=>n+Number(r.quantity),0);
  const p=c.products as any;return NextResponse.json({collection:{title:c.title,token:c.share_token,quantity_limit:c.quantity_limit,received,remaining:Math.max(0,c.quantity_limit-received),deadline:c.deadline,product:{name:p?.name,category:p?.category,image:Array.isArray(p?.images)?p.images[0]?.url:null,variants:(p?.product_variants||[]).filter((v:any)=>v.is_active).map((v:any)=>({name:v.name,size:v.size,color:v.color,available:v.stock_on_hand}))}}});
 }catch(error){console.error("team_collection_read_failed",error);return NextResponse.json({error:"Unable to load this collection."},{status:500})}
}
