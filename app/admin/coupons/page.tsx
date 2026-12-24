"use client";
// Coupons + order bump (owner tool). Codes are validated again on the
// server at checkout (lib/server/checkout.ts) — the browser amount is
// never trusted. The seeded order-bump price is an EXAMPLE for Sam to
// change or disable; it is not presented as his decision anywhere.
import { useState } from "react";
import { AdminShell } from "@/components/admin";
import { useStore, uid, PRODUCTION } from "@/components/store";
import { PRODUCTS, ProductId, naira } from "@/lib/config";
import { Coupon } from "@/lib/owner";
import { IconCheck, IconTag } from "@/components/icons";

export default function AdminCoupons() {
  const { s, set } = useStore();
  const [code, setCode] = useState(""); const [kind, setKind] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState(10); const [product, setProduct] = useState<ProductId | "any">("resources");
  const [expiresAt, setExpiresAt] = useState(""); const [maxUses, setMaxUses] = useState(0);
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const bump = s.settings.orderBump;
  const setBump = (patch: Partial<typeof bump>) =>
    set(x => ({ ...x, settings: { ...x.settings, orderBump: { ...x.settings.orderBump, ...patch } } }));

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!clean) { setError("Enter a code, e.g. LAUNCH20."); return; }
    if (s.coupons.some(c => c.code.toUpperCase() === clean)) {
      setError(`Code ${clean} already exists. Pick a different code.`); return; }
    if (value <= 0 || (kind === "percent" && value > 100)) {
      setError(kind === "percent" ? "Percentage must be between 1 and 100." : "Discount must be more than ₦0."); return; }
    setError("");
    const coupon: Coupon = { id: uid(), code: clean, kind, value, product,
      expiresAt, maxUses: Math.max(0, maxUses), used: 0, active: true };
    set(x => ({ ...x, coupons: [coupon, ...x.coupons] }));
    setCode(""); setNotice(`Coupon ${clean} created. Students enter it on the pricing page.`);
  };

  return <AdminShell title="Coupons & Order Bump">
    <p className="lead"><IconTag size={18} /> Discount codes for promos, plus the one-tap
      cohort offer students see right after buying Resources + Community.
      No extra charges: Paystack&apos;s normal per-sale fee still applies, nothing more.</p>

    <div className="card" style={{ marginBottom: 20 }}>
      <h3>Create a coupon</h3>
      <form noValidate onSubmit={create}>
        <div className="form-grid">
          <div><label htmlFor="cpn-code">Code</label>
            <input id="cpn-code" value={code} autoComplete="off" spellCheck={false}
              placeholder="e.g. LAUNCH20" onChange={e => setCode(e.target.value)} /></div>
          <div><label htmlFor="cpn-product">Applies to</label>
            <select id="cpn-product" value={product}
              onChange={e => setProduct(e.target.value as ProductId | "any")}>
              <option value="any">Any offer</option>
              {(Object.keys(PRODUCTS) as ProductId[]).map(p =>
                <option key={p} value={p}>{PRODUCTS[p].name}</option>)}
            </select></div>
          <div><label htmlFor="cpn-kind">Discount type</label>
            <select id="cpn-kind" value={kind} onChange={e => setKind(e.target.value as "percent" | "fixed")}>
              <option value="percent">Percentage off (%)</option>
              <option value="fixed">Fixed amount off (₦)</option>
            </select></div>
          <div><label htmlFor="cpn-value">{kind === "percent" ? "Percent off" : "Amount off (₦)"}</label>
            <input id="cpn-value" type="number" inputMode="numeric" min={1} value={value}
              onChange={e => setValue(Number(e.target.value))} /></div>
          <div><label htmlFor="cpn-expiry">Expiry date (optional)</label>
            <input id="cpn-expiry" type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} /></div>
          <div><label htmlFor="cpn-max">Max uses (0 = unlimited)</label>
            <input id="cpn-max" type="number" inputMode="numeric" min={0} value={maxUses}
              onChange={e => setMaxUses(Number(e.target.value))} /></div>
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <p><button className="btn" type="submit">Create coupon</button></p>
      </form>
      {notice && <p className="form-status" role="status">{notice}</p>}
    </div>

    <h2>Your coupons</h2>
    {s.coupons.length === 0
      ? <div className="empty"><p><strong>No coupons yet.</strong></p><p>Create your first code above.</p></div>
      : <div className="table-wrap"><table>
        <thead><tr><th>Code</th><th>Discount</th><th className="hide-sm">Applies to</th><th>Used</th><th className="hide-sm">Expiry</th><th>Status</th><th></th></tr></thead>
        <tbody>{s.coupons.map(c => <tr key={c.id}>
          <td><strong>{c.code}</strong>{c.example && <> <span className="badge lock">Example</span></>}</td>
          <td>{c.kind === "percent" ? `${c.value}% off` : `${naira(c.value)} off`}</td>
          <td className="hide-sm">{c.product === "any" ? "Any offer" : PRODUCTS[c.product].name}</td>
          <td>{c.used}{c.maxUses > 0 ? ` / ${c.maxUses}` : ""}</td>
          <td className="hide-sm">{c.expiresAt || "—"}</td>
          <td>{c.active ? <span className="badge"><IconCheck size={13} /> Active</span>
            : <span className="badge lock">Off</span>}</td>
          <td><button type="button" className="btn ghost small"
            onClick={() => set(x => ({ ...x, coupons: x.coupons.map(y =>
              y.id === c.id ? { ...y, active: !y.active } : y) }))}>
            {c.active ? "Switch off" : "Switch on"}</button></td>
        </tr>)}</tbody>
      </table></div>}
    <p className="small muted">Try it: EXAMPLE10 takes 10% off Resources on the pricing page.
      EXPIRED500 and FULLCODE show the error messages students get for expired/used-up codes.
      Delete example codes before launch by switching them off.</p>

    <div className="card" style={{ marginTop: 28 }}>
      <h3>Order bump — cohort offer after Resources checkout</h3>
      <p>Right after a student buys Resources + Community ({naira(s.settings.prices.resources)}),
        they see a one-tap offer to add a cohort seat. This is where course platforms
        make serious extra money — the student is already in buying mode.</p>
      <p><span className="badge lock">Example price below — set your real price or switch it off</span></p>
      <label className="toggle-row">
        <input type="checkbox" checked={bump.enabled}
          onChange={e => setBump({ enabled: e.target.checked })} />
        Show the order bump after Resources checkout
      </label>
      <div className="form-grid">
        <div><label htmlFor="bump-price">Bump price for cohort seat (₦)</label>
          <input id="bump-price" type="number" inputMode="numeric" min={0} value={bump.price}
            onChange={e => setBump({ price: Number(e.target.value) })} />
          <p className="field-hint">Normal cohort price is {naira(s.settings.prices.cohort)}.
            {bump.price < s.settings.prices.cohort
              ? ` Students save ${naira(s.settings.prices.cohort - bump.price)} by adding it now.`
              : " Set it below the normal price to make the offer attractive."}</p></div>
        <div><label htmlFor="bump-headline">Offer headline</label>
          <input id="bump-headline" value={bump.headline}
            onChange={e => setBump({ headline: e.target.value })} /></div>
      </div>
      {!PRODUCTION && <p className="small muted">Demo preview: settings save on this device. Live, the bump price
        is read from the settings table on the server at checkout — never trusted from the browser.</p>}
    </div>
  </AdminShell>;
}
