"use client";
import { Suspense } from "react"; import Link from "next/link"; import { useSearchParams } from "next/navigation";
import { PRODUCTS, ProductId, naira } from "@/lib/config";
import { useStore } from "@/components/store";
import { IconCheckCircle } from "@/components/icons";
import { OrderBumpCard } from "@/components/owner";
function Inner(){
  const q=useSearchParams(); const product=(q.get("product")||"resources") as ProductId;
  const {s}=useStore();
  const name=PRODUCTS[product]?.name||"your purchase";
  const purchase=s.purchases.find(p=>p.product===product);
  const next = product==="cohort" ? ["/cohort-room","Enter the cohort room"]
    : product==="private" ? ["/my-sessions","Choose your session time"]
    : ["/resources","Open your resources"];
  return <section><div className="wrap" style={{textAlign:"center",maxWidth:640}}>
    <p aria-hidden="true" style={{color:"var(--color-primary)",display:"flex",justifyContent:"center"}}><IconCheckCircle size={56}/></p>
    <h1>Payment successful</h1>
    <p className="lead">Welcome in. <strong>{name}</strong> is now unlocked on your account.</p>
    {purchase && <p>Amount: <strong>{naira(purchase.amount)}</strong> · Reference: {purchase.reference}</p>}
    <p><Link className="btn" href={next[0]}>{next[1]}</Link>{" "}
    <Link className="btn ghost" href="/dashboard">Go to dashboard</Link></p>
    {product==="resources" && <OrderBumpCard/>}
    <p className="small muted">Demo preview: no real payment was taken. Live payments are confirmed by Paystack
    and a receipt is emailed to you.</p>
  </div></section>;
}
export default function PaymentSuccess(){ return <Suspense><Inner/></Suspense>; }
