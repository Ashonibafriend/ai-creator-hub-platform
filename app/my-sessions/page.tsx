"use client";
import { useState } from "react"; import Link from "next/link";
import { useStore, uid, PRODUCTION } from "@/components/store";
import { NeedLogin } from "@/components/ui";
export default function MySessions(){
  const {s,set}=useStore(); const [date,setDate]=useState(""); const [note,setNote]=useState(""); const [error,setError]=useState(""); const [sent,setSent]=useState(false);
  if(!s.user) return <NeedLogin what="see your sessions"/>;
  if(!s.access.private) return <section><div className="wrap">
    <h1>My sessions</h1>
    <p className="lead">Private 1-on-1 sessions with Sam will appear here after you book.</p>
    <p><Link className="btn" href="/private">See private lessons</Link></p></div></section>;
  return <section><div className="wrap">
    <h1>My sessions</h1><p className="lead">Private lesson access is active. Choose a time that works for you.</p>
    <form className="card form" style={{margin:0}} noValidate onSubmit={e=>{e.preventDefault();
      if(!date){setError("Please choose a date and time for your session.");return;}
      setError(""); setSent(true);
      set(x=>({...x,bookings:[{id:uid(),type:"private",date,note,status:"Requested"},...x.bookings]})); setDate(""); setNote("");}}>
      <h3>Request a session time</h3>
      <label htmlFor="when">Preferred date and time</label>
      <input id="when" type="datetime-local" required value={date} onChange={e=>setDate(e.target.value)}/>
      <label htmlFor="note">What do you want to work on?</label>
      <textarea id="note" rows={3} value={note} onChange={e=>setNote(e.target.value)}
        placeholder="e.g. My short drama character keeps changing face"/>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="btn" type="submit">Request this time</button>
      {sent && <p className="form-status" role="status">Request sent. It appears under Your requests below.</p>}
      {!PRODUCTION && <p className="small muted">Demo preview: requests are saved on this device. Live bookings sync to Sam&apos;s calendar/CRM.</p>}
    </form>
    <h2 style={{marginTop:32}}>Your requests</h2>
    {s.bookings.length===0 ? <div className="empty"><p><strong>No session requests yet.</strong></p><p>Choose a time above and Sam will confirm.</p></div>
      : <table><thead><tr><th>When</th><th>Focus</th><th>Status</th></tr></thead><tbody>
        {s.bookings.map(b=><tr key={b.id}><td>{new Date(b.date).toLocaleString("en-NG")}</td><td>{b.note||"—"}</td><td>{b.status}</td></tr>)}
        </tbody></table>}
  </div></section>;
}
