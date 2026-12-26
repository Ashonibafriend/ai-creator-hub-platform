"use client";
// Student dashboard — the first screen after login (and where "/" sends a
// logged-in student). Sam's welcome message sits at the very top (text,
// plus video if he added one), then announcements, then progress:
// lessons completed, %, what is next, access status, community activity.
import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNext, withNext } from "@/lib/gate";
import { useStore } from "@/components/store";
import { NeedLogin, SkeletonPage } from "@/components/ui";
import { IconAward, IconCheck, IconCheckCircle, IconCircle, IconHeart, IconLock, IconSend, IconSparkle, IconTarget } from "@/components/icons";
import { goalInfo } from "@/lib/features";
import { WinsShowcase } from "@/components/assignments";
import { AnnouncementBanners, ReferralCard } from "@/components/owner";
import { WelcomeCard } from "@/components/welcome";
import { Avatar } from "@/components/personalisation";
import { welcomeExpanded } from "@/lib/welcome";
function Inner(){
  const q=useSearchParams(); const returnTo=safeNext(q.get("next"));
  const {s,ready}=useStore(); const router=useRouter();
  const needsOnboarding = ready && s.user?.role==="student" && !s.onboarding;
  useEffect(()=>{ if(ready && s.user?.role==="admin") router.replace("/admin");
    else if(needsOnboarding) router.replace(withNext("/onboarding",returnTo));
    else if(ready && s.user && returnTo) router.replace(returnTo); },
    [ready,s.user,needsOnboarding,returnTo,router]);
  if(!ready) return <SkeletonPage label="Loading your dashboard…"/>;
  if(!s.user) return <NeedLogin what="see your dashboard"/>;
  const total=s.lessons.length;
  const done=s.lessons.filter(l=>s.completed.includes(l.slug)).length;
  const pct=total?Math.round(done/total*100):0;
  const remaining=total-done;
  const next=s.lessons.find(l=>!s.completed.includes(l.slug));
  const privateBookings=s.bookings.filter(b=>b.type==="private");
  const recentPosts=[...s.posts].filter(p=>!p.hidden)
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,3);
  return <section><div className="wrap">
    <p className="eyebrow">Your dashboard</p>
    <WelcomeCard/>
    <AnnouncementBanners/>
    <div className="dash-hero">
      <div className="dash-greeting"><Avatar name={s.user.name} src={s.user.avatarUrl} size="big"/>
      <h1>{welcomeExpanded(s.settings.welcome, s.welcomeDismissedFor)
        ? "Your progress" : `Welcome, ${s.user.name.split(" ")[0]}`}</h1></div>
      <p className="big-stat">{pct}%</p>
      <p className="lead" style={{margin:"6px 0 0"}}>
        <strong>{done} of {total} lessons completed</strong>
        {remaining>0 ? <> — {remaining} to go.</> : <> — course finished. Well done!</>}
      </p>
      <div className="progress tall" role="progressbar" aria-valuenow={done} aria-valuemin={0}
        aria-valuemax={total} aria-label={`${done} of ${total} lessons completed`}>
        <div style={{width:`${pct}%`}}/></div>
      {next ? <>
        <p>{done===0 ? "Start here:" : "Continue where you stopped:"}{" "}
          <strong>Lesson {next.n} — {next.title}</strong></p>
        <p><Link className="btn" href={`/learn/${next.slug}`}>
          {done===0 ? "Start Lesson 1" : "Continue learning"}</Link></p>
      </> : <>
        <div className="achievement"><span className="seal"><IconCheckCircle size={34}/></span>
          <p style={{margin:0}}><strong>Course complete — all {total} lessons done.</strong><br/>
          Now keep creating: post your results in the community and encourage somebody else.</p></div>
        <p><Link className="btn" href="/community">Open the community</Link></p>
      </>}
    </div>

    {(()=>{ const g=s.onboarding?.done?goalInfo(s.onboarding.goal):undefined;
      const pathLessons=(g?g.path.map(slug=>s.lessons.find(l=>l.slug===slug)).filter(Boolean):[]) as typeof s.lessons;
      const pathNext=pathLessons.find(l=>!s.completed.includes(l.slug));
      const introPosted=s.posts.some(p=>p.author===s.user!.name);
      const wins=[
        {label:"Watch Lesson 1",done:s.started.includes(s.lessons[0]?.slug)||s.completed.length>0,href:`/learn/${s.lessons[0]?.slug}`},
        {label:"Complete your first lesson",done:s.completed.length>0,href:"/course"},
        {label:"Unlock resources + assignments",done:s.access.resources,href:"/pricing"},
        ...(s.access.resources?[{label:"Post your introduction in the community",done:introPosted,href:"/community"}]:[]),
      ];
      return <>
      {g && <div className="card" style={{marginBottom:20}}>
        <p className="eyebrow"><IconTarget size={15}/> Your path · {g.label}</p>
        <p>{g.why}</p>
        <div>{pathLessons.slice(0,3).map((l,i)=>
          <p key={l.slug} style={{margin:"6px 0"}}>
            <strong>{i+1}. Lesson {l.n} — {l.title}</strong>
            {s.completed.includes(l.slug)?<> <span className="badge"><IconCheck size={13}/> Done</span></>
              : pathNext?.slug===l.slug?<> <span className="badge">Start here</span></>:null}
            {" "}<Link href={`/learn/${l.slug}`}>Open →</Link></p>)}
        </div>
        <p className="small muted">All 9 lessons stay open — this is just the order that fits your goal.
          Change it in <Link href="/profile">your profile</Link>.</p>
      </div>}
      <div className="grid" style={{marginBottom:20}}>
        <div className="card"><h3>Your first wins</h3>
          <ul className="checklist">
            {wins.map(w=><li key={w.label}>
              {w.done?<IconCheckCircle size={17}/>:<IconCircle size={17}/>}
              {w.done?<span>{w.label}</span>:<Link href={w.href}>{w.label} →</Link>}
            </li>)}
          </ul>
        </div>
        <div className="card"><h3><IconAward size={18}/> Your certificate</h3>
          {done>=total
            ? <p><span className="status-ok"><IconCheck size={16}/> Earned</span><br/>
                Download and share your certificate of completion.<br/>
                <Link className="btn small" href="/certificate" style={{marginTop:8}}>View certificate</Link></p>
            : <p><strong>{done} of {total} lessons</strong> toward your certificate.
                Finish all {total} and it unlocks free.<br/>
                <Link href="/certificate">See certificate progress →</Link></p>}
        </div>
        <div className="card"><h3><IconSend size={18}/> Assignments &amp; feedback</h3>
          {s.access.resources
            ? <p>{s.submissions.filter(x=>x.email===s.user!.email).length} submission(s)
                {s.submissions.some(x=>x.email===s.user!.email&&x.status==="pending") &&
                  <> · feedback pending</>}.<br/>
                <Link href="/assignments">Open your assignments →</Link></p>
            : <p>Paid students submit each lesson&apos;s video and get feedback from Sam.
                <br/><Link href="/assignments">See how assignments work →</Link></p>}
        </div>
      </div>
      </>; })()}

    <h2 style={{marginTop:36}}>Your lessons</h2>
    {s.lessons.some(l=>!l.videoId) && <p className="form-status" role="note"><strong>Lesson videos are landing soon</strong> — the written lessons are complete, so keep learning.</p>}
    <div className="dash-lessons">
      {s.lessons.map(l=>{
        const isDone=s.completed.includes(l.slug);
        const isNext=next?.slug===l.slug;
        return <div className="lesson-row" key={l.slug}>
          <span className={isDone?"tick":"todo"} aria-hidden="true">{isDone?<IconCheckCircle size={24}/>:<IconCircle size={24}/>}</span>
          <div className="grow">
            <p className="lesson-eyebrow" style={{margin:0}}>Lesson {l.n}</p>
            <h3>{l.title}</h3>
            <p className="lesson-meta" style={{margin:"2px 0 6px"}}>
              <span>{l.steps.length} steps</span><span>{done} of {total} done</span>
            </p>
            <p className="lesson-pills" style={{margin:0}}>
              {isDone ? <span className="free-pill done"><IconCheck size={13}/> Completed</span>
                : <span className="free-pill"><IconSparkle size={13}/> Free lesson</span>}
              {isNext && done>0 && <span className="badge">Up next</span>}
            </p>
          </div>
          <Link className={`btn small${isDone?" ghost":""}`} href={`/learn/${l.slug}`}>
            {isDone?"Review":isNext?(done===0?"Start":"Continue"):"Watch free"}</Link>
        </div>;
      })}
    </div>

    <h2 style={{marginTop:36}}>Go further</h2>
    <div className="grid bento">
      <div className="card"><h3>Resources + Community</h3>
        {s.access.resources
          ? <p><span className="status-ok"><IconCheck size={16}/> Unlocked</span><br/>
              <Link href="/resources">Open your prompt packs &amp; guides</Link><br/>
              <Link href="/community">Open the student community</Link></p>
          : <p><span className="badge lock"><IconLock size={13}/> Locked</span><br/>
              The prompt packs, guides and community are waiting.
              The lessons stay free either way. <Link href="/pricing">Unlock them →</Link></p>}
      </div>
      <div className="card"><h3>Cohort / Challenge</h3>
        {s.access.cohort
          ? <p><span className="status-ok"><IconCheck size={16}/> You are in</span>
              {s.settings.cohortStart && <><br/>{s.settings.cohortStart} to {s.settings.cohortEnd}</>}
              <br/><Link href="/cohort-room">Enter the cohort room</Link></p>
          : <p>Learn with a group for one month, with weekly tasks and feedback.
              <br/><Link href="/cohort">See the cohort →</Link></p>}
      </div>
      <div className="card"><h3>Private 1-on-1 lessons</h3>
        {s.access.private
          ? <p><span className="status-ok"><IconCheck size={16}/> Access active</span><br/>
              {privateBookings.length>0
                ? <>{privateBookings.length} session request{privateBookings.length===1?"":"s"} made
                    {" "}({privateBookings[0].status.toLowerCase()}:{" "}
                    {new Date(privateBookings[0].date).toLocaleString("en-NG")}).<br/></>
                : <>No session requested yet.<br/></>}
              <Link href="/my-sessions">My sessions →</Link></p>
          : <p>Work directly with Sam on your own videos.
              <br/><Link href="/private">See private lessons →</Link></p>}
      </div>
    </div>

    <ReferralCard/>
    <WinsShowcase/>
    <h2 style={{marginTop:36}}>Recent community activity</h2>
    {s.access.resources ? <>
      {recentPosts.length===0
        ? <div className="empty"><p><strong>No posts yet.</strong></p><p>Be the first to share a result — it encourages everybody else.</p></div>
        : <div className="post-grid">{recentPosts.map(p=><article className="card" key={p.id} style={{marginBottom:14}}>
            <span className="badge">{p.category}</span>
            {p.example && <> <span className="badge lock">Example post</span></>}
            <h3><Link href={`/community/${p.id}`}>{p.title}</Link></h3>
            <p className="small muted byline"><Avatar name={p.author} src={p.authorAvatar} size="sm"/> By {p.author} ·{" "}
              {new Date(p.createdAt).toLocaleDateString("en-NG")} ·{" "}
              {s.comments.filter(c=>c.postId===p.id).length} comments · <IconHeart size={14}/> {p.likes.length} likes</p>
          </article>)}</div>}
      <p><Link href="/community">Open the community →</Link></p>
    </> : <div className="locked" role="note">
      <p className="lock-icon" aria-hidden="true"><IconLock size={30}/></p>
      <h3>Community activity is inside Resources + Community</h3>
      <p>Students post their first results, ask questions and help each other there.</p>
      <p><Link className="btn" href="/pricing">Unlock Resources + Community</Link></p>
    </div>}
  </div></section>;
}
export default function Dashboard(){ return <Suspense><Inner/></Suspense>; }
