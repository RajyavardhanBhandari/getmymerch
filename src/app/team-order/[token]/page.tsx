"use client";
import {FormEvent,useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,CheckCircle2,PackageCheck} from "lucide-react";
type Collection={title:string;token:string;quantity_limit:number;received:number;remaining:number;deadline:string|null;product:{name:string;category:string;image:string|null;variants:{name:string;size:string|null;color:string|null;available:number}[]}};
export default function PublicTeamOrder({params}:{params:Promise<{token:string}>}){
 const [token,setToken]=useState(""),[collection,setCollection]=useState<Collection|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true),[sent,setSent]=useState(false),[name,setName]=useState(""),[email,setEmail]=useState(""),[size,setSize]=useState(""),[color,setColor]=useState(""),[quantity,setQuantity]=useState("1"),[note,setNote]=useState("");
 useEffect(()=>{let alive=true;params.then(p=>{if(!alive)return;setToken(p.token);fetch("/api/team-orders/"+p.token).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error||"This collection is unavailable.");if(alive)setCollection(j.collection)}).catch(e=>{if(alive)setError(e instanceof Error?e.message:"Unable to load collection.")}).finally(()=>{if(alive)setLoading(false)})});return()=>{alive=false}},[params]);
 async function submit(e:FormEvent){e.preventDefault();setError("");try{const r=await fetch("/api/team-orders/"+token+"/responses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({full_name:name,email,size,color,quantity:Number(quantity),note})});const j=await r.json();if(!r.ok)throw new Error(j.error||"Could not submit your details.");setSent(true)}catch(e){setError(e instanceof Error?e.message:"Submission failed.")}}
 return <main className="teamPublicPage">
  <header className="b2bHeader"><Link href="/" className="cartWordmark"><span>gm✳</span> getmymerch.</Link><Link href="/" className="b2bBack"><ArrowLeft size={14}/> Store</Link></header>
  <div className="teamPublicCard">
   {loading?<p>Loading your team collection…</p>:error&&!collection?<div className="b2bError">{error}</div>:collection?(
    sent?<div className="b2bSuccess"><CheckCircle2 size={38}/><h2>You're on the list.</h2><p>Your size selection has been submitted successfully.</p></div>:<>
     <div className="authEyebrow">TEAM MERCHANDISE COLLECTION</div><h1>{collection.title}</h1><p className="teamPublicIntro">Submit your own details below. Your organiser will collect all team sizes in one place.</p>
     <div className="teamProduct"><img src={collection.product.image||"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400"} alt={collection.product.name}/><div><b>{collection.product.name}</b><small>{collection.product.category}</small><span>{collection.remaining} of {collection.quantity_limit} units remaining</span></div></div>
     <form className="teamPublicForm" onSubmit={submit}>
      <label>Your full name<input required minLength={2} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <div className="b2bGrid"><label>Size / variant<select value={size} onChange={e=>setSize(e.target.value)}><option value="">Select size</option>{collection.product.variants.map(v=><option key={v.name} value={v.name}>{v.name} · {v.available} available</option>)}</select></label><label>Colour<input value={color} onChange={e=>setColor(e.target.value)} placeholder="e.g. Black"/></label><label>Quantity<input type="number" min="1" max="20" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label></div>
      <label>Note (optional)<textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={500}/></label>
      {error&&<p className="b2bError">{error}</p>}<button className="b2bSubmit" disabled={!collection.remaining}>Submit my size <PackageCheck size={15}/></button>
     </form>
    </>
   ):null}
  </div>
 </main>
}
