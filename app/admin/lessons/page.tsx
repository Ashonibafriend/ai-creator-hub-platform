"use client";
import { useStore, PRODUCTION } from "@/components/store";
import { AdminShell } from "@/components/admin";
import { VIDEO_PROVIDERS, VideoProvider, buildEmbed } from "@/lib/video";
import { IconAlert, IconCheck } from "@/components/icons";
export default function AdminLessons(){
  const {s,set}=useStore();
  const update=(slug:string,patch:object)=>set(x=>({...x,lessons:x.lessons.map(l=>l.slug===slug?{...l,...patch}:l)}));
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
        <p className="small"><a href={`/learn/${l.slug}`}>Preview lesson page →</a></p>
      </div>);})}
    {!PRODUCTION && <p className="small muted">Demo preview: changes save on this device. Live changes save to the database for all students.</p>}
  </AdminShell>;
}
