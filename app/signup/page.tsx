"use client";
import { Suspense, useEffect, useState } from "react"; import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore, recordEvent, uid, PRODUCTION } from "@/components/store";
import { referralCodeFor } from "@/lib/owner";
import { signUp, authErrorFromHash } from "@/lib/supabase";
import { GoogleButton } from "@/components/personalisation";
import { PasswordField } from "@/components/ui";
import { safeNext, loginHref, withNext } from "@/lib/gate";
function Inner(){
  const {s,set,refresh}=useStore(); const router=useRouter(); const q=useSearchParams();
  const ref=(q.get("ref")||"").trim().toUpperCase();
  const next=safeNext(q.get("next"));
  const referrer=ref ? s.students.find(st=>st.referralCode.toUpperCase()===ref) : undefined;
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [pw,setPw]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  const [confirmSent,setConfirmSent]=useState(false);
  useEffect(()=>{ const m=authErrorFromHash();
    if(m) setError("Google sign-in did not finish: "+m); },[]);
  const submit=async(e:React.FormEvent)=>{ e.preventDefault();
    if(!name.trim()){setError("Please enter your name.");return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setError("Enter a valid email address, e.g. you@example.com.");return;}
    if(pw.length<6){setError("Your password needs at least 6 characters.");return;}
    setError("");
    if(PRODUCTION){
      setBusy(true);
      try{
        const session=await signUp(email.trim(),pw,
          { name:name.trim(), referred_by:ref });
        if(!session){ setConfirmSent(true); return; }
        await refresh();
        fetch("/api/highlevel/sync",{method:"POST",
          headers:{"Content-Type":"application/json",
            Authorization:`Bearer ${session.access_token}`},
          body:JSON.stringify({name:name.trim(),email:email.trim(),tag:"free-student"})}).catch(()=>{});
        router.push(withNext("/onboarding",next));
      }catch(err:any){
        setError(/already|registered|exists/i.test(err.message||"")
          ? "An account with this email already exists. Log in instead."
          : (err.message||"Could not create your account. Check your connection and try again."));
      }finally{ setBusy(false); }
      return;
    }
    const today=new Date().toISOString().slice(0,10);
    const myCode=referralCodeFor(email);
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
    router.push(withNext("/onboarding",next)); };
  if(confirmSent) return <section><div className="wrap form auth-form">
    <h1>Check your email</h1>
    <p className="lead">We sent a confirmation link to <strong>{email}</strong>.
      Tap it to activate your free account, then log in.</p>
    <p className="small muted">No email after a few minutes? Check spam/promotions.</p>
    <p><Link className="btn" href={loginHref(next)}>Go to log in</Link></p>
  </div></section>;
  return <section><div className="wrap form auth-form">
    <h1>Create your free account</h1>
    <p>Watch all 9 lessons free. No card needed.</p>
    <GoogleButton label="Sign up with Google" next={next}/>
    {ref && <p className="form-status" role="status">
      {referrer
        ? <>You were invited by <strong>{referrer.name.replace("Example Student — ","")}</strong>. Welcome!</>
        : <>You arrived through a referral link. Welcome!</>}</p>}
    <form noValidate onSubmit={submit}>
      <label htmlFor="name">Your name</label>
      <input id="name" required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/>
      <label htmlFor="email">Email address</label>
      <input id="email" type="email" inputMode="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/>
      <PasswordField id="pw" label="Password" value={pw} onChange={setPw} autoComplete="new-password" describedBy="pw-hint" minLength={6}/>
      <p className="field-hint" id="pw-hint">At least 6 characters. A password manager can fill this for you.</p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn" type="submit" style={{width:"100%"}} disabled={busy} aria-busy={busy}>
        {busy?"Creating your account…":"Create free account"}</button>
    </form>
    {!PRODUCTION && <p className="small muted">Demo preview: this account is saved on this device only. Live accounts use secure email login.</p>}
    <p>Already have an account? <Link href={loginHref(next)}>Log in</Link></p>
  </div></section>;
}
export default function Signup(){ return <Suspense><Inner/></Suspense>; }
