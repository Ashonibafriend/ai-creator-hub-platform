"use client";
import { useState } from "react";
import { useStore, PRODUCTION } from "@/components/store";
import { AdminShell } from "@/components/admin";
import { VIDEO_PROVIDERS, VideoProvider, buildEmbed } from "@/lib/video";
import { IconAlert, IconCheck } from "@/components/icons";
import { lessonParts } from "@/lib/parts";
import type { LessonPart } from "@/lib/seed";
import { blankLesson, nextPosition, sortedLessons, isScheduled, formatWAT, lagosLocalToISO, isoToLagosLocal } from "@/lib/lessons";
export default function AdminLessons(){
  const {s,set}=useStore();
  const [showForm,setShowForm]=useState(false);
  const [form,setForm]=useState({title:"",subtitle:"",description:"",
    image:"",position:"",status:"draft",publishAt:""});
  const [msg,setMsg]=useState("");
  const [sched,setSched]=useState<Record<string,string>>({});
  const createLesson=(e:React.FormEvent)=>{
    e.preventDefault();
    if(!form.title.trim()){ setMsg("Give the lesson a title first."); return; }
    if(form.status==="scheduled" && !form.publishAt){
      setMsg("Pick the date and time it should drop (Nigeria time)."); return; }
    const lesson=blankLesson({title:form.title,subtitle:form.subtitle,
      description:form.description,image:form.image,
      position:parseInt(form.position,10)||undefined,
      published:form.status==="published",
      publishAt:form.status==="scheduled"?lagosLocalToISO(form.publishAt):undefined,
      id:typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():undefined},
      s.lessons);
    set(x=>({...x,lessons:sortedLessons([...x.lessons,lesson])}));
    setForm({title:"",subtitle:"",description:"",image:"",position:"",status:"draft",publishAt:""});
    setShowForm(false);
    setMsg(lesson.publishAt
      ? `Lesson ${lesson.n} “${lesson.title}” scheduled — it drops automatically on ${formatWAT(lesson.publishAt)}. Add its part videos below.`
      : `Lesson ${lesson.n} “${lesson.title}” created as ${lesson.published?"published":"a draft"}. Add its part videos below${lesson.published?"":", then tap Publish when ready"}.`);
  };
  const update=(slug:string,patch:object)=>set(x=>({...x,lessons:x.lessons.map(l=>l.slug===slug?{...l,...patch}:l)}));
  // Parts: first edit materialises the derived playlist into stored parts.
  const setParts=(slug:string,parts:LessonPart[])=>update(slug,{parts});
  const patchPart=(l:any,id:string,patch:Partial<LessonPart>)=>{
    const parts=lessonParts(l).map(p=>p.id===id?{...p,...patch}:p);
    // Editing Part 1 explicitly: stored video wins over lesson fallback.
    setParts(l.slug,parts); };
  const movePart=(l:any,idx:number,dir:number)=>{
    const parts=[...lessonParts(l)]; const j=idx+dir;
    if(j<0||j>=parts.length) return;
    [parts[idx],parts[j]]=[parts[j],parts[idx]]; setParts(l.slug,parts); };
  return <AdminShell title="Lessons">
    <p className="lead">Add each lesson video from whichever host you prefer. Paste the link or ID — the player adjusts automatically.</p>
    <p><button type="button" className="btn" aria-expanded={showForm}
      onClick={()=>setShowForm(v=>!v)}>
      {showForm?"Close form":"+ Create new lesson"}</button></p>
    {msg && <p className="form-status" role="status">{msg}</p>}
    {showForm && <form className="card" style={{marginBottom:18}} onSubmit={createLesson}>
      <h3>Create new lesson</h3>
      <p className="small muted">It starts as a draft by default — students and visitors
        cannot see it until you publish it. It gets Theory + Stage 1–6 parts you can rename.</p>
      <label htmlFor="new-lesson-title">Lesson title *</label>
      <input id="new-lesson-title" value={form.title} required
        placeholder="e.g. AI Product Photos"
        onChange={e=>setForm({...form,title:e.target.value})}/>
      <label htmlFor="new-lesson-subtitle">Subtitle</label>
      <input id="new-lesson-subtitle" value={form.subtitle}
        placeholder="Short line under the title"
        onChange={e=>setForm({...form,subtitle:e.target.value})}/>
      <label htmlFor="new-lesson-description">Description</label>
      <textarea id="new-lesson-description" value={form.description} rows={3}
        placeholder="What will students learn in this lesson?"
        onChange={e=>setForm({...form,description:e.target.value})}/>
      <label htmlFor="new-lesson-image">Image / thumbnail URL (optional)</label>
      <input id="new-lesson-image" value={form.image} inputMode="url"
        autoComplete="off" spellCheck={false}
        placeholder="Leave blank to use a default lesson image"
        onChange={e=>setForm({...form,image:e.target.value})}/>
      <label htmlFor="new-lesson-position">Lesson number</label>
      <input id="new-lesson-position" type="number" min={1} inputMode="numeric"
        value={form.position} placeholder={String(nextPosition(s.lessons))}
        onChange={e=>setForm({...form,position:e.target.value})}/>
      <p className="small muted">Leave blank for the next number ({nextPosition(s.lessons)}).
        If that number is taken, the next free number is used.</p>
      <label htmlFor="new-lesson-status">Status</label>
      <select id="new-lesson-status" value={form.status}
        onChange={e=>setForm({...form,status:e.target.value})}>
        <option value="draft">Draft — only you can see it</option>
        <option value="published">Published — students can see it now</option>
        <option value="scheduled">Scheduled — drops automatically later</option>
      </select>
      {form.status==="scheduled" && <>
        <label htmlFor="new-lesson-publish-at">Drop date &amp; time (Nigeria time)</label>
        <input id="new-lesson-publish-at" type="datetime-local" required
          value={form.publishAt}
          onChange={e=>setForm({...form,publishAt:e.target.value})}/>
        <p className="small muted">Hidden from students until then — it publishes
          itself, you don&apos;t need to come back.</p></>}
      <p style={{marginTop:14}}><button type="submit" className="btn">
        Create lesson</button></p>
    </form>}
    {sortedLessons(s.lessons).map(l=>{ const embed=buildEmbed(l.videoProvider,l.videoId); return (
      <div className="card" key={l.slug} style={{marginBottom:18}}>
        <h3>Lesson {l.n}: {l.title}{" "}
          {isScheduled(l)
            ? <span className="badge lock">Scheduled — drops {formatWAT(l.publishAt)}</span>
            : l.published===false
            ? <span className="badge lock">Draft — hidden from students</span>
            : <span className="badge"><IconCheck size={13}/> Published</span>}{" "}
          {l.videoId
          ? (embed ? <span className="badge"><IconCheck size={13}/> Video set</span> : <span className="badge lock"><IconAlert size={13}/> Link not recognised</span>)
          : <span className="badge lock">No video yet</span>}</h3>
        <div className="admin-part-actions" style={{marginBottom:10}}>
          {l.published===false
            ? <button type="button" className="btn ghost small"
                onClick={()=>{update(l.slug,{published:true,publishAt:undefined});
                  setMsg(`Lesson ${l.n} published now.`);}}>
                {isScheduled(l)?"Publish now (skip schedule)":"Publish lesson"}</button>
            : <button type="button" className="btn ghost small"
                onClick={()=>update(l.slug,{published:false,publishAt:undefined})}>
                Unpublish (make draft)</button>}
          {isScheduled(l) && <button type="button" className="btn ghost small"
            onClick={()=>{update(l.slug,{publishAt:undefined});
              setMsg(`Schedule cancelled — Lesson ${l.n} is a draft again.`);}}>
            Cancel schedule</button>}
          {l.published===false && <button type="button" className="btn ghost small"
            onClick={()=>{ if(confirm(`Delete draft Lesson ${l.n}: ${l.title}? This cannot be undone.`))
              set(x=>({...x,lessons:x.lessons.filter(y=>y.slug!==l.slug)})); }}>
            Delete draft</button>}
        </div>
        {l.published===false && <div style={{marginBottom:10}}>
          <label htmlFor={`sched-${l.slug}`}>
            {isScheduled(l)?"Reschedule drop (Nigeria time)":"Or schedule it to drop later (Nigeria time)"}</label>
          <div className="admin-part-actions">
            <input id={`sched-${l.slug}`} type="datetime-local" style={{flex:"1 1 220px"}}
              value={sched[l.slug] ?? isoToLagosLocal(l.publishAt)}
              onChange={e=>setSched({...sched,[l.slug]:e.target.value})}/>
            <button type="button" className="btn ghost small"
              onClick={()=>{ const v=sched[l.slug] ?? isoToLagosLocal(l.publishAt);
                if(!v){ setMsg("Pick a date and time first."); return; }
                const iso=lagosLocalToISO(v);
                update(l.slug,{published:false,publishAt:iso});
                setMsg(`Lesson ${l.n} scheduled — drops ${formatWAT(iso)}.`); }}>
              {isScheduled(l)?"Reschedule":"Schedule"}</button>
          </div>
        </div>}
        <details>
          <summary><strong>Lesson details</strong> — title, subtitle, description, image</summary>
          <label htmlFor={`lt-${l.slug}`}>Title</label>
          <input id={`lt-${l.slug}`} value={l.title}
            onChange={e=>update(l.slug,{title:e.target.value})}/>
          <label htmlFor={`ls-${l.slug}`}>Subtitle</label>
          <input id={`ls-${l.slug}`} value={l.subtitle}
            onChange={e=>update(l.slug,{subtitle:e.target.value})}/>
          <label htmlFor={`ld-${l.slug}`}>Description</label>
          <textarea id={`ld-${l.slug}`} rows={3} value={l.intro?.[0]||""}
            onChange={e=>update(l.slug,{intro:e.target.value?[e.target.value,...(l.intro||[]).slice(1)]:[]})}/>
          <label htmlFor={`li-${l.slug}`}>Image / thumbnail URL</label>
          <input id={`li-${l.slug}`} value={l.image} inputMode="url"
            autoComplete="off" spellCheck={false}
            onChange={e=>update(l.slug,{image:e.target.value})}/>
        </details>
        <label htmlFor={`prov-${l.slug}`}>Video host</label>
        <select id={`prov-${l.slug}`} value={l.videoProvider}
          onChange={e=>update(l.slug,{videoProvider:e.target.value as VideoProvider})}>
          {VIDEO_PROVIDERS.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <label htmlFor={`vid-${l.slug}`}>Video link or ID</label>
        <input id={`vid-${l.slug}`} value={l.videoId} inputMode="url" autoComplete="off" spellCheck={false} placeholder={VIDEO_PROVIDERS.find(p=>p.id===l.videoProvider)?.hint}
          onChange={e=>update(l.slug,{videoId:e.target.value})}/>
        {embed && <p className="small muted">Embed: {embed.src}</p>}
        <details>
          <summary><strong>Lesson parts ({lessonParts(l).length})</strong> — Theory + stages, one short video each. Parts without a video show “coming soon”; you can publish with some parts ready.</summary>
          {lessonParts(l).map((part,i)=>(
            <div className="admin-part" key={part.id}>
              <strong>Part {i+1}</strong>
              {part.videoId
                ? <span className="badge"><IconCheck size={13}/> Video set</span>
                : <span className="badge lock">Coming soon</span>}
              <label htmlFor={`pt-${l.slug}-${part.id}`}>Part title</label>
              <input id={`pt-${l.slug}-${part.id}`} value={part.title}
                onChange={e=>patchPart(l,part.id,{title:e.target.value})}/>
              <label htmlFor={`pp-${l.slug}-${part.id}`}>Video host</label>
              <select id={`pp-${l.slug}-${part.id}`} value={part.videoProvider}
                onChange={e=>patchPart(l,part.id,{videoProvider:e.target.value as VideoProvider})}>
                {VIDEO_PROVIDERS.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
              <label htmlFor={`pv-${l.slug}-${part.id}`}>Video link or ID</label>
              <input id={`pv-${l.slug}-${part.id}`} value={part.videoId} inputMode="url"
                autoComplete="off" spellCheck={false}
                placeholder={VIDEO_PROVIDERS.find(p=>p.id===part.videoProvider)?.hint}
                onChange={e=>patchPart(l,part.id,{videoId:e.target.value})}/>
              <label htmlFor={`pd-${l.slug}-${part.id}`}>Duration (optional, e.g. 3:45)</label>
              <input id={`pd-${l.slug}-${part.id}`} value={part.duration||""}
                onChange={e=>patchPart(l,part.id,{duration:e.target.value})}/>
              <div className="admin-part-actions">
                <button type="button" className="btn ghost small" disabled={i===0}
                  onClick={()=>movePart(l,i,-1)}>↑ Move up</button>
                <button type="button" className="btn ghost small"
                  disabled={i===lessonParts(l).length-1}
                  onClick={()=>movePart(l,i,1)}>↓ Move down</button>
                <button type="button" className="btn ghost small"
                  onClick={()=>setParts(l.slug,lessonParts(l).filter(p=>p.id!==part.id))}>
                  Delete part</button>
              </div>
            </div>))}
          <button type="button" className="btn small"
            onClick={()=>setParts(l.slug,[...lessonParts(l),
              {id:`${l.slug}-part-${Date.now()}`,title:"New part",
               videoProvider:"youtube",videoId:"",duration:""}])}>
            + Add part</button>
        </details>
        <p className="small"><a href={`/learn/${l.slug}`}>Preview lesson page →</a></p>
      </div>);})}
    {!PRODUCTION && <p className="small muted">Demo preview: changes save on this device. Live changes save to the database for all students.</p>}
  </AdminShell>;
}
