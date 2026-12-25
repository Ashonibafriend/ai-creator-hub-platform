"use client";
// Lesson player (upgraded 2026-12-20): prev/next, mark complete, private
// notes, written-lesson transcript, copy-prompt, low-data tap-to-load,
// resume where the host honestly allows it, and the paid-only assignment.
// Resume honesty: direct MP4/HLS saves real playback seconds; iframe embeds
// (YouTube/Vimeo/etc.) cannot report position to us, so we store the
// last-opened lesson plus a manual timestamp note — never fake resume.
import { use, useEffect, useRef, useState } from "react"; import Link from "next/link";
import { useStore, recordEvent } from "@/components/store";
import { CopyButton, LockedBox, NeedLogin } from "@/components/ui";
import { AssignmentPanel } from "@/components/assignments";
import { buildEmbed } from "@/lib/video";
import { IconCheck, IconCheckCircle, IconCircle, IconList, IconNote, IconPlay, IconX } from "@/components/icons";

const fmt = (sec:number)=>`${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,"0")}`;

export default function Learn({params}:{params:Promise<{slug:string}>}){
  const {slug}=use(params); const {s,set}=useStore();
  const [videoLoaded,setVideoLoaded]=useState(false);
  const [speed,setSpeed]=useState(1);
  const [noteSaved,setNoteSaved]=useState(false);
  const [curriculum,setCurriculum]=useState(false);
  const pillRef=useRef<HTMLButtonElement>(null);
  const sheetCloseRef=useRef<HTMLButtonElement>(null);
  useEffect(()=>{ setCurriculum(false); },[slug]);
  useEffect(()=>{
    if(!curriculum) return;
    sheetCloseRef.current?.focus();
    const onKey=(e:KeyboardEvent)=>{ if(e.key==="Escape"){ setCurriculum(false); pillRef.current?.focus(); } };
    document.addEventListener("keydown",onKey);
    const prev=document.body.style.overflow; document.body.style.overflow="hidden";
    return ()=>{ document.removeEventListener("keydown",onKey); document.body.style.overflow=prev; };
  },[curriculum]);
  const videoRef=useRef<HTMLVideoElement>(null);
  const lastSave=useRef(0);
  const lesson=s.lessons.find(l=>l.slug===slug);
  const userEmail=s.user?.email;
  useEffect(()=>{ setVideoLoaded(false); },[slug]);
  useEffect(()=>{ // remember last-opened lesson (resume entry point)
    if(userEmail && lesson) set(x=>({...x,lastLesson:slug,
      started:x.started.includes(slug)?x.started:[...x.started,slug]}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[slug,userEmail]);
  if(!lesson) return <section><div className="wrap"><h1>Lesson not found</h1><p><Link href="/course">See all lessons</Link></p></div></section>;
  if(!s.user) return <NeedLogin what={`watch Lesson ${lesson.n}: ${lesson.title}`}/>;
  const embed=buildEmbed(lesson.videoProvider,lesson.videoId);
  const done=s.completed.includes(slug);
  const resources=s.resources.filter(r=>r.lessonSlug===slug);
  const prev=s.lessons.find(l=>l.n===lesson.n-1);
  const next=s.lessons.find(l=>l.n===lesson.n+1);
  const saved=s.playback[slug];
  const showVideo=embed && (!s.lowData || videoLoaded);
  const prevNext=<nav className="prev-next" aria-label="Lesson navigation">
    {prev ? <Link className="btn ghost small" href={`/learn/${prev.slug}`}>← Lesson {prev.n}: {prev.title}</Link>
          : <span/>}
    {next ? <Link className="btn ghost small" href={`/learn/${next.slug}`}>Lesson {next.n}: {next.title} →</Link>
          : <Link className="btn ghost small" href="/certificate">Your certificate →</Link>}
  </nav>;
  return <section><div className="wrap">
    <p className="small"><Link href="/course">← All lessons</Link> · Lesson {lesson.n} of 9</p>
    <h1>{lesson.title}</h1>{lesson.subtitle && <p className="lead">{lesson.subtitle}</p>}
    {prevNext}
    <div className="player-tools">
      <label className="toggle-row">
        <input type="checkbox" checked={s.lowData}
          onChange={e=>set(x=>({...x,lowData:e.target.checked}))}/>
        <span className="toggle-text"><strong>Low-data mode</strong>
          <span className="small muted">Text first — video loads only when you tap</span></span>
      </label>
      {embed?.kind==="video" && <label className="speed-row">Speed
        <select aria-label="Playback speed" value={speed}
          onChange={e=>{const v=Number(e.target.value);setSpeed(v);
            if(videoRef.current) videoRef.current.playbackRate=v;}}>
          {[0.75,1,1.25,1.5,2].map(v=><option key={v} value={v}>{v}×</option>)}
        </select></label>}
    </div>
    {embed ? (showVideo ? <div className="player" style={{padding:0}}>
        {embed.kind==="iframe"
          ? <iframe src={embed.src} title={`${lesson.title} video`} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen/>
          : <video ref={videoRef} src={embed.src} controls playsInline
              onLoadedMetadata={e=>{ const v=e.currentTarget; v.playbackRate=speed;
                if(saved?.seconds>5 && saved.seconds<v.duration-5) v.currentTime=saved.seconds; }}
              onTimeUpdate={e=>{ const t=e.currentTarget.currentTime;
                if(Math.abs(t-lastSave.current)>=5){ lastSave.current=t;
                  set(x=>({...x,playback:{...x.playback,[slug]:
                    {seconds:Math.floor(t),manualNote:x.playback[slug]?.manualNote||"",
                     updatedAt:new Date().toISOString()}}})); } }}/>}
      </div>
      : <div className="player"><div>
          <p className="lock-icon" aria-hidden="true"><IconPlay size={36}/></p>
          <h3>Video paused to save your data</h3>
          <p className="muted">Read the written lesson below first. Tap when you are ready to watch.</p>
          <button className="btn" onClick={()=>setVideoLoaded(true)}>
            <IconPlay size={17}/> Load video</button>
        </div></div>)
    : <div className="player"><div>
        <img src={lesson.image} alt={`Illustration for Lesson ${lesson.n}: ${lesson.title}`} style={{borderRadius:8,maxHeight:260,objectFit:"cover",width:"100%"}}/>
        <h3>Video coming soon</h3>
        <p className="muted">Sam is recording this lesson. The full written lesson is below — you can start learning now.
        (Admin: paste a YouTube, Vimeo, Bunny, Cloudflare, Mux, Wistia, SproutVideo or direct video link in Admin → Lessons.)</p>
      </div></div>}
    <div className="lesson-status-row">
      {embed?.kind==="video" && saved?.seconds>5
        ? <p className="small muted" style={{margin:0}} role="status">Resumed at {fmt(saved.seconds)} — your saved position.</p>
        : <p className="small muted" style={{margin:0}} role="status">Lesson {lesson.n} of 9{done?" · completed":""}</p>}
      <button type="button" className="btn ghost small" aria-pressed={done}
        onClick={()=>set(x=>done?{...x,completed:x.completed.filter(c=>c!==slug)}
          :recordEvent({...x,completed:[...x.completed,slug]},"lesson_complete",{lessonSlug:slug}))}>
        {done?<><IconCheck size={15}/> Completed</>:"Mark complete"}</button>
    </div>
    {embed?.kind==="iframe" && <div className="card" style={{marginTop:16}}>
      <label htmlFor="manual-ts">Where did you stop? (timestamp note)</label>
      <p className="field-hint">Embedded players don&apos;t share your position with us,
        so note it here (e.g. 4:35) and jump back next time. We saved this lesson
        as your last-opened lesson.</p>
      <input id="manual-ts" inputMode="numeric" placeholder="e.g. 4:35"
        defaultValue={saved?.manualNote||""}
        onBlur={e=>set(x=>({...x,playback:{...x.playback,[slug]:
          {seconds:x.playback[slug]?.seconds||0,manualNote:e.target.value.trim(),
           updatedAt:new Date().toISOString()}}}))}/>
    </div>}
    <div className="side" style={{marginTop:28}}><div className="lesson-body">
      <h2>Lesson transcript &amp; written lesson</h2>
      <p className="small muted">Read instead of watching when data is tight — everything in the video is written here.</p>
      <h3>About this lesson</h3>{lesson.intro.map((p,i)=><p key={i}>{p}</p>)}
      <h3>{lesson.definitionTitle||"What it is"}</h3>{lesson.definition.map((p,i)=><p key={i}>{p}</p>)}
      {lesson.definitionPoints.map(([t,d])=><p key={t}><strong>{t}:</strong> {d}</p>)}
      {lesson.definitionClose && <p>{lesson.definitionClose}</p>}
      <h3>What it is used for</h3><p>{lesson.purposeLead}</p>
      <ul>{lesson.purpose.map(([t,d])=><li key={t}><strong>{t}</strong> — {d}</li>)}</ul>
      <h3>Who this is for</h3><p>{lesson.audienceLead}</p>
      <ul>{lesson.audience.map(a=><li key={a}>{a}</li>)}</ul>
      {lesson.audienceClose && <p>{lesson.audienceClose}</p>}
      <h3>Step-by-step workflow</h3>
      <ol className="step-list">{lesson.steps.map(([t,d])=><li key={t}><strong>{t}.</strong> {d}</li>)}</ol>
      <p><button className="btn" aria-pressed={done}
        onClick={()=>set(x=>done?{...x,completed:x.completed.filter(c=>c!==slug)}
          :recordEvent({...x,completed:[...x.completed,slug]},"lesson_complete",{lessonSlug:slug}))}>
        {done?<><IconCheck size={17}/> Completed — tap to undo</>:"Mark lesson complete"}</button></p>
      <p className="small muted" role="status">{done
        ? `Lesson ${lesson.n} of 9 marked complete. ${next?`Next: Lesson ${next.n}.`:"That was the final lesson — your certificate is ready."}`
        : `Lesson ${lesson.n} of 9 — mark it complete when you have practised the workflow.`}</p>
      {prevNext}
      <div id="assignment"><AssignmentPanel lesson={lesson} hideTeaser/></div>
    </div><aside>
      <h2>Lesson resources</h2>
      {s.access.resources
        ? resources.map(r=><div className="card" key={r.id} style={{marginBottom:16}}>
            <span className="badge">{r.kind}</span>{r.example && <> <span className="badge lock">Example content</span></>}
            <h3>{r.title}</h3><pre>{r.body}</pre>
            <CopyButton text={r.body} label={r.kind==="Prompt pack"?"Copy prompt":"Copy checklist"}/></div>)
        : <LockedBox title="Unlock everything for this lesson">
            <p>The copy-and-paste <strong>prompt pack</strong>, the step-by-step <strong>checklist</strong>,
            the <strong>assignment with feedback from Sam</strong>, and the <strong>student community</strong> —
            all part of Resources + Community. The lesson above stays free.</p></LockedBox>}
      <div className="card" style={{marginTop:16}}>
        <h3><IconNote size={18}/> Your private notes</h3>
        <p className="small muted">Only you see these.</p>
        <label htmlFor="lesson-notes">Notes for Lesson {lesson.n}</label>
        <textarea id="lesson-notes" value={s.notes[slug]||""}
          placeholder="Ideas, prompts that worked, things to try…"
          onChange={e=>{setNoteSaved(false);
            set(x=>({...x,notes:{...x.notes,[slug]:e.target.value}}));}}
          onBlur={()=>setNoteSaved(true)}/>
        {noteSaved && (s.notes[slug]||"").trim() &&
          <p className="form-status" role="status"><IconCheck size={15}/> Notes saved.</p>}
      </div>
    </aside></div>
  </div>
  <button ref={pillRef} type="button" className="curriculum-pill"
    aria-haspopup="dialog" aria-expanded={curriculum}
    onClick={()=>setCurriculum(true)}>
    <IconList size={19}/> Curriculum · {lesson.n}/9</button>
  {curriculum && <div className="drawer-backdrop sheet-backdrop"
      onClick={()=>{setCurriculum(false); pillRef.current?.focus();}}>
    <div className="curriculum-sheet" role="dialog" aria-modal="true"
      aria-label="Course curriculum" onClick={e=>e.stopPropagation()}>
      <div className="drawer-head">
        <span className="drawer-title">Curriculum</span>
        <span className="small muted">{s.completed.length} of 9 done</span>
        <button ref={sheetCloseRef} type="button" className="icon-btn drawer-close"
          aria-label="Close curriculum"
          onClick={()=>{setCurriculum(false); pillRef.current?.focus();}}>
          <IconX size={20}/></button>
      </div>
      <nav aria-label="Lessons">
        {s.lessons.map(l=>{ const d=s.completed.includes(l.slug); const here=l.slug===slug;
          return <Link key={l.slug} href={`/learn/${l.slug}`}
            className={`drawer-item${here?" current":""}`}
            aria-current={here?"page":undefined} onClick={()=>setCurriculum(false)}>
            <span className={d?"tick":"todo"} aria-hidden="true">
              {d?<IconCheckCircle size={22}/>:<IconCircle size={22}/>}</span>
            <span className="drawer-item-label">
              <span className="lesson-eyebrow">Lesson {l.n}</span><br/>{l.title}</span>
            {here && <span className="drawer-badge price">You are here</span>}
          </Link>; })}
      </nav>
    </div>
  </div>}
  </section>;
}
