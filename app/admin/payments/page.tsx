"use client";
import { useStore } from "@/components/store";
import { AdminShell } from "@/components/admin";
import { PRODUCTS, naira } from "@/lib/config";
export default function AdminPayments(){
  const {s}=useStore();
  return <AdminShell title="Payments">
    <p className="lead">Demo purchases made on this device. Live payments are collected by Paystack
    (card, transfer, USSD) and confirmed automatically before access unlocks.</p>
    {s.purchases.length===0 ? <p className="muted">No demo purchases yet. Try the demo checkout on the Pricing page.</p>
    : <table><thead><tr><th>Product</th><th>Amount</th><th>Date</th><th>Reference</th></tr></thead><tbody>
      {s.purchases.map(p=><tr key={p.id}><td>{PRODUCTS[p.product].name}</td><td>{naira(p.amount)}</td>
        <td>{new Date(p.date).toLocaleString("en-NG")}</td><td>{p.reference}</td></tr>)}</tbody></table>}
    <p>Total (demo): <strong>{naira(s.purchases.reduce((a,p)=>a+p.amount,0))}</strong></p>
  </AdminShell>;
}
