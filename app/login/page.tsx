"use client";
import { useState } from "react"; import Link from "next/link"; import { useRouter } from "next/navigation";
import { useStore } from "@/components/store";
import { referralCodeFor } from "@/lib/owner";
export default function Login(){
  const {s,set}=useStore(); const router=useRouter();
  const [email,setEmail]=useState(""); const [pw,setPw]=useState(""); const [error,setError]=useState("");
  const go=(name:string,em:string,role:"student"|"admin")=>{
    set(x=>({...x,user:{name:x.user?.email===em?x.user.name:name,email:em,role},
      referralCode:role==="student"?(x.referralCode||referralCodeFor(em)):x.referralCode}));
    // First login: 60-second onboarding before the dashboard (skippable).
    const needsOnboarding = role==="student" && !s.onboarding;
    router.push(role==="admin"?"/admin":needsOnboarding?"/onboarding":"/dashboard"); };
  return <section><div className="wrap form">
    <h1>Welcome back</h1><p>Log in to continue your lessons.</p>
    <form noValidate onSubmit={e=>{e.preventDefault();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setError("Enter a valid email address, e.g. you@example.com.");return;}
      if(!pw){setError("Enter your password.");return;}
      setError(""); go(email.split("@")[0]||"Student",email,"student");}}>
      <label htmlFor="email">Email address</label>
      <input id="email" type="email" inputMode="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" aria-invalid={!!error} aria-describedby={error?"login-error":undefined}/>
      <label htmlFor="pw">Password</label>
      <input id="pw" type="password" required value={pw} onChange={e=>setPw(e.target.value)} autoComplete="current-password"/>
      {error && <p className="field-error" id="login-error" role="alert">{error}</p>}
      <button className="btn" type="submit" style={{width:"100%"}}>Log in</button>
    </form>
    <p><Link href="/forgot-password">Forgot your password?</Link></p>
    <div className="card"><h3>Demo preview shortcuts</h3>
      <p className="small muted">For checking the platform before live accounts are connected:</p>
      <p><button className="btn ghost small" onClick={()=>go("Demo Student","student@demo.local","student")}>Continue as demo student</button>{" "}
      <button className="btn ghost small" onClick={()=>go("Sam (Admin)","sam@demo.local","admin")}>Continue as demo admin</button></p></div>
    <p>New here? <Link href="/signup">Create a free account</Link></p>
  </div></section>;
}
