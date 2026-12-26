"use client";
// Landing page for the password-reset email link (tokens arrive in the
// URL hash; the store picks the session up on load).
import { useState } from "react"; import Link from "next/link"; import { useRouter } from "next/navigation";
import { useStore } from "@/components/store";
import { updatePassword } from "@/lib/supabase";
import { PasswordField } from "@/components/ui";
export default function ResetPassword(){
  const {s,ready,refresh}=useStore(); const router=useRouter();
  const [pw,setPw]=useState(""); const [pw2,setPw2]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  if(ready && !s.user) return <section><div className="wrap form auth-form">
    <h1>Reset link expired</h1>
    <p className="lead">This password-reset link is no longer valid. Request a fresh one.</p>
    <p><Link className="btn" href="/forgot-password">Send a new reset link</Link></p>
  </div></section>;
  return <section><div className="wrap form auth-form">
    <h1>Choose a new password</h1>
    <form noValidate onSubmit={async e=>{e.preventDefault();
      if(pw.length<6){setError("Your password needs at least 6 characters.");return;}
      if(pw!==pw2){setError("The two passwords do not match.");return;}
      setError(""); setBusy(true);
      try{ await updatePassword(pw); await refresh(); router.push("/dashboard"); }
      catch(err:any){ setError(err.message||"Could not update your password."); }
      finally{ setBusy(false); }}}>
      <PasswordField id="pw" label="New password" value={pw} onChange={setPw} autoComplete="new-password" minLength={6}/>
      <PasswordField id="pw2" label="Repeat new password" value={pw2} onChange={setPw2} autoComplete="new-password" minLength={6}/>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn" type="submit" style={{width:"100%"}} disabled={busy} aria-busy={busy}>
        {busy?"Saving…":"Save new password"}</button>
    </form>
  </div></section>;
}
