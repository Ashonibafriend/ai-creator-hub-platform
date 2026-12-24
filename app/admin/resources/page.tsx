"use client";
import { useState } from "react";
import { useStore, uid, PRODUCTION } from "@/components/store";
import { AdminShell } from "@/components/admin";
export default function AdminResources(){
  const {s,set}=useStore();
  const [lessonSlug,setLessonSlug]=useState(s.lessons[0]?.slug||"");
  const [kind,setKind]=useState<"Prompt pack"|"Guide">("Prompt pack");
  const [title,setTitle]=useState(""); const [body,setBody]=useState(""); const [msg,setMsg]=useState("");
  const update=(id:string,patch:object)=>set(x=>({...x,resources:x.resources.map(r=>r.id===id?{...r,...patch,example:false}:r)}));
  return <AdminShell title="Resources">
    <p className="lead">{PRODUCTION ? "These are the paid prompts and guides students unlock. Add yours below — students see them immediately." : "These are the paid prompts and guides. Replace the example content with your real prompts before launch."}</p>
    <form className="card" onSubmit={e=>{e.preventDefault(); if(!title.trim())return;
      set(x=>({...x,resources:[...x.resources,{id:uid(),lessonSlug,kind,title,body}]})); setTitle(""); setBody(""); setMsg("Resource added below.");}}>
      <h3>Add a resource</h3>
      <label htmlFor="lesson">Lesson</label>
      <select id="lesson" value={lessonSlug} onChange={e=>setLessonSlug(e.target.value)}>
        {s.lessons.map(l=><option key={l.slug} value={l.slug}>Lesson {l.n}: {l.title}</option>)}</select>
      <label htmlFor="kind">Type</label>
      <select id="kind" value={kind} onChange={e=>setKind(e.target.value as any)}>
        <option>Prompt pack</option><option>Guide</option></select>
      <label htmlFor="rtitle">Title</label>
      <input id="rtitle" required value={title} onChange={e=>setTitle(e.target.value)}/>
      <label htmlFor="rbody">Content (prompts / guide text)</label>
      <textarea id="rbody" rows={5} value={body} onChange={e=>setBody(e.target.value)}/>
      <button className="btn" type="submit">Add resource</button>
      {msg && <p className="form-status" role="status">{msg}</p>}
    </form>
    {s.lessons.map(l=><div key={l.slug} style={{marginTop:28}}>
      <h2>Lesson {l.n}: {l.title}</h2>
      {s.resources.filter(r=>r.lessonSlug===l.slug).map(r=><div className="card" key={r.id} style={{marginBottom:14}}>
        <span className="badge">{r.kind}</span>{r.example && <> <span className="badge lock">Example — replace me</span></>}
        <label htmlFor={`t-${r.id}`}>Title</label>
        <input id={`t-${r.id}`} value={r.title} onChange={e=>update(r.id,{title:e.target.value})}/>
        <label htmlFor={`b-${r.id}`}>Content</label>
        <textarea id={`b-${r.id}`} rows={6} value={r.body} onChange={e=>update(r.id,{body:e.target.value})}/>
        <button className="btn ghost small" onClick={()=>set(x=>({...x,resources:x.resources.filter(y=>y.id!==r.id)}))}>Delete</button>
      </div>)}
    </div>)}
  </AdminShell>;
}
