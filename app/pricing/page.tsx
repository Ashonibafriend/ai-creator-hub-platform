"use client";
import { Price, Reveal } from "@/components/ui";
import { CouponCheckout } from "@/components/owner";
import { PRODUCTS } from "@/lib/config";
import { useStore } from "@/components/store";
export default function Pricing(){
  const {s,ready}=useStore();
  const current=!ready||!s.user?null:s.access.private?"private":s.access.cohort?"cohort":s.access.resources?"resources":"free";
  const order=["free","resources","cohort","private"];
  const state=(id:string)=>!current?"":order.indexOf(id)===order.indexOf(current)?"current":order.indexOf(id)<order.indexOf(current)?"included":"upgrade";
  return <section><div className="wrap"><Reveal>
    <div className="price-panel">
    <p className="eyebrow" style={{textAlign:"center"}}>Resources + Community</p>
    <h1 style={{textAlign:"center"}}>Start growing today</h1>
    <p className="lead" style={{textAlign:"center"}}>The lessons are free with a free account. Choose how far you want to go.</p>
    <div className="price-grid">
      <div className="price-card"><h3>Free Course</h3><p className="price-amount">₦0 <span>forever</span></p>
        <p className="price-desc">For anyone starting AI video creation.</p>
        {state("free")==="current"?<button className="btn ghost price-cta" disabled>Current plan</button>:state("free")==="included"?<button className="btn ghost price-cta" disabled>Included</button>:<a className="btn ghost price-cta" href="/signup?next=%2Flearn%2Ftalking-head-videos">Create free account</a>}
        <div className="price-divider"/>
        <p className="price-includes">Includes:</p>
        <ul className="price-list"><li>All 9 lessons, free forever with a free account</li><li>Step-by-step workflow in every lesson</li><li>Track your progress</li></ul></div>
      <div className="price-card featured"><span className="price-badge">Best Value</span>
        <h3>{PRODUCTS.resources.name}</h3><p className="price-amount"><Price product="resources"/> <span>one payment</span></p>
        <p className="price-desc">For students who want the shortcuts, feedback and community.</p>
        {state("resources")==="current"?<button className="btn price-cta" disabled>Current plan</button>:state("resources")==="included"?<button className="btn price-cta" disabled>Included</button>:<CouponCheckout product="resources" label={state("resources")==="upgrade"?"Upgrade":undefined}/>}
        <p className="trust-line">Secure payment by Paystack · card, transfer, USSD</p>
        <div className="price-divider"/>
        <p className="price-includes">Includes everything in Free, plus:</p>
        <ul className="price-list"><li>Prompt pack for every one of the 9 lessons</li>
        <li>Step-by-step guide/checklist for every lesson</li>
        <li>Assignments with lecturer feedback</li>
        <li>Full access to the student community</li>
        <li>Unlocks instantly after checkout</li></ul></div>
      <div className="price-card"><h3>Cohort / Challenge</h3><p className="price-amount"><Price product="cohort"/> <span>about one month</span></p>
        <p className="price-desc">For students who want to learn with a group and weekly teaching from Sam.</p>
        {state("cohort")==="current"?<button className="btn ghost price-cta" disabled>Current plan</button>:state("cohort")==="included"?<button className="btn ghost price-cta" disabled>Included</button>:<a className="btn ghost price-cta" href="/cohort">{state("cohort")==="upgrade"?"Upgrade":"See cohort details"}</a>}
        <div className="price-divider"/>
        <p className="price-includes">Includes:</p>
        <ul className="price-list"><li>One month learning with a group</li><li>Weekly teaching sessions with Sam</li></ul></div>
      <div className="price-card"><h3>Private 1-on-1</h3><p className="price-amount"><Price product="private"/></p>
        <p className="price-desc">For students who want direct, personal sessions with Sam.</p>
        {state("private")==="current"?<button className="btn ghost price-cta" disabled>Current plan</button>:<a className="btn ghost price-cta" href="/private">{state("private")==="upgrade"?"Upgrade":"See private details"}</a>}
        <div className="price-divider"/>
        <p className="price-includes">Includes:</p>
        <ul className="price-list"><li>Direct sessions with Sam</li><li>Personal guidance on your videos</li></ul></div>
    </div></div>
    <h2 style={{marginTop:36}}>Questions</h2>
    <div className="faq-grid">
    <div className="faq-item"><h3>Is the course really free?</h3><p>Yes. All 9 lessons are free to watch with a free account. You only pay for the prompts, guides and community.</p></div>
    <div className="faq-item"><h3>How do I pay?</h3><p>By card, bank transfer or USSD through Paystack. Access unlocks instantly once your payment confirms.</p></div>
    <div className="faq-item"><h3>Do you promise I will make money?</h3><p>No. This teaches you a real skill. Results depend on your practice and effort.</p></div>
    </div>
  </Reveal></div></section>;
}
