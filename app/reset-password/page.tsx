"use client";
// Landing page for the password-reset email link (tokens arrive in the
// URL hash; the store picks the session up on load).
import { useState } from "react"; import Link from "next/link"; import { useRouter } from "next/navigation";
import { useStore } from "@/components/store";
import { updatePassword } from "@/lib/supabase";
export default function ResetPassword(){
  const {s,ready,refresh}=useStore(); const router=useRouter();
  const [pw,setPw]=useState(""); const [pw2,setPw2]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  if(ready && !s.user) return <section><div className="wrap form">
    <h1>Reset link expired</h1>
    <p className="lead">This password-reset link is no longer valid. Request a fresh one.</p>
    <p><Link className="btn" href="/forgot-password">Send a new reset link</Link></p>
  </div></section>;
  return <section><div className="wrap form">
    <h1>Choose a new password</h1>
    <form noValidate onSubmit={async e=>{e.preventDefault();
      if(pw.length<6){setError("Your password needs at least 6 characters.");return;}
      if(pw!==pw2){setError("The two passwords do not match.");return;}
      setError(""); setBusy(true);
      try{ await updatePassword(pw); await refresh(); router.push("/dashboard"); }
      catch(err:any){ setError(err.message||"Could not update your password."); }
      finally{ setBusy(false); }}}>
      <label htmlFor="pw">New password</label>
      <input id="pw" type="password" required minLength={6} value={pw}
        onChange={e=>setPw(e.target.value)} autoComplete="new-password"/>
      <label htmlFor="pw2">Repeat new password</label>
      <input id="pw2" type="password" required minLength={6} value={pw2}
        onChange={e=>setPw2(e.target.value)} autoComplete="new-password"/>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn" type="submit" style={{width:"100%"}} disabled={busy} aria-busy={busy}>
        {busy?"Saving…":"Save new password"}</button>
    </form>
  </div></section>;
}
