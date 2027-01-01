"use client";
// Assignments overview — PAID ONLY. Free users get the locked teaser only:
// no prompts list detail, no submissions, no wins.
import Link from "next/link";
import { useStore } from "@/components/store";
import { publishedLessons } from "@/lib/lessons";
import { NeedLogin } from "@/components/ui";
import { WinsShowcase } from "@/components/assignments";
import { ASSIGNMENTS } from "@/lib/features";
import { naira } from "@/lib/config";
import { IconAward, IconCheck, IconLock } from "@/components/icons";
export default function Assignments() {
  const { s } = useStore();
  if (!s.user) return <NeedLogin what="see your assignments" />;
  if (!s.access.resources) return <section><div className="wrap">
    <h1>Assignments &amp; feedback</h1>
    <div className="locked" role="note">
      <p className="lock-icon" aria-hidden="true"><IconLock size={30} /></p>
      <h3>Assignments are for Resources + Community students</h3>
      <p>Paid students get a practical assignment for every lesson, submit
        their video, and receive feedback from Sam — plus the prompt packs,
        guides and student community. Your {publishedLessons(s.lessons).length} lessons stay free either way.</p>
      <p><Link className="btn" href="/pricing">
        Unlock assignments + feedback — {naira(s.settings.prices.resources)}</Link></p>
    </div></div></section>;
  const mine = s.submissions.filter(x => x.email === s.user!.email);
  return <section><div className="wrap">
    <p className="eyebrow">Paid students</p>
    <h1>Assignments &amp; feedback</h1>
    <p className="lead">One practical assignment per lesson. Submit your video
      and Sam leaves feedback. {mine.length} submission{mine.length === 1 ? "" : "s"} so far
      {mine.some(m => m.status === "pending") &&
        <> · {mine.filter(m => m.status === "pending").length} waiting for feedback</>}.</p>
    <div className="assignment-list">
      {publishedLessons(s.lessons).map(l => {
        const subs = mine.filter(m => m.lessonSlug === l.slug);
        const reviewed = subs.some(m => m.status === "reviewed");
        const pending = subs.some(m => m.status === "pending");
        return <div className="lesson-row" key={l.slug}>
          <div className="grow">
            <p className="small muted" style={{ margin: 0 }}>Lesson {l.n} of {publishedLessons(s.lessons).length} · {l.title}
              {reviewed && <> · <span className="badge"><IconCheck size={13} /> Feedback received</span></>}
              {pending && <> · <span className="badge lock">Pending feedback</span></>}
              {subs.some(m => m.featured) && <> · <span className="badge"><IconAward size={13} /> Featured win</span></>}
            </p>
            <h3>{ASSIGNMENTS[l.slug]?.title || `Create your ${l.title} video`}</h3>
          </div>
          <Link className="btn small" href={`/learn/${l.slug}#assignment`}>
            {subs.length ? "View / submit again" : "Do assignment"}</Link>
        </div>;
      })}
    </div>
    <WinsShowcase />
  </div></section>;
}
