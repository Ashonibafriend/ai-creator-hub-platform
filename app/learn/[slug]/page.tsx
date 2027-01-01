"use client";
// Lesson player — clean course area (Sam, 2026-12-25): video, your notes
// Free-course gate (Sam, 2026-12-26): visitors get a teaser + signup
// gate only — no video, written lesson, resources, notes or assignment
// render (and production hydration never sends them the body/video).
// directly under it (private, synced to the account across devices via
// public.lesson_notes), then this lesson's resources card, linking to the
// dedicated /resources/[slug] page (titles visible to
// everyone; content only after the ₦1,500 Resources + Community unlock —
// enforced by RLS, free students never receive the body). Written lesson
// and assignment live in quiet collapsibles below.
// Resume honesty: direct MP4/HLS saves real playback seconds; iframe
// embeds cannot report position, so we keep last-opened + manual note.
import { use, useEffect, useRef, useState } from "react"; import Link from "next/link";
import { useStore, recordEvent } from "@/components/store";
import { publishedLessons, sortedLessons } from "@/lib/lessons";
import { BuyButton, SkeletonPage } from "@/components/ui";
import { AssignmentPanel } from "@/components/assignments";
import { buildEmbed, isHlsUrl, pickHlsVariant } from "@/lib/video";
import { lessonParts, resumePartId } from "@/lib/parts";
import { naira } from "@/lib/config";
import { signupHref, loginHref, lessonPath } from "@/lib/gate";
import { IconCheck, IconCheckCircle, IconCircle, IconList,
  IconChevronRight, IconLock, IconNote, IconPlay, IconX } from "@/components/icons";

const fmt = (sec:number)=>`${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,"0")}`;

