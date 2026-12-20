"use client";
import Link from "next/link";
import { useStore } from "@/components/store";
import { NeedLogin } from "@/components/ui";
export default function CohortRoom(){
  const {s}=useStore();
  if(!s.user) return <NeedLogin what="enter the cohort room"/>;
  if(!s.access.cohort) return <section><div className="wrap">
    <h1>Cohort room</h1>
    <p className="lead">This room is for cohort members: weekly teaching session times with Sam, weekly tasks and feedback.</p>
    <p><Link className="btn" href="/cohort">See the 1-month cohort</Link></p></div></section>;
  const weeks=[
    ["Week 1","Foundations: talking head + UGC. Create your character and post your first video."],
    ["Week 2","Product videos: demonstration, comedy skit and cinematic advert practice."],
    ["Week 3","Story: short drama scenes and 3D cartoon practice. Keep characters consistent."],
    ["Week 4","Finish and publish: voice-over/YouTube, music adverts, animation. Post your best work."],
  ];
  return <section><div className="wrap">
    <h1>Cohort room</h1>
    <p className="lead">✓ You are in{s.settings.cohortStart?` — ${s.settings.cohortStart} to ${s.settings.cohortEnd}`:""}.
    Do the weekly task, post your work, and encourage somebody else.</p>
    <div className="grid">{weeks.map(([t,d])=><div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
    <div className="card" style={{marginTop:20}}><h3>Your cohort checklist</h3>
      <ul><li>Watch the lessons for this week</li><li>Create and post your task video</li>
      <li>Comment on two other students&apos; work</li><li>Bring your questions to the live session</li></ul>
      <p><Link className="btn" href="/community">Go to the community</Link></p></div>
  </div></section>;
}
