"use client";
import Link from "next/link";
import { BuyButton, Price } from "@/components/ui";
export default function PrivatePage(){
  return <section><div className="wrap">
    <p className="eyebrow">Private Lessons</p>
    <h1>Private 1-on-1 lessons with Sam.</h1>
    <p className="lead">For when you want direct help: your videos, your questions, your pace.
    We look at what you have made, fix what is not working, and plan your next videos together.</p>
    <div className="grid">
      <div className="card"><h3>Focused on you</h3><p>No general teaching. We work on your exact video type, your tools and your current level.</p></div>
      <div className="card"><h3>Honest feedback</h3><p>You will hear what is working and what to change — character, script, scenes, edit — in plain language.</p></div>
      <div className="card"><h3>A clear next step</h3><p>You leave each session knowing exactly what to create next and how.</p></div>
    </div>
    <div className="card cta-card" style={{marginTop:24}}><h3>Book a private lesson — <Price product="private"/></h3>
      <p>After payment, choose your session time on the My Sessions page.</p>
      <BuyButton product="private" label="Book a private lesson"/>{" "}
      <Link className="btn ghost" href="/my-sessions">My sessions</Link></div>
  </div></section>;
}