export default function Learn({params}:{params:Promise<{slug:string}>}){
  const {slug}=use(params); const {s,set,ready}=useStore();
  const [videoLoaded,setVideoLoaded]=useState(false);
  const [hlsSrc,setHlsSrc]=useState<string|null>(null);
  const [speed,setSpeed]=useState(1);
  const [noteState,setNoteState]=useState<"idle"|"saving"|"saved">("idle");
  const [curriculum,setCurriculum]=useState(false);
  const [partId,setPartId]=useState("");
  const pillRef=useRef<HTMLButtonElement>(null);
  const playerAnchorRef=useRef<HTMLDivElement>(null);
  const sheetCloseRef=useRef<HTMLButtonElement>(null);
  const noteTimer=useRef<any>(null);
  useEffect(()=>{ setCurriculum(false); setVideoLoaded(false); setNoteState("idle"); setPartId("");
    },[slug]);
  useEffect(()=>()=>clearTimeout(noteTimer.current),[]);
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
  const visibleLessons=s.user?.role==="admin"?sortedLessons(s.lessons):publishedLessons(s.lessons);
  const lesson=visibleLessons.find(l=>l.slug===slug);
  const parts=lesson?lessonParts(lesson):[];
  const prog=s.partProgress[slug]||{done:[],current:""};
  const activePart=parts.find(p=>p.id===partId)
    || parts.find(p=>p.id===resumePartId(parts,prog)) || parts[0];
  const activeIdx=activePart?parts.indexOf(activePart):0;
  const userEmail=s.user?.email;
  useEffect(()=>{ // remember last-opened lesson (resume entry point)
    if(userEmail && lesson) set(x=>({...x,lastLesson:slug,
      started:x.started.includes(slug)?x.started:[...x.started,slug]}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[slug,userEmail]);
  const saveData=s.lowData;
  useEffect(()=>{ // Save data + direct HLS: play the ~360p variant playlist
    setHlsSrc(null);
    if(!saveData || !videoLoaded || !lesson) return;
    const e=activePart?buildEmbed(activePart.videoProvider,activePart.videoId):null;
    if(!e || e.kind!=="video" || !isHlsUrl(e.src)) return;
    let live=true;
    fetch(e.src).then(r=>r.ok?r.text():null).then(t=>{
      if(live && t){ const v=pickHlsVariant(t,e.src); if(v) setHlsSrc(v); }
    }).catch(()=>{ /* CORS/offline: keep master playlist */ });
    return ()=>{ live=false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[slug,saveData,videoLoaded,activePart?.videoId,activePart?.videoProvider]);
  if(!ready) return <SkeletonPage label="Loading lesson…"/>;
  if(!lesson) return <section><div className="wrap"><h1>Lesson not found</h1><p><Link href="/course">See all lessons</Link></p></div></section>;
  if(!s.user) return <section><div className="wrap lesson-wrap">
    <p className="lesson-eyebrow-row">
      <Link href="/course">← All lessons</Link>
      <span aria-hidden="true">·</span><span>Lesson {lesson.n} of {publishedLessons(s.lessons).length}</span>
      <span className="free-pill"><IconLock size={13}/> Free with a free account</span>
    </p>
    <h1 className="lesson-title">{lesson.title}</h1>
    {lesson.subtitle && <p className="lead lesson-sub">{lesson.subtitle}</p>}
    <div className="lesson-gate card">
      <img src={lesson.image} alt={`Illustration for Lesson ${lesson.n}: ${lesson.title}`}
        className="lesson-gate-art"/>
      <div className="lesson-gate-body">
        <p className="lock-icon" aria-hidden="true"><IconLock size={30}/></p>
        <h2>Create a free account to watch this lesson</h2>
        <p className="muted">All {publishedLessons(s.lessons).length} lessons are free — you just need a free
          account so Sam can save your progress and notes. No card needed,
          and you will come straight back to this lesson.</p>
        <p className="cta-row">
          <Link className="btn" href={signupHref(lessonPath(slug))}>
            Create free account to watch</Link>
          <Link className="btn ghost" href={loginHref(lessonPath(slug))}>Log in</Link>
        </p>
        <p className="small muted" style={{marginBottom:0}}>
          <Link href="/course">See all {publishedLessons(s.lessons).length} lessons first</Link> — the full
          curriculum is public, the lessons open after signup.</p>
      </div>
    </div>
  </div></section>;
  const embed=activePart?buildEmbed(activePart.videoProvider,activePart.videoId,{saveData:s.lowData}):null;
  const doneParts=prog.done.filter(id=>parts.some(p=>p.id===id));
  // Sam (2026-12-31): tapping a part (or Next part) takes the student
  // straight to the video player — no scrolling back up themselves.
  // Anchor is a non-sticky sentinel above the player: on mobile the
  // player itself is sticky, so its own rect would report the stuck
  // position, not its place in the page. Offset clears the floating
  // header by its measured height (76px small phones, ~80px desktop,
  // more if the header ever wraps to two rows).
  const scrollToPlayer=()=>{
    const anchor=playerAnchorRef.current; if(!anchor) return;
    const header=document.querySelector("header.site");
    const offset=header?header.getBoundingClientRect().bottom+8
      :(window.innerWidth<560?76:80);
    const top=anchor.getBoundingClientRect().top+window.scrollY-offset;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({top:Math.max(0,top),
      behavior:(reduced?"instant":"smooth") as ScrollBehavior});
  };
  const selectPart=(id:string)=>{ setPartId(id); setVideoLoaded(false);
    set(x=>({...x,partProgress:{...x.partProgress,[slug]:
      {done:x.partProgress[slug]?.done||[],current:id}}}));
    scrollToPlayer(); };
  const togglePartDone=(id:string)=>set(x=>{
    const cur=x.partProgress[slug]||{done:[],current:""};
    const isDone=cur.done.includes(id);
    const done=isDone?cur.done.filter(d=>d!==id):[...cur.done,id];
    const allDone=parts.length>0&&parts.every(p=>done.includes(p.id));
    let next={...x,partProgress:{...x.partProgress,[slug]:{done,current:id}}};
    if(allDone&&!x.completed.includes(slug))
      next=recordEvent({...next,completed:[...x.completed,slug]},"lesson_complete",{lessonSlug:slug});
    if(!allDone&&isDone) next={...next,completed:x.completed.filter(c=>c!==slug)};
    return next; });
  const nextPart=parts[activeIdx+1];
  const goNextPart=()=>{ if(!nextPart||!activePart) return;
    if(!prog.done.includes(activePart.id)) togglePartDone(activePart.id);
    selectPart(nextPart.id); };
  const done=s.completed.includes(slug);
  const paid=s.access.resources || s.user?.role==="admin"; // lecturer always unlocked
  const resources=s.resources.filter(r=>r.lessonSlug===slug);
  // Free students get titles only (catalog view); fall back to generic
  // prompt-pack/checklist rows until resources are loaded/catalogued.
  const catalog=s.resourceCatalog.filter(r=>r.lessonSlug===slug);
  const lockedTitles=catalog.length?catalog:[
    {id:"pp",kind:"Prompt pack",title:`Lesson ${lesson.n} prompt pack`},
    {id:"cl",kind:"Guide",title:`Lesson ${lesson.n} step-by-step checklist`}];
  const lessonIdx=visibleLessons.findIndex(l=>l.slug===slug);
  const prev=visibleLessons[lessonIdx-1];
  const next=visibleLessons[lessonIdx+1];
  const saved=s.playback[slug];
  const showVideo=embed && (!s.lowData || videoLoaded);
  const toggleDone=()=>set(x=>done?{...x,completed:x.completed.filter(c=>c!==slug)}
    :recordEvent({...x,completed:[...x.completed,slug]},"lesson_complete",{lessonSlug:slug}));
  return <section><div className="wrap lesson-wrap">
    <p className="lesson-eyebrow-row">
      <Link href="/course">← All lessons</Link>
      <span aria-hidden="true">·</span><span>Lesson {lesson.n} of {publishedLessons(s.lessons).length}</span>
      {done && <span className="free-pill done"><IconCheck size={13}/> Completed</span>}
    </p>
    <h1 className="lesson-title">{lesson.title}</h1>
    {lesson.subtitle && <p className="lead lesson-sub">{lesson.subtitle}</p>}

    <div ref={playerAnchorRef} aria-hidden="true"/>
    <div className="player-sticky">
    {embed ? (showVideo ? <div className="player" style={{padding:0}}>
        {embed.kind==="iframe"
          ? <iframe key={activePart?.id} src={embed.src} title={`${lesson.title} — Part ${activeIdx+1}: ${activePart?.title||""}`} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen/>
          : <video key={activePart?.id} ref={videoRef} src={hlsSrc||embed.src} controls playsInline
              preload={s.lowData?"none":"metadata"}
              onLoadedMetadata={e=>{ const v=e.currentTarget; v.playbackRate=speed;
                if(saved?.seconds>5 && saved.seconds<v.duration-5) v.currentTime=saved.seconds; }}
              onTimeUpdate={e=>{ const t=e.currentTarget.currentTime;
                if(Math.abs(t-lastSave.current)>=5){ lastSave.current=t;
                  set(x=>({...x,playback:{...x.playback,[slug]:
                    {seconds:Math.floor(t),manualNote:x.playback[slug]?.manualNote||"",
                     updatedAt:new Date().toISOString()}}})); } }}
              />}
      </div>
      : <div className="player"><div>
          <p className="lock-icon" aria-hidden="true"><IconPlay size={36}/></p>
          <h3>Video paused to save your data</h3>
          <p className="muted">Tap when you are ready — it plays at lower quality to save your data.</p>
          <button className="btn" onClick={()=>setVideoLoaded(true)}>
            <IconPlay size={17}/> Load video</button>
        </div></div>)
    : <div className="player"><div>
        <img src={lesson.image} alt={`Illustration for Lesson ${lesson.n}: ${lesson.title}`} style={{borderRadius:8,maxHeight:260,objectFit:"cover",width:"100%"}}/>
        <h3>Part {activeIdx+1} coming soon</h3>
        <p className="muted">{activePart?.title} — Sam is recording this part. Pick another part below, or use your notes and the written lesson.</p>
      </div></div>}
    </div>

    <div className="lesson-status-row">
      <p className="small muted" style={{margin:0}} role="status">
        {embed?.kind==="video" && saved?.seconds>5
          ? `Resumed at ${fmt(saved.seconds)}`
          : `Part ${activeIdx+1} of ${parts.length} · ${doneParts.length} of ${parts.length} parts done`}</p>
      <span className="lesson-status-actions">
        <label className="low-data-toggle">
          <input type="checkbox" checked={s.lowData}
            onChange={e=>set(x=>({...x,lowData:e.target.checked}))}/>
          <span>Save data</span>
        </label>
        {embed?.kind==="video" && <label className="speed-row">Speed
          <select aria-label="Playback speed" value={speed}
            onChange={e=>{const v=Number(e.target.value);setSpeed(v);
              if(videoRef.current) videoRef.current.playbackRate=v;}}>
            {[0.75,1,1.25,1.5,2].map(v=><option key={v} value={v}>{v}×</option>)}
          </select></label>}
        {s.user
          ? <button type="button" className="btn ghost small" aria-pressed={done} onClick={toggleDone}>
              {done?<><IconCheck size={15}/> Completed</>:"Mark complete"}</button>
          : <Link className="btn ghost small" href={signupHref(lessonPath(slug))}>Create free account</Link>}
      </span>
    </div>
    {s.lowData && embed && <p className="small muted save-data-note" role="status">
      Save data is on — the video loads only when you tap, and plays at lower
      quality to save your data.</p>}
    {embed?.kind==="iframe" && s.user && <p className="manual-ts-row">
      <label htmlFor="manual-ts">Where did you stop?</label>
      <input id="manual-ts" inputMode="numeric" placeholder="e.g. 4:35"
        defaultValue={saved?.manualNote||""}
        onBlur={e=>set(x=>({...x,playback:{...x.playback,[slug]:
          {seconds:x.playback[slug]?.seconds||0,manualNote:e.target.value.trim(),
           updatedAt:new Date().toISOString()}}}))}/>
    </p>}

    <div className="card parts-card">
      <div className="lesson-card-head">
        <h2><IconList size={19}/> Lesson parts</h2>
        <span className="small muted">{doneParts.length} of {parts.length} done</span>
      </div>
      <div className="parts-progress" aria-hidden="true"><span
        style={{width:`${parts.length?Math.round(doneParts.length/parts.length*100):0}%`}}/></div>
      <ol className="parts-list">
        {parts.map((part,i)=>{ const isDone=doneParts.includes(part.id);
          const isActive=activePart?.id===part.id; const hasVideo=!!part.videoId;
          return <li key={part.id}>
            <button type="button" className={`part-row${isActive?" active":""}`}
              aria-current={isActive?"true":undefined}
              onClick={()=>selectPart(part.id)}>
              <span className={isDone?"tick":"todo"} aria-hidden="true">
                {isDone?<IconCheckCircle size={22}/>:<IconCircle size={22}/>}</span>
              <span className="part-row-main">
                <span className="part-row-title">Part {i+1} — {part.title}</span>
                <span className="small muted">{isActive?"Now playing"
                  :hasVideo?"Tap to play":"Coming soon"}
                  {part.duration?` · ${part.duration}`:""}</span>
              </span>
              <IconPlay size={18}/>
            </button>
          </li>; })}
      </ol>
      <div className="parts-actions">
        {activePart && <button type="button" className="btn ghost small"
          aria-pressed={doneParts.includes(activePart.id)}
          onClick={()=>togglePartDone(activePart.id)}>
          {doneParts.includes(activePart.id)
            ?<><IconCheck size={15}/> Part done</>:"Mark part done"}</button>}
        {nextPart
          ? <button type="button" className="btn small" onClick={goNextPart}>
              Next part: {nextPart.title} →</button>
          : <span className="small muted">Last part of this lesson</span>}
      </div>
    </div>

    <div className="lesson-panels">
    <div className="card lesson-resources-card">
      <Link className="lesson-card-head resource-head-btn"
        aria-label="Open resources for this lesson" href={`/resources/${slug}`}>
        <h2>Resources for this lesson</h2>
        <span className="resource-head-meta">
          {paid
            ? <span className="free-pill done"><IconCheck size={13}/> Unlocked</span>
            : <span className="badge lock"><IconLock size={13}/> Paid</span>}
          <span className="small muted tap-to-open">Tap to open</span>
          <IconChevronRight size={20}/>
        </span>
      </Link>
      {paid ? (resources.length ? <ul className="resource-row-list">
        {resources.map(r=><li key={r.id}>
          <Link className="resource-row" href={`/resources/${slug}`}>
            <span className="resource-row-main">
              <span className="resource-row-title">{r.title}</span>
              <span className="resource-row-meta"><span className="badge">{r.kind}</span>
                {r.example && <span className="badge lock">Example content</span>}
                <span className="small muted">Tap to view</span></span>
            </span>
            <IconChevronRight size={20}/>
          </Link>
        </li>)}
        </ul>
        : <p className="muted" style={{margin:0}}>Resources for this lesson are being
            prepared — your unlock already covers them, they will appear here.</p>)
      : <>
        <ul className="resource-row-list">
          {lockedTitles.map(r=><li key={r.id}>
            <Link className="resource-row" href={`/resources/${slug}`}>
              <span className="resource-row-main">
                <span className="resource-row-title"><IconLock size={16}/> {r.title}</span>
                <span className="resource-row-meta"><span className="badge lock">{r.kind}</span>
                  <span className="small muted">Tap to see what's inside</span></span>
              </span>
              <IconChevronRight size={20}/>
            </Link>
          </li>)}
        </ul>
        <p className="muted">The copy-and-paste prompts and checklist for this
          lesson, plus assignments with feedback from Sam and the student
          community. The lesson itself stays free.</p>
        <p style={{marginBottom:0}}>
          <BuyButton product="resources"
            label={`Unlock with Resources + Community — ${naira(s.settings.prices.resources)}`}/></p>
      </>}
    </div>

    <div className="card lesson-notes-card">
      <div className="lesson-card-head">
        <h2><IconNote size={19}/> Your notes</h2>
        {s.user && <span className="note-save-state" role="status" aria-live="polite">
          {noteState==="saving"?"Saving…"
            :noteState==="saved"?<><IconCheck size={14}/> Saved</>
            :(s.notes[slug]||"").trim()?<><IconCheck size={14}/> Saved to your account</>:""}</span>}
      </div>
      {s.user ? <>
        <label className="sr-only" htmlFor="lesson-notes">Notes for Lesson {lesson.n}</label>
        <textarea id="lesson-notes" rows={5} value={s.notes[slug]||""}
          placeholder="Jot it down while you watch — ideas, prompts that worked, things to try…"
          onChange={e=>{ const v=e.target.value; setNoteState("saving");
            set(x=>({...x,notes:{...x.notes,[slug]:v}}));
            clearTimeout(noteTimer.current);
            noteTimer.current=setTimeout(()=>setNoteState("saved"),900); }}/>
        <p className="small muted" style={{margin:"8px 0 0"}}>
          Private to you. Saved to your account automatically — open this
          lesson on your phone or laptop and your notes are here.</p>
      </> : <>
        <p className="muted" style={{marginTop:0}}>Jot down what you learn as you watch.
          Notes save to your free account, so they follow you from phone to laptop.</p>
        <p style={{margin:0}}><Link className="btn" href={signupHref(lessonPath(slug))}>Create free account to save notes</Link>{" "}
          <Link href={loginHref(lessonPath(slug))}>Log in</Link></p>
      </>}
    </div>
    </div>

    <details className="lesson-fold">
      <summary>Written lesson</summary>
      <div className="lesson-body">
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
      </div>
    </details>

    <details className="lesson-fold">
      <summary>Assignment{paid?"":" — paid students"}</summary>
      <AssignmentPanel lesson={lesson}/>
    </details>

    <nav className="prev-next lesson-prev-next" aria-label="Lesson navigation">
      {prev ? <Link className="btn ghost small" href={`/learn/${prev.slug}`}>← Lesson {prev.n}: {prev.title}</Link>
            : <span/>}
      {next ? <Link className="btn ghost small" href={`/learn/${next.slug}`}>Lesson {next.n}: {next.title} →</Link>
            : <Link className="btn ghost small" href="/certificate">Your certificate →</Link>}
    </nav>
  </div>
  <button ref={pillRef} type="button" className="curriculum-pill"
    aria-haspopup="dialog" aria-expanded={curriculum}
    onClick={()=>setCurriculum(true)}>
    <IconList size={19}/> Curriculum · {lesson.n}/{publishedLessons(s.lessons).length}</button>
  {curriculum && <div className="drawer-backdrop sheet-backdrop"
      onClick={()=>{setCurriculum(false); pillRef.current?.focus();}}>
    <div className="curriculum-sheet" role="dialog" aria-modal="true"
      aria-label="Course curriculum" onClick={e=>e.stopPropagation()}>
      <div className="drawer-head">
        <span className="drawer-title">Curriculum</span>
        <span className="small muted">{visibleLessons.filter(l=>s.completed.includes(l.slug)).length} of {visibleLessons.length} done</span>
        <button ref={sheetCloseRef} type="button" className="icon-btn drawer-close"
          aria-label="Close curriculum"
          onClick={()=>{setCurriculum(false); pillRef.current?.focus();}}>
          <IconX size={20}/></button>
      </div>
      <nav aria-label="Lessons">
        {visibleLessons.map(l=>{ const d=s.completed.includes(l.slug); const here=l.slug===slug;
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
