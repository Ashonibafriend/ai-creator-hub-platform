"use client";
import { useStore, PRODUCTION } from "@/components/store";
import { AdminShell } from "@/components/admin";
import { VIDEO_PROVIDERS, VideoProvider, buildEmbed } from "@/lib/video";
import { IconAlert, IconCheck } from "@/components/icons";
import { lessonParts } from "@/lib/parts";
import type { LessonPart } from "@/lib/seed";
export default function AdminLessons(){
  const {s,set}=useStore();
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
    {s.lessons.map(l=>{ const embed=buildEmbed(l.videoProvider,l.videoId); return (
      <div className="card" key={l.slug} style={{marginBottom:18}}>
        <h3>Lesson {l.n}: {l.title} {l.videoId
          ? (embed ? <span className="badge"><IconCheck size={13}/> Video set</span> : <span className="badge lock"><IconAlert size={13}/> Link not recognised</span>)
          : <span className="badge lock">No video yet</span>}</h3>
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
