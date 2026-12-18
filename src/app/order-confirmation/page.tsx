import Link from "next/link";
import { CheckCircle2, Package, ArrowRight, ShoppingBag } from "lucide-react";

export default async function OrderConfirmationPage({searchParams}:{searchParams:Promise<{order?:string}>}){
 const {order}=await searchParams;
 const orderNumber=typeof order==="string"&&order.trim().length>0?order.trim().slice(0,80):null;
 return <main className="orderConfirmationPage">
  <header className="orderConfirmationHeader"><Link href="/" className="authBrand"><span>gm✳</span> getmymerch.</Link></header>
  <section className="orderConfirmationCard" aria-labelledby="order-confirmation-title">
   <div className="orderConfirmationIcon"><CheckCircle2 size={34}/></div>
   <div className="authEyebrow">PAYMENT CONFIRMED</div>
   <h1 id="order-confirmation-title">Good things are<br/><em>on their way.</em></h1>
   <p className="orderConfirmationLead">Your order is placed. We’ll take it from here and keep you updated as your merchandise moves through production and delivery.</p>
   {orderNumber&&<div className="orderConfirmationNumber"><span>ORDER NUMBER</span><strong>#{orderNumber}</strong></div>}
   <div className="orderConfirmationSteps"><div><Package size={17}/><span><b>What happens next?</b><small>We’ll review your order and prepare your custom merchandise.</small></span></div><div><ShoppingBag size={17}/><span><b>Keep track of it</b><small>Find order status and shipment tracking in your account.</small></span></div></div>
   <div className="orderConfirmationActions"><Link className="primaryBtn" href="/account">View my orders <ArrowRight size={15}/></Link><Link className="textBtn" href="/">Continue shopping <ArrowRight size={15}/></Link></div>
  </section>
 </main>;
}
