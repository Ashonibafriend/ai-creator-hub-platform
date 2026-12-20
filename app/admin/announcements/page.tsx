"use client";
// Announcements (owner tool): IN-APP ONLY. Sam rejected reminder/email
// systems over cost, so announcements appear on the student dashboard
// and never send email. Target by segment; students can dismiss.
import { useState } from "react";
import { AdminShell } from "@/components/admin";
import { useStore, uid } from "@/components/store";
import { SEGMENTS, Segment, announcementLive } from "@/lib/owner";
import { IconCheck, IconMegaphone } from "@/components/icons";

const TARGETS = SEGMENTS.filter(x => x.id !== "inactive");
export default function AdminAnnouncements() {
  const { s, set } = useStore();
  const [editId, setEditId] = useState("");
  const [title, setTitle] = useState(""); const [body, setBody] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");

  const reset = () => { setEditId(""); setTitle(""); setBody(""); setSegment("all"); setExpiresAt(""); };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) { setError("Give the announcement a title and a message."); return; }
    setError("");
    if (editId) {
      set(x => ({ ...x, announcements: x.announcements.map(a => a.id === editId
        ? { ...a, title: title.trim(), body: body.trim(), segment, expiresAt } : a),
        // Edited announcement shows again even to students who dismissed the old one.
        dismissedAnnouncements: x.dismissedAnnouncements.filter(id => id !== editId) }));
      setNotice("Announcement updated. Students in the segment see it on their dashboard.");
    } else {
      set(x => ({ ...x, announcements: [{ id: uid(), title: title.trim(), body: body.trim(),
        segment, expiresAt, active: true, createdAt: new Date().toISOString() },
        ...x.announcements] }));
      setNotice("Announcement published to the dashboard. No email was sent.");
    }
    reset();
  };
  const startEdit = (id: string) => {
    const a = s.announcements.find(x => x.id === id); if (!a) return;
    setEditId(id); setTitle(a.title); setBody(a.body); setSegment(a.segment); setExpiresAt(a.expiresAt);
    setNotice("");
  };

  return <AdminShell title="Announcements">
    <p className="lead"><IconMegaphone size={18} /> Messages that show on students&apos;
      dashboards — new lesson, cohort starting, price change. <strong>In-app only:
      no email is ever sent</strong>, so this costs nothing to run.</p>
    <div className="card" style={{ marginBottom: 20 }}>
      <h3>{editId ? "Edit announcement" : "New announcement"}</h3>
      <form noValidate onSubmit={save}>
        <label htmlFor="ann-title">Title</label>
        <input id="ann-title" value={title} onChange={e => setTitle(e.target.value)}
          placeholder="e.g. New cohort starts soon" />
        <label htmlFor="ann-body">Message</label>
        <textarea id="ann-body" rows={3} value={body} onChange={e => setBody(e.target.value)}
          placeholder="Write it the way you would say it to your students." />
        <div className="form-grid">
          <div><label htmlFor="ann-segment">Who sees it</label>
            <select id="ann-segment" value={segment} onChange={e => setSegment(e.target.value as Segment)}>
              {TARGETS.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select></div>
          <div><label htmlFor="ann-expiry">Stop showing after (optional)</label>
            <input id="ann-expiry" type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} /></div>
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <p><button className="btn" type="submit">
          {editId ? "Save changes" : "Publish announcement"}</button>
          {editId && <> <button type="button" className="btn ghost" onClick={reset}>Cancel edit</button></>}</p>
      </form>
      {notice && <p className="form-status" role="status">{notice}</p>}
    </div>

    <h2>Your announcements</h2>
    {s.announcements.length === 0
      ? <div className="empty"><p><strong>No announcements yet.</strong></p>
          <p>Publish your first one above — students see it next time they open their dashboard.</p></div>
      : s.announcements.map(a => <article className="card" key={a.id} style={{ marginBottom: 14 }}>
        <p style={{ marginTop: 0 }}><strong>{a.title}</strong>{" "}
          {a.example && <span className="badge lock">Example</span>}{" "}
          {announcementLive(a)
            ? <span className="badge"><IconCheck size={13} /> Live</span>
            : <span className="badge lock">{a.active ? "Expired" : "Switched off"}</span>}</p>
        <p>{a.body}</p>
        <p className="small muted">Segment: {TARGETS.find(t => t.id === a.segment)?.label || a.segment}
          {a.expiresAt && <> · until {a.expiresAt}</>} · created {a.createdAt.slice(0, 10)}</p>
        <p><button type="button" className="btn ghost small" onClick={() => startEdit(a.id)}>Edit</button>{" "}
          <button type="button" className="btn ghost small"
            onClick={() => set(x => ({ ...x, announcements: x.announcements.map(y =>
              y.id === a.id ? { ...y, active: !y.active } : y) }))}>
            {a.active ? "Switch off" : "Switch on"}</button></p>
      </article>)}
    <p className="small muted">Students can dismiss an announcement; it stays dismissed for them.
      Editing one shows it again. Live segment targeting is enforced by database rules.</p>
  </AdminShell>;
}
