import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeft,ArrowRight,PackageCheck,ShieldCheck,Truck} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import ProductGallery from "./ProductGallery";
import ProductPurchasePanel from "./ProductPurchasePanel";
type ImageRow={url:string;alt?:string|null};
type ProductRow={id:string;slug:string;name:string;description:string|null;category:string;base_price_paise:number;sku:string|null;featured:boolean;images:ImageRow[];product_variants:{id:string;name:string;size:string|null;color:string|null;sku:string|null;price_delta_paise:number;stock_on_hand:number;stock_reserved:number;is_active:boolean}[];product_price_tiers:{min_quantity:number;max_quantity:number|null;unit_price_paise:number;label:string|null;variant_id:string|null}[]};
async function getProduct(slug:string):Promise<ProductRow|null>{
 try{const supabase=await createClient();const {data,error}=await supabase.from("products").select("id,slug,name,description,category,base_price_paise,sku,featured,images,product_variants(id,name,size,color,sku,price_delta_paise,stock_on_hand,stock_reserved,is_active),product_price_tiers(min_quantity,max_quantity,unit_price_paise,label,variant_id)").eq("slug",slug).eq("status","active").maybeSingle();if(error)throw error;return data as ProductRow|null}catch{return null}
}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const product=await getProduct(slug);if(!product)return {title:"Product unavailable | GetMyMerch"};
 return {title:product.name+" | GetMyMerch",description:product.description||"Personalise "+product.name+" with your brand on GetMyMerch."};
}
export default async function ProductPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const product=await getProduct(slug);if(!product)return notFound();
 const images=(Array.isArray(product.images)?product.images:[]).filter((x:any)=>x&&typeof x.url==="string") as ImageRow[];
 const variants=(product.product_variants||[]).filter(v=>v.is_active);
 const tiers=(product.product_price_tiers||[]).filter(t=>t.min_quantity>0).sort((a,b)=>a.min_quantity-b.min_quantity);
 const money=(paise:number)=>"₹"+(Number(paise||0)/100).toLocaleString("en-IN",{maximumFractionDigits:2});
 const stock=variants.reduce((sum,v)=>sum+Math.max(0,Number(v.stock_on_hand)-Number(v.stock_reserved)),0);
 return <main className="productDetailPage"><header className="productDetailHeader"><Link href="/" className="authBrand"><span>gm✳</span> getmymerch.</Link><Link href="/cart" className="productCartLink">Your bag <ArrowRight size={14}/></Link></header><div className="productDetailWrap"><Link href="/#shop" className="productDetailBack"><ArrowLeft size={14}/> Back to collection</Link><div className="productDetailGrid"><ProductGallery images={images} name={product.name} featured={product.featured}/><section className="productDetailInfo"><div className="eyebrow">{product.category.toUpperCase()} · CUSTOM MERCH</div><h1>{product.name}</h1><div className="productDetailPrice">{money(product.base_price_paise)}<small> per piece · starting price</small></div><p className="productDetailDescription">{product.description||"A thoughtfully made blank ready to carry your brand, artwork or idea."}</p><div className="productDetailStock"><span className={stock>0?"stockAvailable":"stockUnavailable"}>{stock>0?"Available to customise":"Contact us for availability"}</span>{product.sku&&<span>SKU {product.sku}</span>}</div><ProductPurchasePanel product={{id:product.id,base_price_paise:product.base_price_paise,product_variants:variants,product_price_tiers:tiers}}/><div className="productDetailTrust"><span><ShieldCheck size={15}/> Artwork review support</span><span><Truck size={15}/> Pan-India delivery</span><span><PackageCheck size={15}/> Custom production</span></div></section></div></div></main>
}
