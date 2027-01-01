"use client";
// Dashboard-first: a logged-in student landing on "/" goes straight to their
// progress dashboard; the lecturer/admin goes straight to the KPI dashboard.
// Public visitors (not logged in) see the marketing home page below.
// Demo mode reads the user from localStorage, so this runs after mount;
// in production the same redirect should happen server-side from the
// Supabase session (student -> /dashboard, admin -> /admin).
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/store";
import { publishedLessons } from "@/lib/lessons";
import { LessonCard, Reveal } from "@/components/ui";
import { signupHref, lessonPath } from "@/lib/gate";
export default function Home(){
  const {s,ready}=useStore();
  const router=useRouter();
  useEffect(()=>{
    if(ready && s.user) router.replace(s.user.role==="admin" ? "/admin" : "/dashboard");
  },[ready,s.user,router]);
  if(!ready || s.user) return <section><div className="wrap">
    <p className="lead" role="status">{s.user ? "Opening your dashboard…" : "Loading…"}</p>
  </div></section>;
  return <>
  <div className="hero"><div className="wrap hero-grid">
    <Reveal>
    <p className="eyebrow">AI Creator Hub · Free Course</p>
    <h1>Learn how to create videos with AI — all {publishedLessons(s.lessons).length} types, step by step.</h1>
    <p className="lead">Talking head videos, UGC, product demos, cinematic adverts, short drama, 3D cartoons and more.
    The full course is free with a free account. You only pay if you want the ready-made prompts, the guides, and the student community.</p>
    <p className="cta-row"><Link className="btn" href={signupHref(lessonPath(s.lessons[0]?.slug||"talking-head-videos"))}>Create free account — watch all {publishedLessons(s.lessons).length} lessons free</Link>
    <Link className="btn ghost" href="/course">See the {publishedLessons(s.lessons).length} lessons</Link></p>
    <p className="small muted">No camera. No actors. No studio. Just your phone, AI tools, and a clear workflow.</p>
    <p className="trust-line">{publishedLessons(s.lessons).length} free lessons with a free account · prompts &amp; guides inside · built by Sam, a working AI video creator</p>
    </Reveal>
    <Reveal delay={120}><div className="hero-collage" aria-hidden="true">
      {[1,5,2,6].map(n=><img key={n} src={`/images/lessons/hero-${n}.jpg`} alt="" loading={n===1?"eager":"lazy"}/>)}
    </div></Reveal>
  </div></div>
  <section><div className="wrap">
    <Reveal><h2>What you will learn</h2>
    <p>Every lesson follows the same simple structure: what it is, why it matters, who it is for, and the exact step-by-step workflow to create it.</p></Reveal>
    <div className="lesson-list">{publishedLessons(s.lessons).map(l=><LessonCard key={l.slug} lesson={l}/>)}</div>
    <p className="section-cta"><Link className="btn" href={signupHref(lessonPath(s.lessons[0]?.slug||"talking-head-videos"))}>Create free account — start Lesson 1</Link></p>
  </div></section>
  <section className="section-warm"><div className="wrap"><Reveal>
    <h2>How it works</h2>
    <div className="grid">
      <div className="card"><h3>1. Learn free</h3><p>Create a free account and watch all {publishedLessons(s.lessons).length} lessons. Nothing is hidden — the teaching itself is free.</p></div>
      <div className="card"><h3>2. Get the shortcuts</h3><p>Unlock the prompt packs and guides for every lesson, so you copy, paste, and get results faster instead of guessing.</p>
      <Link href="/pricing">See Resources + Community →</Link></div>
      <div className="card"><h3>3. Learn with people</h3><p>Inside the community, students post their first results, ask questions and help each other. One person&apos;s win encourages everybody.</p>
      <Link href="/community">Visit the community →</Link></div>
    </div>
    <h2 style={{marginTop:36}}>Want to go further?</h2>
    <div className="grid grid-2">
      <div className="card"><h3>1-Month Cohort / Challenge</h3><p>Learn with a group for one month, with weekly teaching sessions with Sam, weekly tasks and feedback on your videos.</p><Link href="/cohort">See the cohort →</Link></div>
      <div className="card"><h3>Private 1-on-1 Lessons</h3><p>Work directly with Sam on your own videos and your own questions.</p><Link href="/private">See private lessons →</Link></div>
    </div>
    <p className="small muted" style={{marginTop:24}}>This course teaches a skill. It does not promise income — what you earn depends on the work you put in and the market you serve.</p>
    </Reveal></div></section></>;
}
