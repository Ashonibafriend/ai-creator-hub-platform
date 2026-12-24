"use client";
import { Suspense, useEffect, useState } from "react"; import Link from "next/link"; import { useSearchParams } from "next/navigation";
import { PRODUCTS, ProductId, naira } from "@/lib/config";
import { useStore, PRODUCTION } from "@/components/store";
import { IconCheckCircle } from "@/components/icons";
import { OrderBumpCard } from "@/components/owner";
function Inner(){
  const q=useSearchParams(); const product=(q.get("product")||"resources") as ProductId;
  const reference=q.get("reference")||q.get("trxref")||"";
  const {s,refresh}=useStore();
  const [status,setStatus]=useState<"demo"|"verifying"|"verified"|"pending">(
    PRODUCTION ? "verifying" : "demo");
  useEffect(()=>{
    if(!PRODUCTION) return;
    (async()=>{
      // Paystack redirects back with ?reference=...; verify server-side
      // (the webhook is the source of truth, this is the fast path).
      if(reference){
        try{
          const res=await fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`);
          const data=await res.json().catch(()=>({}));
          if(data.verified){ await refresh(); setStatus("verified"); return; }
        }catch{}
      }
      await refresh();
      setStatus("pending");
    })();
  },[reference,refresh]);
  const name=PRODUCTS[product]?.name||"your purchase";
  const purchase=s.purchases.find(p=>reference ? p.reference===reference : p.product===product);
  const unlocked=s.access[product];
  const next = product==="cohort" ? ["/cohort-room","Enter the cohort room"]
    : product==="private" ? ["/my-sessions","Choose your session time"]
    : ["/resources","Open your resources"];
  if(status==="verifying") return <section><div className="wrap" style={{textAlign:"center",maxWidth:640}}>
    <h1>Confirming your payment…</h1>
    <p className="lead" role="status">One moment while we confirm with Paystack.</p>
  </div></section>;
  if(status==="pending" && !unlocked) return <section><div className="wrap" style={{textAlign:"center",maxWidth:640}}>
    <h1>Payment received — unlocking</h1>
    <p className="lead">Paystack is still confirming your payment. This usually takes
      under a minute. Refresh this page, or check your dashboard shortly —
      <strong> {name}</strong> unlocks automatically once confirmed.</p>
    <p><button className="btn" onClick={()=>window.location.reload()}>Refresh</button>{" "}
    <Link className="btn ghost" href="/dashboard">Go to dashboard</Link></p>
    <p className="small muted">Paid but still locked after 10 minutes? Contact Sam with
      your Paystack receipt{reference?<> and reference <strong>{reference}</strong></>:""}.</p>
  </div></section>;
  return <section><div className="wrap" style={{textAlign:"center",maxWidth:640}}>
    <p aria-hidden="true" style={{color:"var(--color-primary)",display:"flex",justifyContent:"center"}}><IconCheckCircle size={56}/></p>
    <h1>Payment successful</h1>
    <p className="lead">Welcome in. <strong>{name}</strong> is now unlocked on your account.</p>
    {purchase && <p>Amount: <strong>{naira(purchase.amount)}</strong> · Reference: {purchase.reference}</p>}
    <p><Link className="btn" href={next[0]}>{next[1]}</Link>{" "}
    <Link className="btn ghost" href="/dashboard">Go to dashboard</Link></p>
    {product==="resources" && <OrderBumpCard/>}
    {!PRODUCTION && <p className="small muted">Demo preview: no real payment was taken. Live payments are confirmed by Paystack
    and a receipt is emailed to you.</p>}
  </div></section>;
}
export default function PaymentSuccess(){ return <Suspense><Inner/></Suspense>; }
