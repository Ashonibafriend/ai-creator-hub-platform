"use client";
import Link from "next/link";
import { useStore, PRODUCTION } from "@/components/store";
import { NeedLogin } from "@/components/ui";
import { PRODUCTS, naira } from "@/lib/config";
export default function Purchases(){
  const {s}=useStore();
  if(!s.user) return <NeedLogin what="see your purchases"/>;
  return <section><div className="wrap">
    <h1>My purchases</h1>
    {s.purchases.length===0
      ? <><p className="lead">You have not bought anything yet. Your free course is fully open.</p>
          <p><Link className="btn" href="/pricing">See Resources + Community</Link></p></>
      : <table><thead><tr><th>Product</th><th>Amount</th><th>Date</th><th>Reference</th><th>Status</th></tr></thead>
        <tbody>{s.purchases.map(p=><tr key={p.id}><td>{PRODUCTS[p.product].name}</td><td>{naira(p.amount)}</td>
          <td>{new Date(p.date).toLocaleDateString("en-NG")}</td><td>{p.reference}</td><td>✓ Active</td></tr>)}</tbody></table>}
    {!PRODUCTION && <p className="small muted">Demo preview purchases are marked DEMO. Live purchases are confirmed by Paystack and emailed as receipts.</p>}
  </div></section>;
}
