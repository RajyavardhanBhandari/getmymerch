import {NextResponse,type NextRequest} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {isRecord} from "@/lib/payments/razorpay";
export async function POST(request:NextRequest){
 try{
  const supabase=await createClient();const {data:claimsData}=await supabase.auth.getClaims();const userId=(claimsData?.claims as {sub?:string}|undefined)?.sub;
  if(!userId)return NextResponse.json({error:"Sign in to create a team size collection."},{status:401});
  const body:unknown=await request.json();if(!isRecord(body))return NextResponse.json({error:"Invalid collection."},{status:400});
  const productId=typeof body.product_id==="string"?body.product_id:"";const title=typeof body.title==="string"?body.title.trim().slice(0,120):"";
  const limit=Math.floor(Number(body.quantity_limit??500));
  if(!productId||title.length<3||!Number.isInteger(limit)||limit<1||limit>10000)return NextResponse.json({error:"Enter a title, product and valid quantity limit."},{status:400});
  const {data:product,error:productError}=await supabase.from("products").select("id,name,status").eq("id",productId).eq("status","active").maybeSingle();if(productError||!product)return NextResponse.json({error:"Choose an active product."},{status:400});
  const deadline=typeof body.deadline==="string"&&body.deadline?new Date(body.deadline):null;if(deadline&&(!Number.isFinite(deadline.getTime())||deadline.getTime()<Date.now()))return NextResponse.json({error:"Deadline must be a future date."},{status:400});
  const {data,error}=await supabase.from("team_size_collections").insert({user_id:userId,product_id:productId,title,quantity_limit:limit,deadline:deadline?.toISOString()||null,variant_options:isRecord(body.variant_options)?body.variant_options:{}}).select("id,share_token,title,quantity_limit,deadline,status").single();
  if(error||!data)throw error||new Error("Unable to create collection.");
  return NextResponse.json({collection:{...data,product_name:product.name,share_url:"/team-order/"+data.share_token}},{status:201});
 }catch(error){console.error("team_collection_create_failed",error);return NextResponse.json({error:"Could not create this collection."},{status:400})}
}
