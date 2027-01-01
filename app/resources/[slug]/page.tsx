"use client";
// Dedicated resources page for one lesson (Sam, 2026-12-31).
// Access rules unchanged: signed-in only; free students see locked
// titles + the ₦1,500 unlock and never receive resource bodies
// (enforced upstream by RLS/catalog); paid/admin see full contents
// with copy + download.
import { use } from "react"; import Link from "next/link";
import { useStore } from "@/components/store";
import { publishedLessons, sortedLessons } from "@/lib/lessons";
import { BuyButton, CopyButton, NeedLogin, SkeletonPage } from "@/components/ui";
import { naira } from "@/lib/config";
import { IconCheck, IconDownload, IconLock } from "@/components/icons";

function downloadText(title:string, body:string){
  const url=URL.createObjectURL(new Blob([body],{type:"text/plain;charset=utf-8"}));
  const a=document.createElement("a");
  a.href=url; a.download=`${title.replace(/[^\w\- ]+/g,"").trim()||"resource"}.txt`;
  a.click(); setTimeout(()=>URL.revokeObjectURL(url),4000);
}

export default function LessonResources({params}:{params:Promise<{slug:string}>}){
  const {slug}=use(params); const {s,ready}=useStore();
  if(!ready) return <SkeletonPage label="Loading resources…"/>;
  if(!s.user) return <NeedLogin what="see this lesson's resources"/>;
  const visibleLessons=s.user.role==="admin"?sortedLessons(s.lessons):publishedLessons(s.lessons);
  const lesson=visibleLessons.find(l=>l.slug===slug);
  if(!lesson) return <section><div className="wrap"><h1>Lesson not found</h1>
    <p><Link href="/resources">See resources for all lessons</Link></p></div></section>;
  const paid=s.access.resources || s.user.role==="admin";
  const resources=s.resources.filter(r=>r.lessonSlug===slug);
  const catalog=s.resourceCatalog.filter(r=>r.lessonSlug===slug);
  const lockedTitles=catalog.length?catalog:[
    {id:"pp",kind:"Prompt pack",title:`Lesson ${lesson.n} prompt pack`},
    {id:"cl",kind:"Guide",title:`Lesson ${lesson.n} step-by-step checklist`}];
  const lessonIdx=visibleLessons.findIndex(l=>l.slug===slug);
  const prev=visibleLessons[lessonIdx-1];
  const next=visibleLessons[lessonIdx+1];
  return <section><div className="wrap">
    <p className="lesson-eyebrow-row">
      <Link href="/resources">← All resources</Link>
      <span aria-hidden="true">·</span><span>Lesson {lesson.n} of {publishedLessons(s.lessons).length}</span>
      {paid
        ? <span className="free-pill done"><IconCheck size={13}/> Unlocked</span>
        : <span className="badge lock"><IconLock size={13}/> Paid</span>}
    </p>
    <h1>Lesson {lesson.n} resources</h1>
    <p className="lead">{lesson.title} — the copy-and-paste prompts and
      checklist for this lesson. <Link href={`/learn/${slug}`}>Open the lesson →</Link></p>
    {paid ? (resources.length
      ? <div className="grid">{resources.map(r=>
          <div className="card" key={r.id}>
            <span className="badge">{r.kind}</span>
            {r.example && <> <span className="badge lock">Example content</span></>}
            <h3>{r.title}</h3>
            <pre className="resource-body">{r.body}</pre>
            <p className="resource-actions">
              <CopyButton text={r.body} label={r.kind==="Prompt pack"?"Copy prompt":"Copy checklist"}/>
              <button type="button" className="btn ghost small"
                onClick={()=>downloadText(r.title,r.body)}>
                <IconDownload size={15}/> Download</button>
            </p>
          </div>)}
        </div>
      : <div className="card"><h3>Coming soon</h3>
          <p className="muted" style={{margin:0}}>Resources for this lesson are being
            prepared — your unlock already covers them, they will appear here.</p></div>)
    : <>
      <ul className="resource-row-list">
        {lockedTitles.map(r=><li key={r.id}>
          <div className="resource-row resource-row-static">
            <span className="resource-row-main">
              <span className="resource-row-title"><IconLock size={16}/> {r.title}</span>
              <span className="resource-row-meta"><span className="badge lock">{r.kind}</span></span>
            </span>
          </div>
        </li>)}
      </ul>
      <p className="muted">These are part of Resources + Community. Unlock once
        for {naira(s.settings.prices.resources)} and every lesson's prompt packs
        and checklists open — plus assignments with feedback from Sam and the
        student community. The lesson itself stays free.</p>
      <p><BuyButton product="resources"
        label={`Unlock with Resources + Community — ${naira(s.settings.prices.resources)}`}/></p>
    </>}
    <nav className="prev-next lesson-prev-next" aria-label="Lesson resources navigation">
      {prev ? <Link className="btn ghost small" href={`/resources/${prev.slug}`}>← Lesson {prev.n} resources</Link> : <span/>}
      {next ? <Link className="btn ghost small" href={`/resources/${next.slug}`}>Lesson {next.n} resources →</Link>
            : <Link className="btn ghost small" href="/resources">All resources →</Link>}
    </nav>
  </div></section>;
}
