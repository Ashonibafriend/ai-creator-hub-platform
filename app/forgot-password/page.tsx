"use client";
import { useState } from "react"; import Link from "next/link";
import { PRODUCTION } from "@/components/store";
import { recoverPassword } from "@/lib/supabase";
export default function Forgot(){
  const [email,setEmail]=useState(""); const [sent,setSent]=useState(false);
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  return <section><div className="wrap form auth-form">
    <h1>Reset your password</h1>
    {sent ? <><p className="lead">If an account exists for <strong>{email}</strong>, a reset link is on its way.
      Check your inbox and spam folder.</p>
      {!PRODUCTION && <p className="small muted">Demo preview: no email was actually sent.
      Live reset emails are sent automatically by the system email service.</p>}</>
    : <form noValidate onSubmit={async e=>{e.preventDefault();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setError("Enter a valid email address, e.g. you@example.com.");return;}
      setError(""); setBusy(true);
      try{ if(PRODUCTION) await recoverPassword(email.trim()); setSent(true); }
      catch{ setSent(true); } // never reveal whether the account exists
      finally{ setBusy(false); }}}>
      <p>Enter the email you signed up with and we will send you a reset link.</p>
      <label htmlFor="email">Email address</label>
      <input id="email" type="email" inputMode="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn" type="submit" style={{width:"100%"}} disabled={busy} aria-busy={busy}>
        {busy?"Sending…":"Send reset link"}</button></form>}
    <p><Link href="/login">Back to log in</Link></p>
  </div></section>;
}
