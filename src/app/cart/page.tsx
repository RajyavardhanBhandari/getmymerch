"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, LockKeyhole, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
type CartItem={product_id:string;variant_id:string;design_id:string;name:string;variant_name:string;unit_price:number;base_price?:number;price_tiers?:{variant_id:string|null;min_quantity:number;max_quantity:number|null;unit_price:number}[];cart_variant_id?:string;image:string;quantity:number};
function unitPrice(item:CartItem){const tiers=(item.price_tiers||[]).filter(t=>t.min_quantity<=item.quantity&&(t.max_quantity===null||t.max_quantity>=item.quantity)&&(t.variant_id===item.cart_variant_id||t.variant_id===null)).sort((a,b)=>Number(b.variant_id!==null)-Number(a.variant_id!==null)||b.min_quantity-a.min_quantity);return tiers[0]?.unit_price??item.base_price??item.unit_price;}
declare global{interface Window{Razorpay?:new(options:Record<string,unknown>)=>{open:()=>void};}}
export default function CartPage(){
 const router=useRouter();const[items,setItems]=useState<CartItem[]>([]),[loaded,setLoaded]=useState(false),[scriptReady,setScriptReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const[name,setName]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[address,setAddress]=useState(""),[city,setCity]=useState(""),[state,setState]=useState(""),[pin,setPin]=useState(""),[note,setNote]=useState("");
 const [pricing,setPricing]=useState({flat_shipping_paise:0,free_shipping_threshold_paise:0,gst_percent:0,prices_include_tax:false,currency:"INR"});
 const [couponInput,setCouponInput]=useState(""),[couponInfo,setCouponInfo]=useState<{id:string;code:string;discount_type:"percentage"|"fixed";discount_value:number;minimum_order_paise:number;maximum_discount_paise:number|null}|null>(null),[couponBusy,setCouponBusy]=useState(false),[couponMessage,setCouponMessage]=useState("");
 useEffect(()=>{try{const stored=JSON.parse(localStorage.getItem("gmm-cart")||"[]");if(Array.isArray(stored))setItems(stored)}catch{setItems([])}setLoaded(true)},[]);
 useEffect(()=>{localStorage.setItem("gmm-cart",JSON.stringify(items))},[items]);
 useEffect(()=>{let alive=true;fetch("/api/checkout/config",{cache:"no-store"}).then(async r=>r.json()).then(d=>{if(alive&&d?.pricing)setPricing(p=>({...p,...d.pricing}))}).catch(()=>{});return()=>{alive=false}},[]);
 const subtotal=useMemo(()=>items.reduce((n,i)=>n+unitPrice(i)*i.quantity,0),[items]);
 const subtotalPaise=Math.round(subtotal*100);
 const couponDiscountPaise=useMemo(()=>{
  if(!couponInfo||subtotalPaise<couponInfo.minimum_order_paise)return 0;
  const raw=couponInfo.discount_type==="percentage"?Math.round(subtotalPaise*couponInfo.discount_value/100):couponInfo.discount_value;
  return Math.min(subtotalPaise,couponInfo.maximum_discount_paise??Number.MAX_SAFE_INTEGER,raw);
 },[couponInfo,subtotalPaise]);
 const discountedSubtotalPaise=subtotalPaise-couponDiscountPaise;
 const shippingEstimate=pricing.free_shipping_threshold_paise>0&&discountedSubtotalPaise>=pricing.free_shipping_threshold_paise?0:pricing.flat_shipping_paise;
 const taxEstimate=Math.round(pricing.gst_percent>0?(pricing.prices_include_tax?discountedSubtotalPaise-discountedSubtotalPaise/(1+pricing.gst_percent/100):discountedSubtotalPaise*pricing.gst_percent/100):0);
 const totalEstimatePaise=discountedSubtotalPaise+shippingEstimate+(pricing.prices_include_tax?0:taxEstimate);
 const change=(id:string,delta:number)=>setItems(old=>old.map(i=>i.design_id===id?{...i,quantity:Math.max(1,Math.min(500,i.quantity+delta))}:i));
 const remove=(id:string)=>setItems(old=>old.filter(i=>i.design_id!==id));
 async function applyCoupon(){
  if(!couponInput.trim()){setCouponMessage("Enter a discount code.");return}
  setCouponBusy(true);setCouponMessage("");
  try{
   const r=await fetch("/api/checkout/discounts/validate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:couponInput.trim(),subtotal_paise:subtotalPaise})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"This code could not be applied.");
   setCouponInfo(d.discount);setCouponInput(d.discount.code);setCouponMessage("Discount code applied.");
  }catch(e){setCouponInfo(null);setCouponMessage(e instanceof Error?e.message:"Discount code could not be applied.")}
  finally{setCouponBusy(false)}
 }
 async function checkout(e:FormEvent){
  e.preventDefault();setError("");setSuccess("");
  if(!items.length){setError("Your bag is empty.");return}
  if(!scriptReady||!window.Razorpay){setError("Secure checkout is still loading. Please try again.");return}
  setBusy(true);
  try{
   const response=await fetch("/api/checkout/create-order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({customer_name:name,customer_email:email,customer_phone:phone,shipping_address:{recipient_name:name,phone,line1:address,city,state,postal_code:pin,country_code:"IN"},customer_note:note,discount_code:couponInfo?.code||null,items:items.map(i=>({product_id:i.product_id,variant_id:i.variant_id,design_id:i.design_id,quantity:i.quantity}))})});
   const data=await response.json();if(response.status===401){router.push("/login?next="+encodeURIComponent("/cart"));return}if(!response.ok)throw new Error(data.error||"Unable to start checkout.");
   const options={key:data.key_id,amount:data.amount,currency:data.currency,name:"GetMyMerch",description:"Custom merchandise order #"+data.order_number,order_id:data.razorpay_order_id,prefill:data.customer,theme:{color:"#304936"},modal:{ondismiss:()=>{void fetch("/api/checkout/cancel",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({order_id:data.order_id})}).catch(()=>{});setBusy(false)}},handler:async(payment:Record<string,string>)=>{
    try{
     const verify=await fetch("/api/checkout/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payment)});
     const result=await verify.json();if(!verify.ok)throw new Error(result.error||"Payment verification is pending.");
     localStorage.removeItem("gmm-cart");setItems([]);setSuccess("Payment confirmed. Your order #"+data.order_number+" has been placed.");setBusy(false);router.push("/account");
    }catch(err){setError(err instanceof Error?err.message:"Unable to verify your payment.");setBusy(false)}
   }};
   const razorpay=new window.Razorpay(options);razorpay.open();
  }catch(err){setError(err instanceof Error?err.message:"Checkout failed. Please try again.");setBusy(false)}
 }
 return <main className="cartPage"><Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" onLoad={()=>setScriptReady(true)} onError={()=>setError("Payment window could not be loaded.")}/><header className="cartPageHeader"><Link href="/" className="cartWordmark"><span>gm✳</span> getmymerch.</Link><span><LockKeyhole size={13}/> SECURE CHECKOUT</span></header><div className="cartPageWrap"><Link href="/" className="cartBack"><ArrowLeft size={14}/> Continue shopping</Link><div className="cartPageTitle"><div><div className="cartKicker">YOUR SELECTION</div><h1>Your bag.</h1><p>{items.length} customised item{items.length===1?"":"s"} ready for checkout.</p></div><div className="cartShield"><ShieldCheck/></div></div>
 <div className="cartLayout"><section className="cartListPanel"><h2>Order summary <span>{items.length} line{items.length===1?"":"s"}</span></h2>{!loaded?<p className="cartEmpty">Loading your bag…</p>:items.length===0?<div className="cartEmpty"><ShoppingBag size={32}/><b>Your bag is empty.</b><p>Go find something worth making your own.</p><Link href="/" className="cartShopBtn">Explore the collection <ArrowRight size={14}/></Link></div>:items.map(item=><article className="checkoutItem" key={item.design_id}><img src={item.image} alt={item.name}/><div className="checkoutItemBody"><b>{item.name}</b><small>{item.variant_name}</small><span className="savedDesignBadge">Custom design saved</span><small className="cartTierPrice">₹{unitPrice(item).toLocaleString("en-IN")} / piece at {item.quantity} pcs</small><div className="checkoutQty"><button onClick={()=>change(item.design_id,-1)}><Minus size={12}/></button><span>{item.quantity}</span><button onClick={()=>change(item.design_id,1)}><Plus size={12}/></button><button className="checkoutRemove" onClick={()=>remove(item.design_id)}><Trash2 size={12}/> Remove</button></div></div><strong>₹{(unitPrice(item)*item.quantity).toLocaleString("en-IN")}</strong></article>)}<div className="cartShippingHint"><Truck size={17}/><span>Shipping and applicable taxes will be calculated when your store configuration is active.</span></div></section>
 <section className="checkoutPanel"><div className="checkoutPanelHead"><h2>Delivery details</h2><p>Where should we send your merch?</p></div><form onSubmit={checkout}><label>Full name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="Recipient name"/></label><div className="checkoutTwo"><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/></label><label>Phone number<input required value={phone} onChange={e=>setPhone(e.target.value)} inputMode="tel" minLength={10} maxLength={15} placeholder="+91"/></label></div><label>Address<input required value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address" placeholder="House number, street and locality"/></label><div className="checkoutTwo"><label>City<input required value={city} onChange={e=>setCity(e.target.value)} autoComplete="address-level2"/></label><label>State<input required value={state} onChange={e=>setState(e.target.value)} autoComplete="address-level1"/></label></div><label>PIN code<input required value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" minLength={6} maxLength={6} autoComplete="postal-code" placeholder="6-digit PIN"/></label><label>Order note (optional)<textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={500} placeholder="Anything we should know?"/></label><div className="couponBox"><label>Discount code<input value={couponInput} onChange={e=>setCouponInput(e.target.value.toUpperCase())} placeholder="Enter promo code" disabled={couponBusy}/></label>{couponInfo?<button type="button" className="couponRemove" onClick={()=>{setCouponInfo(null);setCouponInput("");setCouponMessage("Discount removed.")}}>Remove</button>:<button type="button" className="couponApply" onClick={()=>void applyCoupon()} disabled={couponBusy||!couponInput.trim()}>{couponBusy?"Checking…":"Apply"}</button>}</div>{couponMessage&&<p className={couponInfo?"couponSuccess":"couponError"}>{couponMessage}</p>}<div className="checkoutTotals"><div><span>Subtotal</span><b>₹{subtotal.toLocaleString("en-IN",{maximumFractionDigits:2})}</b></div>{couponDiscountPaise>0&&<div className="couponDiscountLine"><span>Discount · {couponInfo?.code}</span><b>−₹{(couponDiscountPaise/100).toLocaleString("en-IN",{maximumFractionDigits:2})}</b></div>}<div><span>Shipping</span><b>{shippingEstimate===0?"FREE":"₹"+(shippingEstimate/100).toLocaleString("en-IN",{maximumFractionDigits:2})}</b></div><div><span>GST {pricing.gst_percent>0?"("+pricing.gst_percent+"%)":""}</span><b>{pricing.prices_include_tax?"Included · ":""}₹{(taxEstimate/100).toLocaleString("en-IN",{maximumFractionDigits:2})}</b></div><div className="checkoutTotalEstimate"><span>Estimated total</span><b>₹{(totalEstimatePaise/100).toLocaleString("en-IN",{maximumFractionDigits:2})}</b></div><small>Bulk pricing, discounts, shipping and GST are revalidated on the server before payment.</small></div>{error&&<div className="checkoutError">{error}</div>}{success&&<div className="checkoutSuccess">{success}</div>}<button className="checkoutPay" disabled={busy||!items.length||!scriptReady}>{busy?"Preparing secure payment…":"Continue to secure payment"} <ArrowRight size={15}/></button><div className="checkoutFoot"><LockKeyhole size={12}/> Payment details are handled securely by Razorpay. We do not store card details.</div></form></section></div></div></main>
}
