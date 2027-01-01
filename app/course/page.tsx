"use client";
import Link from "next/link";
import { useStore } from "@/components/store";
import { publishedLessons } from "@/lib/lessons";
import { LessonCard, SkeletonPage } from "@/components/ui";
import { signupHref, lessonPath } from "@/lib/gate";
export default function Course(){
  const {s,ready}=useStore();
  if(!ready) return <SkeletonPage label="Loading lessons…"/>;
  return <section><div className="wrap">
    <p className="eyebrow">Free Course</p>
    <h1>AI Video Creation Course — all {publishedLessons(s.lessons).length} video types</h1>
    <p className="lead">Every lesson is free to watch after you create a free account. Each one covers what the video type is,
    what it is used for, who it is for, and the step-by-step workflow.</p>
    {s.user
      ? <p><Link className="btn" href="/dashboard">Go to your dashboard</Link></p>
      : <p><Link className="btn" href={signupHref(lessonPath(publishedLessons(s.lessons)[0]?.slug||"talking-head-videos"))}>Create free account to watch</Link></p>}
    {publishedLessons(s.lessons).some(l=>!l.videoId) && <p className="form-status" role="note">
      <strong>Lesson videos are landing soon</strong> — the full written lessons are complete
      inside your free account, so you can start learning every workflow now.</p>}
    <div className="lesson-list">{publishedLessons(s.lessons).map(l=><LessonCard key={l.slug} lesson={l}/>)}</div>
    <div className="card cta-card" style={{marginTop:28}}>
      <h3>Want the prompts and guides for these lessons?</h3>
      <p>The lessons teach you the workflow. The Resources pack gives you the exact prompts and checklists to move faster,
      plus access to the student community.</p>
      <Link className="btn" href="/pricing">See Resources + Community</Link>
    </div>
  </div></section>;
}
