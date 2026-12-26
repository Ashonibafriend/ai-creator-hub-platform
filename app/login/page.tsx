"use client";
import { Suspense, useEffect, useState } from "react"; import Link from "next/link"; import { useRouter, useSearchParams } from "next/navigation";
import { useStore, PRODUCTION } from "@/components/store";
import { referralCodeFor } from "@/lib/owner";
import { PasswordField } from "@/components/ui";
import { signIn, authErrorFromHash } from "@/lib/supabase";
import { GoogleButton } from "@/components/personalisation";
import { safeNext, signupHref, withNext } from "@/lib/gate";
function Inner(){
  const {s,set,refresh}=useStore(); const router=useRouter(); const q=useSearchParams();
  const next=safeNext(q.get("next"));
  const [email,setEmail]=useState(""); const [pw,setPw]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  useEffect(()=>{ const m=authErrorFromHash();
    if(m) setError("Google sign-in did not finish: "+m); },[]);
  const goDemo=(name:string,em:string,role:"student"|"admin")=>{
    set(x=>({...x,user:{...(x.user?.email===em?x.user:{}),name:x.user?.email===em?x.user.name:name,email:em,role},
      referralCode:role==="student"?(x.referralCode||referralCodeFor(em)):x.referralCode}));
    const needsOnboarding = role==="student" && !s.onboarding;
    router.push(role==="admin"?"/admin"
      : needsOnboarding?withNext("/onboarding",next)
      : next||"/dashboard"); };
  const submit=async(e:React.FormEvent)=>{ e.preventDefault();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setError("Enter a valid email address, e.g. you@example.com.");return;}
    if(!pw){setError("Enter your password.");return;}
    setError("");
    if(!PRODUCTION){ goDemo(email.split("@")[0]||"Student",email,"student"); return; }
    setBusy(true);
    try{
      const session=await signIn(email.trim(),pw);
      await refresh();
      // HighLevel free-student tag (idempotent upsert; also covers
      // students whose signup needed email confirmation first).
      fetch("/api/highlevel/sync",{method:"POST",
        headers:{"Content-Type":"application/json",
          Authorization:`Bearer ${session.access_token}`},
        body:JSON.stringify({email:email.trim(),tag:"free-student"})}).catch(()=>{});
      router.push(withNext("/dashboard",next)); // dashboard forwards to next, via onboarding/admin as needed
    }catch(err:any){
      setError(/invalid|credentials/i.test(err.message||"")
        ? "That email and password do not match an account. Check them, or reset your password below."
        : (err.message||"Could not log in. Check your connection and try again."));
    }finally{ setBusy(false); } };
  return <section><div className="wrap form auth-form">
    <h1>Welcome back</h1><p>Log in to continue your lessons.</p>
    <GoogleButton next={next}/>
    <form noValidate onSubmit={submit}>
      <label htmlFor="email">Email address</label>
      <input id="email" type="email" inputMode="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" aria-invalid={!!error} aria-describedby={error?"login-error":undefined}/>
      <PasswordField id="pw" label="Password" value={pw} onChange={setPw} autoComplete="current-password"/>
      {error && <p className="field-error" id="login-error" role="alert">{error}</p>}
      <button className="btn" type="submit" style={{width:"100%"}} disabled={busy} aria-busy={busy}>
        {busy?"Logging in…":"Log in"}</button>
    </form>
    <p><Link href="/forgot-password">Forgot your password?</Link></p>
    {!PRODUCTION && <div className="card"><h3>Demo preview shortcuts</h3>
      <p className="small muted">For checking the platform before live accounts are connected:</p>
      <p><button className="btn ghost small" onClick={()=>goDemo("Demo Student","student@demo.local","student")}>Continue as demo student</button>{" "}
      <button className="btn ghost small" onClick={()=>goDemo("Sam (Admin)","sam@demo.local","admin")}>Continue as demo admin</button></p></div>}
    <p>New here? <Link href={signupHref(next)}>Create a free account</Link></p>
  </div></section>;
}
export default function Login(){ return <Suspense><Inner/></Suspense>; }
