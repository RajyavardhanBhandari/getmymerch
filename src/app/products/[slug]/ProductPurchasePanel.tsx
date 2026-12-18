"use client";

import Link from "next/link";
import {ArrowRight,Palette} from "lucide-react";
import {useMemo,useState} from "react";

type Variant={id:string;name:string;size:string|null;color:string|null;sku:string|null;price_delta_paise:number;stock_on_hand:number;stock_reserved:number};
type Tier={min_quantity:number;max_quantity:number|null;unit_price_paise:number;label:string|null;variant_id:string|null};
type Props={product:{id:string;base_price_paise:number;product_variants:Variant[];product_price_tiers:Tier[]}};

const money=(paise:number)=>"₹"+(Math.max(0,Number(paise||0))/100).toLocaleString("en-IN",{maximumFractionDigits:2});

export default function ProductPurchasePanel({product}:Props){
 const variants=product.product_variants.filter(v=>v.stock_on_hand-v.stock_reserved>0);
 const [variantId,setVariantId]=useState(variants[0]?.id||"");
 const [quantity,setQuantity]=useState(10);
 const variant=variants.find(v=>v.id===variantId);
 const unitBase=product.base_price_paise+(variant?.price_delta_paise||0);
 const tiers=useMemo(()=>product.product_price_tiers.filter(t=>t.variant_id===null||t.variant_id===variantId).sort((a,b)=>a.min_quantity-b.min_quantity),[product.product_price_tiers,variantId]);
 const activeTier=tiers.filter(t=>t.min_quantity<=quantity&&(t.max_quantity===null||t.max_quantity>=quantity)).sort((a,b)=>Number(b.variant_id!==null)-Number(a.variant_id!==null)||b.min_quantity-a.min_quantity)[0];
 const unitPrice=activeTier?.unit_price_paise??unitBase;
 const studioHref="/studio?product="+encodeURIComponent(product.id)+(variantId?"&variant="+encodeURIComponent(variantId):"");
 return <div className="productPurchasePanel">
  {product.product_variants.length>0?<fieldset className="purchaseVariantField"><legend>Choose your option</legend>{variants.length?<div className="purchaseVariantGrid">{variants.map(v=><label key={v.id} className={variantId===v.id?"purchaseVariant selected":"purchaseVariant"}><input type="radio" name="product-variant" value={v.id} checked={variantId===v.id} onChange={()=>setVariantId(v.id)}/><span className="purchaseVariantName">{v.size||v.name}</span>{v.color&&<span className="purchaseVariantColor">{v.color}</span>}<small>{Math.max(0,v.stock_on_hand-v.stock_reserved)} available{v.sku?" · SKU "+v.sku:""}</small></label>)}</div>:<p className="purchaseSoldOut">All current options are out of stock. Contact us for availability.</p>}</fieldset>:<p className="purchaseSoldOut">Choose product options in the design studio.</p>}
  <label className="purchaseQuantity">Quantity<input type="number" min="1" max="500" value={quantity} onChange={e=>setQuantity(Math.max(1,Math.min(500,Number(e.target.value)||1)))}/></label>
  <div className="purchasePriceSummary"><span>Estimated total · {quantity} {quantity===1?"piece":"pieces"}</span><strong>{money(unitPrice*quantity)}</strong><small>{money(unitPrice)} per piece{activeTier?" · bulk rate applied":""}</small></div>
  {tiers.length>0&&<div className="productQuantityTiers"><b>Bulk pricing</b>{tiers.map((t,i)=><div key={i}><span>{t.min_quantity}–{t.max_quantity??"∞"} pieces{t.variant_id?" · selected option":""}</span><strong>{money(t.unit_price_paise)} / piece</strong></div>)}</div>}
  {variantId?<Link href={studioHref} className="productDetailPrimary">Personalise this product <Palette size={16}/></Link>:<button className="productDetailPrimary purchaseDisabled" disabled>Currently unavailable</button>}
  <Link href="/bulk-order" className="productDetailSecondary">Need a bulk or corporate quote? <ArrowRight size={14}/></Link>
 </div>
}
