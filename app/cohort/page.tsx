"use client";
import { useStore } from "@/components/store";
import { BuyButton, Price } from "@/components/ui";
export default function Cohort(){
  const {s}=useStore();
  return <section><div className="wrap">
    <p className="eyebrow">Cohort / Challenge</p>
    <h1>Learn with a group for one month.</h1>
    <p className="lead">Watching lessons alone is easy to postpone. In the cohort, Sam teaches you live every week
    for one month, and you move with other students: weekly teaching sessions, weekly tasks, deadlines,
    feedback on your videos, and people who understand exactly where you are stuck.</p>
    {s.settings.cohortStart
      ? <p><span className="badge">Next cohort: {s.settings.cohortStart} to {s.settings.cohortEnd}</span></p>
      : <p><span className="badge">Next cohort dates will be announced soon</span></p>}
    <div className="grid">
      <div className="card"><h3>Weekly teaching with Sam</h3><p>Sam teaches the group live every week of the cohort month, so you can ask questions and get unstuck in real time.</p></div>
      <div className="card"><h3>Weekly tasks</h3><p>One clear assignment each week, based on the lessons, so you finish the month with real videos — not just notes.</p></div>
      <div className="card"><h3>Feedback</h3><p>Post your work in the cohort room and get corrections on your character, scenes, script and edit.</p></div>
      <div className="card"><h3>Accountability</h3><p>When you see other students posting their results, you will not want to be the one who did nothing this week.</p></div>
    </div>
    <div className="card cta-card" style={{marginTop:24}}><h3>Join the cohort — <Price product="cohort"/></h3>
      <p>One payment for the cohort month, including the weekly teaching sessions with Sam. Cohort dates are announced before each cohort starts. Cohort members also get the cohort room inside the platform.</p>
      <BuyButton product="cohort" label="Join the cohort"/></div>
  </div></section>;
}
