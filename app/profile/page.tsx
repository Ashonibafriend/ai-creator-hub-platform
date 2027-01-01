"use client";
import { useState } from "react";
import { useStore, PRODUCTION } from "@/components/store";
import { publishedLessons } from "@/lib/lessons";
import { NeedLogin } from "@/components/ui";
import { useRouter } from "next/navigation";
import { signOut } from "@/lib/supabase";
import { GOALS, LEVELS, WEEKLY_TIME } from "@/lib/features";
import { ReferralCard } from "@/components/owner";
import { AppearanceSettings, Avatar } from "@/components/personalisation";
export default function Profile(){
  const {s,set}=useStore(); const router=useRouter(); const [name,setName]=useState(""); const [saved,setSaved]=useState(false);
  if(!s.user) return <NeedLogin what="see your profile"/>;
  return <section><div className="wrap profile-page">
    <h1>Your profile</h1>
    <div className="profile-grid"><div className="profile-col">
    <div className="profile-head"><Avatar name={s.user.name} src={s.user.avatarUrl} size="xl"/>
      <div><strong>{s.user.name}</strong><br/><span className="muted">{s.user.email}</span></div></div>
    <p><strong>Name:</strong> {s.user.name}<br/><strong>Email:</strong> {s.user.email}<br/>
    <strong>Account type:</strong> {s.user.role==="admin"?"Admin":"Student"}</p>
    <p><strong>Access:</strong> Free course
      {s.access.resources && " · Resources + Community"}{s.access.cohort && " · Cohort"}{s.access.private && " · Private lessons"}</p>
    <p><strong>Progress:</strong> {publishedLessons(s.lessons).filter(l=>s.completed.includes(l.slug)).length} of {publishedLessons(s.lessons).length} lessons completed</p>
    <form onSubmit={e=>{e.preventDefault(); if(name.trim()) set(x=>({...x,user:{...x.user!,name}})); setSaved(true);}}>
      <label htmlFor="name">Change display name</label>
      <input id="name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder={s.user.name}/>
      <button className="btn" type="submit">Save changes</button>
      {saved && <p className="form-status" role="status">Saved. Your display name is updated.</p>}
    </form>
    </div><div className="profile-col">
    <AppearanceSettings/>
    <h2>Your learning path</h2>
    <p className="small muted">From your setup answers — change anytime; your dashboard path updates.</p>
    <label htmlFor="goal">Your main goal</label>
    <select id="goal" value={s.onboarding?.goal||""}
      onChange={e=>set(x=>({...x,onboarding:{goal:e.target.value,level:x.onboarding?.level||"",
        weeklyTime:x.onboarding?.weeklyTime||"",done:true,skipped:false}}))}>
      <option value="">Choose your goal…</option>
      {GOALS.map(g=><option key={g.id} value={g.id}>{g.label}</option>)}
    </select>
    <label htmlFor="level">Your level</label>
    <select id="level" value={s.onboarding?.level||""}
      onChange={e=>set(x=>({...x,onboarding:{goal:x.onboarding?.goal||"",level:e.target.value,
        weeklyTime:x.onboarding?.weeklyTime||"",done:!!x.onboarding?.goal,skipped:false}}))}>
      <option value="">Choose your level…</option>
      {LEVELS.map(l=><option key={l} value={l}>{l}</option>)}
    </select>
    <label htmlFor="weekly">Time you can give it</label>
    <select id="weekly" value={s.onboarding?.weeklyTime||""}
      onChange={e=>set(x=>({...x,onboarding:{goal:x.onboarding?.goal||"",level:x.onboarding?.level||"",
        weeklyTime:e.target.value,done:!!x.onboarding?.goal,skipped:false}}))}>
      <option value="">Choose…</option>
      {WEEKLY_TIME.map(w=><option key={w} value={w}>{w}</option>)}
    </select>
    <ReferralCard/>
    <h2>Account</h2>
    <p><button className="btn ghost" onClick={async()=>{
      if(PRODUCTION) await signOut();
      set(x=>({...x,user:null})); router.push("/");
      if(PRODUCTION) window.location.href="/"; }}>Log out</button></p>
    {!PRODUCTION && <p className="small muted">Demo preview: profile changes are saved on this device only.</p>}
    </div></div>
  </div></section>;
}
