"use client";
// Certificate of completion — zero per-certificate cost (Sam approved
// 2026-12-20 only if cheap): generated entirely in the student's browser
// (canvas PNG download + print-to-PDF). No paid service, no external fonts.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useStore, PRODUCTION } from "@/components/store";
import { certificateState, publishedLessons } from "@/lib/lessons";
import { NeedLogin, CopyButton } from "@/components/ui";
import { IconAward, IconCheck, IconDownload, IconShare } from "@/components/icons";

function makeId(email: string) {
  let h = 0; const seed = email + "|ai-creator-hub";
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return "ACH-" + new Date().getFullYear() + "-" + h.toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
}
export default function Certificate() {
  const { s, set, ready } = useStore();
  const [msg, setMsg] = useState("");
  const { total, done, allDone, earned } = certificateState(s.lessons, s.completed, !!s.certificate);
  useEffect(() => {
    if (ready && s.user && allDone && !s.certificate)
      set(x => ({ ...x, certificate: { id: makeId(s.user!.email), name: s.user!.name, issuedAt: new Date().toISOString() } }));
  }, [ready, s.user, allDone, s.certificate, set]);
  if (!s.user) return <NeedLogin what="see your certificate" />;
  if (!earned) return <section><div className="wrap form" style={{ maxWidth: 620 }}>
    <p className="eyebrow"><IconAward size={15} /> Certificate</p>
    <h1>Your certificate is {total - done} lesson{total - done === 1 ? "" : "s"} away</h1>
    <p className="lead">Finish all {total} lessons and your AI Creator Hub
      certificate unlocks here — free to download and share.</p>
    <div className="progress tall" role="progressbar" aria-valuenow={done} aria-valuemin={0}
      aria-valuemax={total} aria-label={`${done} of ${total} lessons completed`}>
      <div style={{ width: `${total ? done / total * 100 : 0}%` }} /></div>
    <p><strong>{done} of {total} lessons completed.</strong></p>
    <p><Link className="btn" href="/dashboard">Continue learning</Link></p>
    {!PRODUCTION && <div className="card"><h3>Demo preview shortcut</h3>
      <p className="small muted">For checking this page before launch only:</p>
      <button className="btn ghost small" onClick={() =>
        set(x => ({ ...x, completed: publishedLessons(x.lessons).map(l => l.slug) }))}>
        Demo: mark all {total} lessons complete</button></div>}
  </div></section>;

  const cert = s.certificate || { id: makeId(s.user.email), name: s.user.name, issuedAt: new Date().toISOString() };
  const dateStr = new Date(cert.issuedAt).toLocaleDateString("en-NG",
    { day: "numeric", month: "long", year: "numeric" });
  const shareText = `I completed the AI Creator Hub AI Video Creation Course — all ${total} lessons. Certificate ${cert.id}.`;
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  const downloadPng = () => {
    // Drawn locally on a canvas: ₦0 per certificate, works offline.
    const c = document.createElement("canvas"); c.width = 1600; c.height = 1131;
    const g = c.getContext("2d"); if (!g) return;
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1600, 1131);
    g.strokeStyle = "#4a2c17"; g.lineWidth = 10; g.strokeRect(48, 48, 1504, 1035);
    g.strokeStyle = "#c9a87c"; g.lineWidth = 3; g.strokeRect(78, 78, 1444, 975);
    g.textAlign = "center"; g.fillStyle = "#8a6a3f";
    g.font = "700 34px Georgia, serif"; g.fillText("A I   C R E A T O R   H U B", 800, 205);
    g.fillStyle = "#4a2c17"; g.font = "64px Georgia, serif";
    g.fillText("Certificate of Completion", 800, 320);
    g.fillStyle = "#6f6156"; g.font = "32px Georgia, serif";
    g.fillText("This is to certify that", 800, 425);
    g.fillStyle = "#4a2c17"; g.font = "bold 76px Georgia, serif";
    g.fillText(cert.name, 800, 545);
    g.fillStyle = "#241a12"; g.font = "34px Georgia, serif";
    g.fillText("has completed the AI Video Creation Course", 800, 645);
    g.fillText(`all ${total} lessons`, 800, 700);
    // Seal
    g.beginPath(); g.arc(800, 845, 62, 0, Math.PI * 2);
    g.fillStyle = "#faf6ef"; g.fill(); g.strokeStyle = "#8a6a3f"; g.lineWidth = 4; g.stroke();
    g.fillStyle = "#4a2c17"; g.font = "bold 30px Georgia, serif"; g.fillText("ACH", 800, 858);
    g.fillStyle = "#6f6156"; g.font = "28px Georgia, serif";
    g.fillText(`Issued ${dateStr}  ·  Certificate ID ${cert.id}`, 800, 985);
    const a = document.createElement("a");
    a.download = `ai-creator-hub-certificate-${cert.id}.png`;
    a.href = c.toDataURL("image/png"); a.click();
    setMsg("Certificate downloaded as a PNG image.");
  };
  return <section><div className="wrap">
    <p className="eyebrow no-print"><IconAward size={15} /> Certificate earned</p>
    <h1 className="no-print">Congratulations, {s.user.name.split(" ")[0]}!</h1>
    <div className="cert-sheet" role="img"
      aria-label={`Certificate of completion for ${cert.name}, AI Video Creation Course, issued ${dateStr}, ID ${cert.id}`}>
      <p className="cert-brand">AI CREATOR HUB</p>
      <h2>Certificate of Completion</h2>
      <p className="muted">This is to certify that</p>
      <p className="cert-name">{cert.name}</p>
      <p>has completed the <strong>AI Video Creation Course</strong> — all {total} lessons.</p>
      <p className="cert-seal" aria-hidden="true"><IconAward size={44} /></p>
      <p className="small muted">Issued {dateStr} · Certificate ID {cert.id}</p>
    </div>
    <div className="no-print" style={{ marginTop: 24 }}>
      <p>
        <button className="btn" onClick={downloadPng}><IconDownload size={17} /> Download certificate (PNG)</button>{" "}
        <button className="btn ghost" onClick={() => window.print()}>Print / save as PDF</button>
      </p>
      {msg && <p className="form-status" role="status"><IconCheck size={15} /> {msg}</p>}
      <h3><IconShare size={18} /> Share your achievement</h3>
      <p>
        <a className="btn ghost small" target="_blank" rel="noreferrer"
          href={`https://wa.me/?text=${encodeURIComponent(shareText + " " + shareUrl)}`}>Share on WhatsApp</a>{" "}
        <a className="btn ghost small" target="_blank" rel="noreferrer"
          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}>Share on X</a>{" "}
        <CopyButton text={`${shareText} ${shareUrl}`} label="Copy share text" />
      </p>
      <p className="small muted">Your certificate is generated free in your browser —
        no printing or service fees. Keep creating, and post your next video in the community.</p>
      <p><Link href="/dashboard">← Back to your dashboard</Link></p>
    </div>
  </div></section>;
}
