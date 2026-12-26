"use client";
// Onboarding (Sam approved 2026-12-20, redesigned same day per his
// instruction): questions ONE at a time, selecting an answer automatically
// moves to the next question, and students are never shown how many
// questions there are — no counts, dots or percentages anywhere.
// Answers personalise "Your path" on the dashboard; editable in Profile.
// UI UX Pro Max guidance applied: Skip + Back always available, immediate
// selection feedback, 150–300ms transitions, reduced-motion respected,
// large touch targets, SVG icons (no emoji).
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNext } from "@/lib/gate";
import { useStore } from "@/components/store";
import { NeedLogin } from "@/components/ui";
import { GOALS, LEVELS, WEEKLY_TIME, goalInfo } from "@/lib/features";
import {
  IconArrowLeft, IconAward, IconBook, IconCalendar, IconChart, IconCheck,
  IconCheckCircle, IconChevronRight, IconClock, IconPlay, IconTarget,
  IconUser, IconUsers,
} from "@/components/icons";

type Icon = (p: { size?: number }) => React.ReactNode;
interface Option { value: string; label: string; sub: string; icon: Icon }
interface Question {
  key: "goal" | "level" | "weeklyTime";
  heading: (first: string) => string;
  sub: string;
  options: Option[];
}

const GOAL_META: Record<string, { sub: string; icon: Icon }> = {
  money: { sub: "Formats businesses pay for", icon: IconChart },
  channel: { sub: "Grow an audience that watches", icon: IconPlay },
  client: { sub: "Deliver videos for businesses", icon: IconUsers },
  brand: { sub: "Build your name and your face", icon: IconUser },
};
const LEVEL_META: Record<string, { sub: string; icon: Icon }> = {
  "Complete beginner": { sub: "Starting from zero — perfect", icon: IconBook },
  "Some experience": { sub: "You've made a few videos", icon: IconChart },
  "Advanced": { sub: "You create regularly already", icon: IconAward },
};
const TIME_META: Record<string, { sub: string; icon: Icon }> = {
  "Under 2 hours a week": { sub: "Small steps, steady progress", icon: IconClock },
  "2–5 hours a week": { sub: "A solid weekly rhythm", icon: IconCalendar },
  "5+ hours a week": { sub: "Full speed — let's build", icon: IconTarget },
};

const QUESTIONS: Question[] = [
  {
    key: "goal",
    heading: first => `Welcome, ${first}. What are you here for?`,
    sub: "Tap one — we'll put the right lessons in front of you first.",
    options: GOALS.map(g => ({ value: g.id, label: g.label, ...GOAL_META[g.id] })),
  },
  {
    key: "level",
    heading: () => "Where are you starting from?",
    sub: "Be honest — it only changes how we guide you.",
    options: LEVELS.map(l => ({ value: l, label: l, ...LEVEL_META[l] })),
  },
  {
    key: "weeklyTime",
    heading: () => "How much time can you give it?",
    sub: "Consistency beats intensity. Pick what is realistic for you.",
    options: WEEKLY_TIME.map(t => ({ value: t, label: t, ...TIME_META[t] })),
  },
];

