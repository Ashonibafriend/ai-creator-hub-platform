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
function Avatar({ size }: { size: number }) {
  return <img src="/logo-icon.png?v=9" alt="" width={size} height={size}
    className="ask-sam-avatar" style={{ width: size, height: size }} />;
}
export default function AskSam() {
  const { s, ready } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [copied, setCopied] = useState(-1);
  const threadRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);
  if (!ready) return <SkeletonPage label="Loading Ask Sam…" />;
  if (!s.user) return <NeedLogin what="Ask Sam" />;
  const paid = s.access.resources || s.access.cohort || s.access.private || s.user.role === "admin";
  const dailyLimit = paid ? 50 : 5;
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
  return <section className="ask-sam-section"><div className="wrap ask-sam-page">
    <div className="ask-sam-card">
      <div className="ask-sam-bar">
        <Avatar size={46} />
        <div className="ask-sam-bar-text">
          <h1>Ask Sam</h1>
          <p><span className="ask-sam-online-dot" aria-hidden="true" />
            Online • Ready to help</p>
        </div>
        <span className="ask-sam-limit"
          aria-label={remaining !== null
            ? `${remaining} questions left today`
            : `${paid ? "Paid" : "Free"} account: ${dailyLimit} questions a day`}>
          {remaining !== null ? `${remaining} left today` : `${dailyLimit}/day`}
        </span>
      </div>

      <div className="ask-sam-thread" aria-live="polite" ref={threadRef}>
        {msgs.length === 0 && <div className="ask-sam-msg assistant">
          <Avatar size={28} />
          <div className="ask-sam-bubble">
            <p>Hi! I&apos;m Ask Sam — Sam&apos;s knowledge assistant.
            Ask me anything about AI video creation: scripts, characters,
            scenes, Google Flow generation and editing.</p>
          </div>
        </div>}
        {msgs.map((m, i) => <div key={i} className={`ask-sam-msg ${m.role}`}>
          {m.role === "assistant" && <Avatar size={28} />}
          <div className="ask-sam-bubble"><p>{m.content}</p>
            {m.role === "assistant" && <button type="button" className="ask-sam-copy"
              onClick={() => { navigator.clipboard?.writeText(m.content); setCopied(i); }}>
              {copied === i ? "Copied" : "Copy"}</button>}
          </div></div>)}
        {busy && <div className="ask-sam-msg assistant">
          <Avatar size={28} />
          <div className="ask-sam-bubble ask-sam-typing" aria-label="Ask Sam is typing">
            <span className="ask-sam-dots" aria-hidden="true"><span /><span /><span /></span>
            <span className="ask-sam-typing-text">Ask Sam is typing…</span>
          </div></div>}
      </div>

      {error && <p className="field-error ask-sam-error" role="alert">{error}{" "}
        {!paid && <Link href="/pricing">Unlock 50 a day</Link>}</p>}

      <div className="ask-sam-chips" aria-label="Suggested questions">
        {STARTERS.map(q =>
          <button key={q} type="button" className="ask-sam-chip" disabled={busy}
            onClick={() => ask(q)}>{q}</button>)}
      </div>

      <form className="ask-sam-form" onSubmit={e => { e.preventDefault(); ask(input); }}>
        <label className="sr-only" htmlFor="ask-input">Your question for Ask Sam</label>
        <textarea id="ask-input" rows={1} value={input} maxLength={1000}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input); } }}
          placeholder="Ask anything…" />
        <button className="ask-sam-send" type="submit" aria-label="Send question"
          disabled={busy || !input.trim()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z" />
          </svg>
        </button>
      </form>
      <p className="ask-sam-note">Answers come from Sam&apos;s lessons (Lessons 1–2 loaded;
      more added as Sam finishes each lesson). Not sure? Ask in the{" "}
      <Link href="/community">community</Link>.</p>
    </div>
  </div></section>;
}
