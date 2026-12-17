"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { ArrowLeft, ArrowUpRight, Eye, EyeOff } from "lucide-react";

export default function LoginPage(){
 const router=useRouter();
 const [mode,setMode]=useState<"signin"|"signup">("signin"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[fullName,setFullName]=useState(""),[showPassword,setShowPassword]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");

 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{
  const supabase=createClient();
  const requestedNext=new URLSearchParams(window.location.search).get("next")||"/account";const safeNext=requestedNext.startsWith("/")&&!requestedNext.startsWith("//")?requestedNext:"/account";
  if(mode==="signin"){
   const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;router.replace(safeNext);router.refresh();
  }else{
   const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:fullName},emailRedirectTo:window.location.origin+"/auth/callback?next="+encodeURIComponent(safeNext)}});if(error)throw error;
   if(data.session){router.replace(safeNext);router.refresh()}else setMessage("Account created. Check your inbox for the confirmation link, then sign in.");
  }
 }catch(err){setMessage(err instanceof Error?err.message:"Unable to complete sign in.")}finally{setBusy(false)}}
 return <main className="authPage"><div className="authLeft"><Link href="/" className="authBrand"><span>gm✳</span> getmymerch.</Link><div className="authHero"><div className="authEyebrow">YOUR BRAND. YOUR COMMUNITY.</div><h1>Good merch.<br/><em>Good people.</em></h1><p>Keep your designs, orders and favourite products together in one place.</p></div><div className="authLeftFoot">GETMYMERCH · MADE PERSONAL</div></div><section className="authRight"><Link href="/" className="authBack"><ArrowLeft size={14}/> Back to store</Link><div className="authCard"><div className="authEyebrow">WELCOME TO GETMYMERCH</div><h2>{mode==="signin"?"Welcome back.":"Create your account."}</h2><p>{mode==="signin"?"Sign in to pick up where you left off.":"A few details and you’re ready to create."}</p><div className="authMode"><button className={mode==="signin"?"active":""} onClick={()=>{setMode("signin");setMessage("")}}>Sign in</button><button className={mode==="signup"?"active":""} onClick={()=>{setMode("signup");setMessage("")}}>Create account</button></div><form onSubmit={submit}>{mode==="signup"&&<label>Full name<input value={fullName} onChange={e=>setFullName(e.target.value)} required minLength={2} autoComplete="name" placeholder="Your name"/></label>}<label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com"/></label><label>Password<div className="passwordField"><input type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={mode==="signin"?"current-password":"new-password"} placeholder="At least 8 characters"/><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label="Toggle password visibility">{showPassword?<EyeOff size={15}/>:<Eye size={15}/>}</button></div></label><button className="authSubmit" disabled={busy}>{busy?"Please wait":mode==="signin"?"Sign in":"Create account"} <ArrowUpRight size={15}/></button></form>{message&&<div className="authMessage">{message}</div>}<div className="authFine">By continuing, you agree to our Terms of Service and Privacy Policy.</div></div></section></main>
}