function Inner() {
  const params = useSearchParams(); const next = safeNext(params.get("next"));
  const { s, set } = useStore(); const router = useRouter();
  const [answers, setAnswers] = useState({
    goal: s.onboarding?.goal || "",
    level: s.onboarding?.level || "",
    weeklyTime: s.onboarding?.weeklyTime || "",
  });
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<"question" | "done">("question");
  const [flash, setFlash] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const firstRender = useRef(true);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus({ preventScroll: true });
  }, [step, phase]);

  if (!s.user) return <NeedLogin what="set up your learning path" />;
  const first = s.user.name.split(" ")[0];
  const q = QUESTIONS[step];

  const reduced = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const select = (value: string) => {
    if (busy.current) return;
    busy.current = true;
    setAnswers(a => ({ ...a, [q.key]: value }));
    setFlash(value);
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(10);
    const flashMs = reduced() ? 60 : 280;
    const slideMs = reduced() ? 0 : 200;
    timers.current.push(setTimeout(() => {
      setLeaving(true);
      timers.current.push(setTimeout(() => {
        setDir("fwd");
        if (step < QUESTIONS.length - 1) setStep(step + 1);
        else setPhase("done");
        setFlash(""); setLeaving(false); busy.current = false;
      }, slideMs));
    }, flashMs));
  };

  const back = () => {
    if (busy.current) return;
    setDir("back");
    if (phase === "done") setPhase("question");
    else if (step > 0) setStep(step - 1);
  };

  const finish = () => {
    set(x => ({ ...x, onboarding: { ...answers, done: true, skipped: false } }));
    router.push(next || "/dashboard");
  };
  const skip = () => {
    set(x => ({ ...x, onboarding: { ...answers, done: false, skipped: true } }));
    router.push(next || "/dashboard");
  };

  const onKeys = (e: React.KeyboardEvent) => {
    if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) return;
    const idx = optionRefs.current.findIndex(el => el === document.activeElement);
    if (idx < 0) return;
    e.preventDefault();
    const n = optionRefs.current.length;
    const next = (e.key === "ArrowDown" || e.key === "ArrowRight")
      ? (idx + 1) % n : (idx - 1 + n) % n;
    optionRefs.current[next]?.focus();
  };

  const goalLabel = GOALS.find(g => g.id === answers.goal)?.label;

  return (
    <section className="ob-shell">
      <div className="ob-top">
        {(step > 0 || phase === "done")
          ? <button type="button" className="ob-back" onClick={back}>
              <IconArrowLeft size={18} /> Back</button>
          : <span className="ob-back-spacer" aria-hidden="true" />}
        <span className="ob-brand">AI Creator <span>Hub</span></span>
        <button type="button" className="ob-skip" onClick={skip}>Skip for now</button>
      </div>

      <div className="ob-stage">
        {phase === "question" ? (
          <div key={q.key} data-dir={dir}
            className={"ob-card" + (leaving ? " ob-leaving" : "")}>
            <h1 ref={headingRef} tabIndex={-1} className="ob-heading">
              {q.heading(first)}</h1>
            <p className="ob-sub">{q.sub}</p>
            <div className="ob-options" role="group" aria-label={q.heading(first)}
              onKeyDown={onKeys}>
              {q.options.map((o, i) => {
                const selected = flash === o.value ||
                  (flash === "" && answers[q.key] === o.value && dir === "back");
                const Icon = o.icon;
                return (
                  <button key={o.value} type="button"
                    ref={el => { optionRefs.current[i] = el; }}
                    className={"ob-option" + (selected ? " ob-selected" : "")}
                    aria-pressed={selected}
                    onClick={() => select(o.value)}>
                    <span className="ob-option-icon"><Icon size={24} /></span>
                    <span className="ob-option-text">
                      <span className="ob-option-label">{o.label}</span>
                      <span className="ob-option-sub">{o.sub}</span>
                    </span>
                    <span className="ob-option-end" aria-hidden="true">
                      {selected ? <IconCheck size={22} /> : <IconChevronRight size={20} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div key="done" data-dir={dir}
            className={"ob-card ob-done" + (leaving ? " ob-leaving" : "")}>
            <span className="ob-done-seal"><IconCheckCircle size={56} /></span>
            <h1 ref={headingRef} tabIndex={-1} className="ob-heading">
              Your path is ready, {first}</h1>
            {goalInfo(answers.goal) && <p className="ob-sub">{goalInfo(answers.goal)!.why}</p>}
            <div className="ob-summary" aria-label="Your answers">
              {[goalLabel, answers.level, answers.weeklyTime].filter(Boolean)
                .map(v => <span key={v} className="badge">{v}</span>)}
            </div>
            <button type="button" className="btn ob-cta" onClick={finish}>
              {next ? "Go to my lesson" : "Go to my dashboard"}</button>
            <p className="small muted">You can change these answers anytime in your profile.</p>
          </div>
        )}
      </div>
    </section>
  );
}
export default function Onboarding() { return <Suspense><Inner/></Suspense>; }
