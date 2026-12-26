"use client";
import { Price, Reveal } from "@/components/ui";
import { CouponCheckout } from "@/components/owner";
import { PRODUCTS } from "@/lib/config";
export default function Pricing(){
  return <section><div className="wrap"><Reveal>
    <p className="eyebrow">Resources + Community</p>
    <h1>The lessons are free with a free account. The shortcuts are here.</h1>
    <p className="lead">One unlock gives you everything below. This is how the free course stays free.</p>
    <div className="grid">
      <div className="card"><h3>Free Course</h3><p className="lead"><strong>₦0</strong></p>
        <ul><li>All 9 lessons, free forever with a free account</li><li>Step-by-step workflow in every lesson</li><li>Track your progress</li></ul>
        <a className="btn ghost" href="/signup?next=%2Flearn%2Ftalking-head-videos">Create free account</a></div>
      <div className="card" style={{borderColor:"var(--brown)",borderWidth:2}}>
        <span className="badge">Best value</span>
        <h3>{PRODUCTS.resources.name}</h3><p className="lead"><strong><Price product="resources"/></strong></p>
        <ul><li>Prompt pack for every one of the 9 lessons</li>
        <li>Step-by-step guide/checklist for every lesson</li>
        <li>Full access to the student community</li>
        <li>Post your results, ask questions, learn from other students</li></ul>
        <CouponCheckout product="resources"/>
        <p className="trust-line">Secure payment by Paystack · card, transfer, USSD</p>
        <p className="small muted">One payment, unlocks instantly after checkout. The 9 lessons themselves stay free with a free account.</p></div>
      <div className="card"><h3>Go further</h3>
        <p><strong>Cohort / Challenge</strong> — <Price product="cohort"/><br/>One month learning with a group, with weekly teaching sessions with Sam.</p>
        <p><strong>Private 1-on-1</strong> — <Price product="private"/><br/>Direct sessions with Sam.</p>
        <p><a href="/cohort">Cohort details →</a><br/><a href="/private">Private lesson details →</a></p></div>
    </div>
    <h2 style={{marginTop:36}}>Questions</h2>
    <div className="faq-grid">
    <div className="faq-item"><h3>Is the course really free?</h3><p>Yes. All 9 lessons are free to watch with a free account. You only pay for the prompts, guides and community.</p></div>
    <div className="faq-item"><h3>How do I pay?</h3><p>By card, bank transfer or USSD through Paystack. Access unlocks instantly once your payment confirms.</p></div>
    <div className="faq-item"><h3>Do you promise I will make money?</h3><p>No. This teaches you a real skill. Results depend on your practice and effort.</p></div>
    </div>
  </Reveal></div></section>;
}
