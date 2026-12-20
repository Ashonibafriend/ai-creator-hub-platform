"use client";
// Lecturer feedback queue: Sam reviews paid students' assignment videos,
// writes feedback, marks reviewed, optionally features a Win.
import { useState } from "react";
import { useStore } from "@/components/store";
import { AdminShell } from "@/components/admin";
import { IconAward, IconCheck } from "@/components/icons";
export default function AdminSubmissions() {
  const { s, set } = useStore();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [savedId, setSavedId] = useState("");
  const pending = s.submissions.filter(x => x.status === "pending");
  const list = [...(filter === "pending" ? pending : s.submissions)]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const save = (id: string) => {
    const fb = (drafts[id] ?? s.submissions.find(x => x.id === id)?.feedback ?? "").trim();
    set(x => ({ ...x, submissions: x.submissions.map(m => m.id === id
      ? { ...m, feedback: fb, status: "reviewed" as const, reviewedAt: new Date().toISOString() } : m) }));
    setSavedId(id); setFilter("all"); // keep the card + confirmation visible
  };
  const toggleFeature = (id: string) =>
    set(x => ({ ...x, submissions: x.submissions.map(m =>
      m.id === id ? { ...m, featured: !m.featured } : m) }));
  return <AdminShell title="Assignment submissions">
    <p className="lead">{pending.length} waiting for feedback ·{" "}
      {s.submissions.length} total · {s.submissions.filter(x => x.featured).length} featured wins.
      Assignments are paid-students-only; example submissions are labelled.</p>
    <p>
      <button className={`btn small${filter === "pending" ? "" : " ghost"}`}
        aria-pressed={filter === "pending"} onClick={() => setFilter("pending")}>
        Waiting ({pending.length})</button>{" "}
      <button className={`btn small${filter === "all" ? "" : " ghost"}`}
        aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
        All submissions</button>
    </p>
    {list.length === 0
      ? <div className="empty"><p><strong>Nothing here.</strong></p>
          <p>{filter === "pending" ? "Every submission has feedback. Well done."
            : "No submissions yet — they appear here when paid students submit."}</p></div>
      : list.map(m => {
        const lesson = s.lessons.find(l => l.slug === m.lessonSlug);
        return <article className="card" key={m.id} style={{ marginBottom: 16 }}>
          <p style={{ margin: 0 }}>
            <span className={m.status === "reviewed" ? "badge" : "badge lock"}>
              {m.status === "reviewed" ? "Feedback given" : "Pending feedback"}</span>
            {m.featured && <> <span className="badge"><IconAward size={13} /> Featured win</span></>}
            {m.example && <> <span className="badge lock">Example submission</span></>}
          </p>
          <h3>{lesson ? `Lesson ${lesson.n} — ${lesson.title}` : m.lessonSlug}</h3>
          <p className="small muted">By {m.studentName} ({m.email}) ·{" "}
            {new Date(m.createdAt).toLocaleString("en-NG")}</p>
          <p style={{overflowWrap:"anywhere"}}><a href={m.url} target="_blank" rel="noreferrer">Watch submitted video →</a><br/><span className="small muted">{m.url}</span></p>
          {m.note && <p><strong>Student note:</strong> {m.note}</p>}
          <label htmlFor={`fb-${m.id}`}>Your feedback</label>
          <textarea id={`fb-${m.id}`} value={drafts[m.id] ?? m.feedback}
            onChange={e => setDrafts(d => ({ ...d, [m.id]: e.target.value }))}
            placeholder="What worked, what to fix, what to try next…" />
          {savedId === m.id && <p className="form-status" role="status">
            <IconCheck size={15} /> Feedback saved — the student sees it on their lesson page.</p>}
          <p>
            <button className="btn small" onClick={() => save(m.id)}>
              Save feedback &amp; mark reviewed</button>{" "}
            <button className="btn ghost small" aria-pressed={m.featured}
              onClick={() => toggleFeature(m.id)}>
              <IconAward size={15} /> {m.featured ? "Remove from Wins" : "Feature as Win"}</button>
          </p>
        </article>;
      })}
  </AdminShell>;
}
