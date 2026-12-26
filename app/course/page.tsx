"use client";
import Link from "next/link";
import { useStore } from "@/components/store";
import { LessonCard } from "@/components/ui";
export default function Course(){
  const {s}=useStore();
  return <section><div className="wrap">
    <p className="eyebrow">Free Course</p>
    <h1>AI Video Creation Course — all nine video types</h1>
    <p className="lead">Every lesson is free to watch after you create a free account. Each one covers what the video type is,
    what it is used for, who it is for, and the step-by-step workflow.</p>
    <p><Link className="btn" href="/signup">Create free account</Link></p>
    {s.lessons.some(l=>!l.videoId) && <p className="form-status" role="note">
      <strong>Lesson videos are landing soon</strong> — the full written lessons are complete,
      so you can start learning every workflow now.</p>}
    <div className="lesson-list">{s.lessons.map(l=><LessonCard key={l.slug} lesson={l}/>)}</div>
    <div className="card cta-card" style={{marginTop:28}}>
      <h3>Want the prompts and guides for these lessons?</h3>
      <p>The lessons teach you the workflow. The Resources pack gives you the exact prompts and checklists to move faster,
      plus access to the student community.</p>
      <Link className="btn" href="/pricing">See Resources + Community</Link>
    </div>
  </div></section>;
}
