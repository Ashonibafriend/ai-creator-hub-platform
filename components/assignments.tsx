"use client";
// Assignments with lecturer feedback — PAID ONLY (Sam's rule, 2026-12-20).
// Only Resources+Community students can submit or see submissions/wins.
// Free users see a locked teaser and the ₦1,500 unlock — no form, no data.
// Production: RLS on public.submissions enforces the same rule in Postgres.
import { useState } from "react";
import Link from "next/link";
import { useStore, uid } from "./store";
import { ASSIGNMENTS } from "@/lib/features";
import { naira } from "@/lib/config";
import { IconAward, IconCheck, IconCheckCircle, IconLock, IconSend } from "./icons";
import type { Lesson } from "@/lib/seed";

export function AssignmentPanel({ lesson, hideTeaser = false }: { lesson: Lesson; hideTeaser?: boolean }) {
  const { s, set } = useStore();
  const [url, setUrl] = useState(""); const [note, setNote] = useState("");
  const [error, setError] = useState(""); const [sent, setSent] = useState(false);
  const a = ASSIGNMENTS[lesson.slug] || { title:`Create your ${lesson.title} video`,
    prompt:"Make one video using this lesson's workflow, then submit the link for Sam's feedback.",
    checklist:["Follow the lesson workflow","Add captions","Export at 1080p"] };

  if (!s.access.resources) return hideTeaser ? null : (
    <div className="locked" role="note" style={{ marginTop: 28 }}>
      <p className="lock-icon" aria-hidden="true"><IconLock size={30} /></p>
      <h3>Lesson assignment — for Resources + Community students</h3>
      <p><strong>{a.title}.</strong> Paid students submit their video for this
        lesson and get feedback from Sam. Free students keep watching all
        lessons free — assignments and feedback are inside the unlock.</p>
      <p><Link className="btn" href="/pricing">
        Unlock assignments + feedback — {naira(s.settings.prices.resources)}</Link></p>
    </div>);

  const mine = s.submissions.filter(x => x.lessonSlug === lesson.slug && x.email === s.user?.email)
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    let ok = false;
    try { const u = new URL(url.trim()); ok = u.protocol === "https:" || u.protocol === "http:"; } catch {}
    if (!ok) { setError("Paste a valid video link, starting with https:// (YouTube, TikTok, Drive…)."); return; }
    setError("");
    set(x => ({ ...x, submissions: [{
      id: uid(), lessonSlug: lesson.slug, studentName: s.user!.name, email: s.user!.email,
      url: url.trim(), note: note.trim(), status: "pending" as const, feedback: "",
      featured: false, createdAt: new Date().toISOString(),
    }, ...x.submissions] }));
    setUrl(""); setNote(""); setSent(true);
  };
  return (
    <div className="card assignment" style={{ marginTop: 28 }}>
      <p className="eyebrow">Your assignment · paid students</p>
      <h3>{a.title}</h3>
      <p>{a.prompt}</p>
      <ul className="checklist">
        {a.checklist.map(c => <li key={c}><IconCheck size={16} /> {c}</li>)}
      </ul>
      <form noValidate onSubmit={submit}>
        <label htmlFor={`sub-url-${lesson.slug}`}>Link to your video</label>
        <input id={`sub-url-${lesson.slug}`} type="url" inputMode="url" autoComplete="off"
          placeholder="https://…" value={url} onChange={e => setUrl(e.target.value)}
          aria-invalid={!!error} aria-describedby={error ? `sub-err-${lesson.slug}` : undefined} />
        <label htmlFor={`sub-note-${lesson.slug}`}>Note for Sam (optional)</label>
        <textarea id={`sub-note-${lesson.slug}`} value={note} onChange={e => setNote(e.target.value)}
          placeholder="What should Sam look at? Where did you struggle?" />
        {error && <p className="field-error" id={`sub-err-${lesson.slug}`} role="alert">{error}</p>}
        {sent && <p className="form-status" role="status">
          <IconCheckCircle size={16} /> Submitted. Sam will review it and leave feedback here.</p>}
        <button className="btn" type="submit"><IconSend size={17} /> Submit for feedback</button>
      </form>
      {mine.length > 0 && <>
        <h3 style={{ marginTop: 24 }}>Your submissions for this lesson</h3>
        {mine.map(m => <article className="submission" key={m.id}>
          <p style={{ margin: 0 }}>
            <span className={m.status === "reviewed" ? "badge" : "badge lock"}>
              {m.status === "reviewed" ? "Feedback received" : "Pending feedback"}</span>
            {m.featured && <> <span className="badge"><IconAward size={13} /> Featured win</span></>}
            <span className="small muted"> · {new Date(m.createdAt).toLocaleDateString("en-NG")}</span>
          </p>
          <p style={{ margin: "6px 0" }}><a href={m.url} target="_blank" rel="noreferrer">{m.url}</a></p>
          {m.note && <p className="small muted">Your note: {m.note}</p>}
          {m.feedback && <div className="feedback"><strong>Feedback from Sam:</strong><p>{m.feedback}</p></div>}
        </article>)}
      </>}
    </div>);
}

export function WinsShowcase() {
  const { s } = useStore();
  if (!s.access.resources) return null; // wins are paid-only too
  const wins = s.submissions.filter(x => x.featured);
  if (!wins.length) return null;
  return <>
    <h2 style={{ marginTop: 36 }}>Student wins</h2>
    <div className="grid">
      {wins.map(w => {
        const lesson = s.lessons.find(l => l.slug === w.lessonSlug);
        return <article className="card" key={w.id}>
          <span className="badge"><IconAward size={13} /> Featured win</span>
          {w.example && <> <span className="badge lock">Example</span></>}
          <h3>{lesson ? `Lesson ${lesson.n} — ${lesson.title}` : "Student work"}</h3>
          <p className="small muted">By {w.studentName}</p>
          <p><a href={w.url} target="_blank" rel="noreferrer">Watch the video →</a></p>
          {w.feedback && <p className="small">“{w.feedback}”</p>}
        </article>;
      })}
    </div>
  </>;
}
