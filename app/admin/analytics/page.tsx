"use client";
// Funnel analytics (owner tool): visitors → signups → Lesson 1 complete →
// paid Resources → cohort, from first-party events in our own database.
// No third-party analytics, no tracking cookies, ₦0 running cost.
// Every bar carries its count and conversion % as text — never colour alone.
import { useState } from "react";
import { AdminShell } from "@/components/admin";
import { useStore, PRODUCTION } from "@/components/store";
import { funnelSteps } from "@/lib/owner";
import { IconChart } from "@/components/icons";

const RANGES = [{ days: 7, label: "Last 7 days" }, { days: 30, label: "Last 30 days" },
  { days: 0, label: "All time" }];
export default function AdminAnalytics() {
  const { s } = useStore();
  const [range, setRange] = useState(30);
  const steps = funnelSteps(s.events, range);
  const max = Math.max(1, ...steps.map(x => x.count));
  const exampleCount = s.events.filter(e => e.example).length;
  const realCount = s.events.length - exampleCount;

  return <AdminShell title="Funnel Analytics">
    <p className="lead"><IconChart size={18} /> Where students come from and where they
      drop off — counted from your own platform data, no paid analytics tool.</p>
    <div className="chip-row" role="group" aria-label="Date range">
      {RANGES.map(r => <button key={r.days} type="button" className="chip"
        aria-pressed={range === r.days} onClick={() => setRange(r.days)}>{r.label}</button>)}
    </div>
    <div className="card">
      <h3>Your funnel {!PRODUCTION && <span className="badge lock">Example events + this device</span>}</h3>
      {steps.map((step, i) => <div className="funnel-step" key={step.id}>
        <div className="bar-row">
          <span>{i + 1}. {step.label}</span>
          <span className="bar-track" role="img"
            aria-label={`${step.label}: ${step.count}`}>
            <span className={`bar-fill${i % 2 ? " tan" : ""}`}
              style={{ display: "block", width: `${Math.round(step.count / max * 100)}%` }} /></span>
          <strong>{step.count}</strong>
        </div>
        <p className="small muted funnel-meta">
          {i === 0
            ? "Everyone who viewed a public page in this period."
            : step.pctOfPrev === null
              ? "No previous-step activity in this period yet."
              : `${step.pctOfPrev}% of the previous step · ${step.pctOfFirst}% of all visitors.`}
        </p>
      </div>)}
      <p className="small muted">How to read it: the biggest drop between two steps is
        where to work first. Many visitors but few signups = the home/pricing page.
        Many signups but few Lesson 1 completions = the first lesson or onboarding.
        Many completions but few payments = the ₦1,500 offer page.</p>
    </div>
    <div className="kpi-grid">
      {!PRODUCTION && <div className="kpi"><div className="num">{exampleCount}</div>
        <div className="label">Example events (seeded for preview)</div></div>}
      <div className="kpi"><div className="num">{realCount}</div>
        <div className="label">{PRODUCTION ? "Real events recorded" : "Real events recorded on this device"}</div></div>
    </div>
    <p className="small muted">What is counted: public page views, free signups,
      lesson completions and purchases — stored in your own database
      (public.events) with no third-party trackers or advertising cookies.
      {!PRODUCTION && " Example events are removed before launch; then every number is a real student."}</p>
  </AdminShell>;
}
