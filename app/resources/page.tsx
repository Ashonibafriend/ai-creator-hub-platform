"use client";
// Central resources page (Sam, 2026-12-31): all 9 lessons as cards;
// tapping a card opens that lesson's dedicated resources page.
import Link from "next/link";
import { useStore } from "@/components/store";
import { publishedLessons } from "@/lib/lessons";
import { LockedBox, NeedLogin, SkeletonPage } from "@/components/ui";
import { IconCheck, IconChevronRight, IconLock } from "@/components/icons";
export default function Resources(){
  const {s,ready}=useStore();
  if(!ready) return <SkeletonPage label="Loading resources…"/>;
  if(!s.user) return <NeedLogin what="see the resources library"/>;
  const paid=s.access.resources || s.user.role==="admin";
  return <section><div className="wrap">
    <h1>Resources</h1>
    <p className="lead">{paid
      ? <><span className="status-ok"><IconCheck size={18}/> Unlocked.</span> Pick a lesson to open its prompt pack, checklist and guides.</>
      : `Prompt packs and guides for all ${publishedLessons(s.lessons).length} lessons. Pick a lesson to see what's inside.`}</p>
    <div className="grid">{publishedLessons(s.lessons).map(l=>{
      const count=(paid?s.resources:s.resourceCatalog).filter(r=>r.lessonSlug===l.slug).length;
      return <article className="card resource-lesson-card" key={l.slug}>
        <Link className="resource-lesson-link" href={`/resources/${l.slug}`}
          aria-label={`Open resources for Lesson ${l.n}: ${l.title}`}>
          <img src={l.image} alt="" loading="lazy"/>
          <span className="resource-lesson-body">
            <span className="lesson-eyebrow">Lesson {l.n}</span>
            <span className="resource-lesson-title">{l.title}</span>
            <span className="muted">{count?`${count} resource${count===1?"":"s"} — prompt pack, checklist and guides`
              :"Prompt pack + step-by-step checklist"}</span>
            <span className="resource-row-meta">
              {paid
                ? <span className="free-pill done"><IconCheck size={13}/> Unlocked</span>
                : <span className="badge lock"><IconLock size={13}/> Locked</span>}
              <span className="resource-lesson-cta">Open resources <IconChevronRight size={17}/></span>
            </span>
          </span>
        </Link>
      </article>;})}
    </div>
    {!paid && <div style={{marginTop:24}}><LockedBox title="Unlock all resources + the community">
      <p>One unlock opens every lesson's prompt pack and guides, plus assignments with feedback and the student community.</p></LockedBox></div>}
  </div></section>;
}
