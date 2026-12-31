"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useStore } from "@/components/store";
import { NeedLogin, SkeletonPage } from "@/components/ui";
import { freshSession } from "@/lib/supabase";

type Msg = { role: "user" | "assistant"; content: string };
type Chat = { id: string; title: string; messages: Msg[];
  createdAt: number; updatedAt: number };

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
function IconBack() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>;
}
function IconHistory() {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" />
    <path d="M12 7v5l3 2" /></svg>;
}
function IconNew() {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>;
}
function IconMic() {
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="2.5" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5" /></svg>;
}
function IconTrash() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true">
    <path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" /></svg>;
}

export default function AskSam() {
  const { s, ready } = useStore();
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [copied, setCopied] = useState(-1);
  const [recentOpen, setRecentOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState("");
  const recognitionRef = useRef<any>(null);
  const voiceBaseRef = useRef("");
  const voiceFinalRef = useRef("");
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const userKey = s.user ? ((s.user as { id?: string }).id || s.user.email) : "";
  const storageKey = userKey ? `ask-sam-chats:${userKey}` : "";

  // Recent chats live on this device, per account (ChatGPT-style).
  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setChats(parsed.filter(c =>
        c && typeof c.id === "string" && Array.isArray(c.messages)));
    } catch { /* corrupted storage: start clean */ }
  }, [storageKey]);

  function persist(next: Chat[]) {
    setChats(next);
    try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* storage full/blocked: chat still works in-session */ }
  }
  function saveChat(id: string, messages: Msg[]) {
    const first = messages.find(m => m.role === "user")?.content || "New chat";
    const title = first.length > 60 ? first.slice(0, 60) + "…" : first;
    const now = Date.now();
    const existing = chats.find(c => c.id === id);
    const chat: Chat = { id, title, messages,
      createdAt: existing?.createdAt ?? now, updatedAt: now };
    persist([chat, ...chats.filter(c => c.id !== id)]
      .sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 50));
  }

  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  // Stop voice recognition if the student leaves mid-dictation.
  useEffect(() => () => { try { recognitionRef.current?.abort(); } catch {} }, []);

  // Auto-grow the typing box; no native scrollbar arrows.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 140) + "px";
    el.style.overflowY = el.scrollHeight > 140 ? "auto" : "hidden";
  }, [input]);

  if (!ready) return <SkeletonPage label="Loading Ask Sam…" />;
  if (!s.user) return <NeedLogin what="Ask Sam" />;
  const paid = s.access.resources || s.access.cohort || s.access.private || s.user.role === "admin";
  const dailyLimit = paid ? 50 : 5;

  // Voice typing (Sam, 2026-12-31): free browser speech recognition —
  // tap mic, speak like a voice note, words fill the box live, student
  // edits then sends. Never auto-sends, no audio stored, ₦0. Chrome
  // Android/desktop support it; unsupported browsers keep typing.
  function stopVoice() {
    try { recognitionRef.current?.stop(); } catch {}
    setListening(false);
  }
  function toggleVoice() {
    if (listening) { stopVoice(); return; }
    const SR = (window as any).SpeechRecognition
      || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setVoiceMsg("Voice typing isn't supported in this browser — "
        + "try Chrome, or type your question below.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-NG"; // Nigerian English; browsers fall back if absent
    rec.interimResults = true;
    rec.continuous = true;
    voiceBaseRef.current = input.trim() ? input.replace(/\s+$/, "") + " " : "";
    voiceFinalRef.current = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) voiceFinalRef.current += t;
        else interim += t;
      }
      setInput((voiceBaseRef.current + voiceFinalRef.current + interim)
        .slice(0, 1000));
    };
    rec.onerror = (e: any) => {
      setListening(false);
      if (e.error === "aborted") return;
      setVoiceMsg(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Microphone permission was blocked. Allow the mic in your "
            + "browser settings, or type your question."
        : e.error === "no-speech"
          ? "I didn't hear anything — tap the mic and speak again, "
            + "or type your question."
        : e.error === "audio-capture"
          ? "No microphone found on this device — type your question instead."
        : e.error === "network"
          ? "Voice typing needs a connection — check your network, "
            + "or type your question."
          : "Voice typing stopped — your words so far are in the box. "
            + "Tap the mic to continue, or type.");
    };
    rec.onend = () => {
      setListening(false);
      if (voiceFinalRef.current.trim())
        setVoiceMsg("Check your words, edit if needed, then tap send.");
    };
    recognitionRef.current = rec;
    setVoiceMsg("");
    try { rec.start(); setListening(true); }
    catch { setVoiceMsg("Voice typing couldn't start — type your question instead."); }
  }

  function newChat() {
    stopVoice(); setVoiceMsg("");
    setActiveId(null); setMsgs([]); setError(""); setCopied(-1);
    setRecentOpen(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }
  function openChat(chat: Chat) {
    stopVoice(); setVoiceMsg("");
    setActiveId(chat.id); setMsgs(chat.messages); setError(""); setCopied(-1);
    setRecentOpen(false);
  }
  function deleteChat(id: string) {
    persist(chats.filter(c => c.id !== id));
    if (id === activeId) { setActiveId(null); setMsgs([]); }
  }

  async function ask(text: string) {
    const q = text.trim(); if (!q || busy) return;
    stopVoice(); setVoiceMsg("");
    setError(""); setInput(""); setBusy(true);
    const id = activeId ?? (crypto.randomUUID?.() ??
      `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    if (!activeId) setActiveId(id);
    const history = msgs;
    const next = [...msgs, { role: "user" as const, content: q }];
    setMsgs(next); saveChat(id, next);
    try {
      const session = await freshSession();
      const res = await fetch("/api/ask-sam", { method: "POST",
        headers: { "Content-Type": "application/json",
          ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ question: q, history }) });
      const data = await res.json().catch(() => ({}));
      if (typeof data.remaining === "number") setRemaining(data.remaining);
      if (!res.ok) { setError(data.error || "Something went wrong. Try again."); }
      else {
        const done = [...next, { role: "assistant" as const, content: data.answer }];
        setMsgs(done); saveChat(id, done);
      }
    } catch { setError("Network problem. Check your connection and try again."); }
    setBusy(false);
  }

  return <section className="ask-sam-section"><div className="wrap ask-sam-page">
    <div className="ask-sam-card">
      <div className="ask-sam-bar">
        <Link href="/dashboard" className="ask-sam-icon-btn"
          aria-label="Back to your course dashboard"><IconBack /></Link>
        <Avatar size={42} />
        <div className="ask-sam-bar-text">
          <h1>Ask Sam</h1>
          <p><span className="ask-sam-online-dot" aria-hidden="true" />
            Online • {remaining !== null
              ? `${remaining} left today` : `${dailyLimit}/day`}</p>
        </div>
        <button type="button" className="ask-sam-icon-btn"
          aria-label="Recent chats" aria-expanded={recentOpen}
          onClick={() => setRecentOpen(true)}><IconHistory /></button>
        <button type="button" className="ask-sam-icon-btn"
          aria-label="New chat" onClick={newChat}><IconNew /></button>
      </div>

      <div className="ask-sam-thread" aria-live="polite" ref={threadRef}>
        {msgs.length === 0 && <>
          <div className="ask-sam-msg assistant">
            <Avatar size={28} />
            <div className="ask-sam-bubble">
              <p>Hi! I&apos;m Ask Sam — Sam&apos;s knowledge assistant.
              Ask me anything about AI video creation: scripts, characters,
              scenes, Google Flow generation and editing.</p>
            </div>
          </div>
          <div className="ask-sam-starters" aria-label="Suggested questions">
            {STARTERS.map(q =>
              <button key={q} type="button" className="ask-sam-starter"
                disabled={busy} onClick={() => ask(q)}>{q}</button>)}
          </div>
        </>}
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

      {(listening || voiceMsg) && <p className="ask-sam-voice-status" role="status">
        {listening
          ? <><span className="ask-sam-listening-dot" aria-hidden="true" />
            Listening… speak now, tap the mic to stop</>
          : voiceMsg}</p>}

      <form className="ask-sam-form" onSubmit={e => { e.preventDefault(); ask(input); }}>
        <label className="sr-only" htmlFor="ask-input">Your question for Ask Sam</label>
        <textarea id="ask-input" ref={inputRef} rows={1} value={input} maxLength={1000}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input); } }}
          placeholder={listening ? "Listening…" : "Ask anything… or tap the mic"} />
        <button type="button"
          className={`ask-sam-mic${listening ? " listening" : ""}`}
          aria-label={listening ? "Stop voice typing" : "Ask by voice"}
          aria-pressed={listening}
          title={listening ? "Tap to stop" : "Ask by voice"}
          onClick={toggleVoice}><IconMic /></button>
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

      {recentOpen && <div className="ask-sam-recent-backdrop"
        onClick={() => setRecentOpen(false)}>
        <div className="ask-sam-recent" role="dialog" aria-modal="true"
          aria-label="Recent chats" onClick={e => e.stopPropagation()}>
          <div className="ask-sam-recent-head">
            <h2>Recent chats</h2>
            <button type="button" className="ask-sam-icon-btn"
              aria-label="Close recent chats"
              onClick={() => setRecentOpen(false)}>✕</button>
          </div>
          <button type="button" className="ask-sam-recent-new" onClick={newChat}>
            <IconNew /> New chat</button>
          {chats.length === 0
            ? <p className="ask-sam-recent-empty">No chats yet. Ask your first
              question and it will show up here.</p>
            : <ul className="ask-sam-recent-list">
              {chats.map(c => <li key={c.id}
                className={c.id === activeId ? "current" : ""}>
                <button type="button" className="ask-sam-recent-item"
                  onClick={() => openChat(c)}>
                  <span className="ask-sam-recent-title">{c.title}</span>
                  <span className="ask-sam-recent-date">
                    {new Date(c.updatedAt).toLocaleDateString(undefined,
                      { day: "numeric", month: "short" })}</span>
                </button>
                <button type="button" className="ask-sam-recent-delete"
                  aria-label={`Delete chat: ${c.title}`}
                  onClick={() => deleteChat(c.id)}><IconTrash /></button>
              </li>)}
            </ul>}
        </div>
      </div>}
    </div>
  </div></section>;
}
