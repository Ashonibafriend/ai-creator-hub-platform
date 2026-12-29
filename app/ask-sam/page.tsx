"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useStore } from "@/components/store";
import { NeedLogin, SkeletonPage } from "@/components/ui";
import { freshSession } from "@/lib/supabase";
type Msg = { role: "user" | "assistant"; content: string };
const STARTERS = [
  "How do I keep my character consistent?",
  "How do I write a talking head script?",
  "What is the UGC script structure?",
  "How do I generate my video in Google Flow?",
];
export default function AskSam() {
  const { s, ready } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [copied, setCopied] = useState(-1);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);
  if (!ready) return <SkeletonPage label="Loading Ask Sam…" />;
  if (!s.user) return <NeedLogin what="Ask Sam" />;
  const paid = s.access.resources || s.access.cohort || s.access.private || s.user.role === "admin";
  async function ask(text: string) {
    const q = text.trim(); if (!q || busy) return;
    setError(""); setInput(""); setBusy(true);
    const next = [...msgs, { role: "user" as const, content: q }];
    setMsgs(next);
    try {
      const session = await freshSession();
      const res = await fetch("/api/ask-sam", { method: "POST",
        headers: { "Content-Type": "application/json",
          ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ question: q, history: msgs }) });
      const data = await res.json().catch(() => ({}));
      if (typeof data.remaining === "number") setRemaining(data.remaining);
      if (!res.ok) { setError(data.error || "Something went wrong. Try again."); }
      else setMsgs([...next, { role: "assistant", content: data.answer }]);
    } catch { setError("Network problem. Check your connection and try again."); }
    setBusy(false);
  }
  return <section><div className="wrap ask-sam-page">
    <div className="ask-sam-head">
      <img src="/logo-icon.png?v=9" alt="" width="52" height="52" style={{ borderRadius: "50%" }} />
      <div><h1>Ask Sam</h1>
      <p className="muted">Sam's knowledge assistant — ask anything about AI video creation.
      {paid ? " Paid account: 50 questions a day." : " Free account: 5 questions a day."}
      {remaining !== null && <> {remaining} left today.</>}</p></div>
    </div>
    <div className="ask-sam-thread" aria-live="polite">
      {msgs.length === 0 && <div className="card ask-sam-welcome">
        <p><strong>Welcome.</strong> I answer from Sam's lessons, step by step — scripts,
        characters, scenes, Google Flow generation and editing. Try one:</p>
        <div className="ask-sam-starters">{STARTERS.map(q =>
          <button key={q} type="button" className="chip" onClick={() => ask(q)}>{q}</button>)}</div>
      </div>}
      {msgs.map((m, i) => <div key={i} className={`ask-sam-msg ${m.role}`}>
        {m.role === "assistant" && <img src="/logo-icon.png?v=9" alt="" width="30" height="30"
          style={{ borderRadius: "50%", flexShrink: 0 }} />}
        <div className="ask-sam-bubble"><p>{m.content}</p>
          {m.role === "assistant" && <button type="button" className="btn ghost small"
            onClick={() => { navigator.clipboard?.writeText(m.content); setCopied(i); }}>
            {copied === i ? "Copied" : "Copy"}</button>}
        </div></div>)}
      {busy && <div className="ask-sam-msg assistant">
        <img src="/logo-icon.png?v=9" alt="" width="30" height="30" style={{ borderRadius: "50%" }} />
        <div className="ask-sam-bubble ask-sam-typing" aria-label="Ask Sam is typing">
          <span /><span /><span /></div></div>}
      <div ref={endRef} />
    </div>
    {error && <p className="field-error" role="alert">{error}{" "}
      {!paid && <Link href="/pricing">Unlock 50 a day</Link>}</p>}
    <form className="ask-sam-form" onSubmit={e => { e.preventDefault(); ask(input); }}>
      <label className="sr-only" htmlFor="ask-input">Your question for Ask Sam</label>
      <textarea id="ask-input" rows={2} value={input} maxLength={1000}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input); } }}
        placeholder="Ask about scripts, characters, Flow, editing…" />
      <button className="btn" type="submit" disabled={busy || !input.trim()}>Ask</button>
    </form>
    <p className="small muted">Answers come from Sam's lessons (Lessons 1–2 loaded; more added as
    Sam finishes each lesson). Not sure? Ask in the <Link href="/community">community</Link>.</p>
  </div></section>;
}
