"use client";
import Link from "next/link";
import { useStore } from "@/components/store";
import { CopyButton, LockedBox, NeedLogin, SkeletonPage } from "@/components/ui";
import { IconCheck, IconLock } from "@/components/icons";
export default function Resources(){
  const {s,ready}=useStore();
  if(!ready) return <SkeletonPage label="Loading resources…"/>;
  if(!s.user) return <NeedLogin what="see the resources library"/>;
  if(!s.access.resources && s.user.role!=="admin") return <section><div className="wrap">
    <h1>Resources library</h1>
    <p className="lead">Prompt packs and guides for all 9 lessons, in one place.</p>
    <div className="grid">{s.lessons.map(l=><div className="card" key={l.slug}>
      <span className="badge lock"><IconLock size={13}/> Locked</span><h3>{l.title}</h3>
      <p className="muted">Prompt pack + step-by-step checklist</p></div>)}</div>
    <div style={{marginTop:24}}><LockedBox title="Unlock all resources + the community">
      <p>One unlock opens every prompt pack and guide, plus the student community.</p></LockedBox></div>
  </div></section>;
  return <section><div className="wrap">
    <h1>Resources library</h1><p className="lead"><span className="status-ok"><IconCheck size={18}/> Unlocked.</span> Copy what you need, lesson by lesson.</p>
    {s.lessons.map(l=><div key={l.slug} className="resource-group" style={{marginBottom:28}}>
      <h2>Lesson {l.n}: {l.title}</h2>
      <div className="grid">{s.resources.filter(r=>r.lessonSlug===l.slug).map(r=>
        <div className="card" key={r.id}><span className="badge">{r.kind}</span>
          {r.example && <> <span className="badge lock">Example content</span></>}
          <h3>{r.title}</h3><pre>{r.body}</pre>
          <CopyButton text={r.body}/></div>)}
      </div><p className="small"><Link href={`/learn/${l.slug}`}>Open the lesson →</Link></p></div>)}
  </div></section>;
}
