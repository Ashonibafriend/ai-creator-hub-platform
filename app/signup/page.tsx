"use client";
import { Suspense, useState } from "react"; import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, recordEvent, uid } from "@/components/store";
import { referralCodeFor } from "@/lib/owner";
function Inner(){
  const {s,set}=useStore(); const router=useRouter(); const q=useSearchParams();
  // Referral attribution: ?ref=CODE from a student's share link.
  const ref=(q.get("ref")||"").trim().toUpperCase();
  const referrer=ref ? s.students.find(st=>st.referralCode.toUpperCase()===ref) : undefined;
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [pw,setPw]=useState(""); const [error,setError]=useState("");
  const submit=(e:React.FormEvent)=>{ e.preventDefault();
    if(!name.trim()){setError("Please enter your name.");return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setError("Enter a valid email address, e.g. you@example.com.");return;}
    if(pw.length<6){setError("Your password needs at least 6 characters.");return;}
    setError("");
    const today=new Date().toISOString().slice(0,10);
    const myCode=referralCodeFor(email);
    // DEMO MODE: creates a local demo account. Production uses Supabase Auth
    // and stores referral_code / referred_by on the profile at signup.
    set(x=>recordEvent({...x,
      user:{name:name||"Student",email,role:"student"}, onboarding:null,
      referralCode:myCode, referredBy:ref,
      students: x.students.some(st=>st.email===email)
        ? x.students.map(st=>st.email===email?{...st,name,lastActive:today,
            referredBy:st.referredBy||ref,referralCode:st.referralCode||myCode}:st)
        : [...x.students,{ id:uid(), name, email, products:[], progress:0,
            goal:"", level:"", joined:today, lastActive:today,
            referralCode:myCode, referredBy:ref, purchases:[] }],
    },"signup"));
    router.push("/onboarding"); };
  return <section><div className="wrap form">
    <h1>Create your free account</h1>
    <p>Watch all 9 lessons free. No card needed.</p>
    {ref && <p className="form-status" role="status">
      {referrer
        ? <>You were invited by <strong>{referrer.name.replace("Example Student — ","")}</strong>. Welcome!</>
        : <>You arrived through a referral link. Welcome!</>}</p>}
    <form noValidate onSubmit={submit}>
      <label htmlFor="name">Your name</label>
      <input id="name" required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/>
      <label htmlFor="email">Email address</label>
      <input id="email" type="email" inputMode="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/>
      <label htmlFor="pw">Password</label>
      <input id="pw" type="password" required minLength={6} value={pw} onChange={e=>setPw(e.target.value)} autoComplete="new-password" aria-describedby="pw-hint"/>
      <p className="field-hint" id="pw-hint">At least 6 characters. A password manager can fill this for you.</p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn" type="submit" style={{width:"100%"}}>Create free account</button>
    </form>
    <p className="small muted">Demo preview: this account is saved on this device only. Live accounts use secure email login.</p>
    <p>Already have an account? <Link href="/login">Log in</Link></p>
  </div></section>;
}
export default function Signup(){ return <Suspense><Inner/></Suspense>; }
