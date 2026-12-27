"use client";
// Student-facing owner-tool surfaces: announcement banners (in-app only),
// referral link card (tracking only — no reward promised unless Sam turns
// one on), coupon checkout box, and the post-purchase order bump.
import { useState } from "react";
import { useStore, PRODUCTION } from "./store";
import { BuyButton, CopyButton } from "./ui";
import { PRODUCTS, ProductId, naira } from "@/lib/config";
import { announcementLive, announcementMatches, couponError, discountedPrice,
  findCoupon, referralCodeFor } from "@/lib/owner";
import { IconCheck, IconMegaphone, IconShare, IconTag, IconX } from "./icons";

export function AnnouncementBanners() {
  const { s, set } = useStore();
  if (!s.user || s.user.role !== "student") return null;
  const mine = s.announcements.filter(a => announcementLive(a)
    && announcementMatches(a.segment, s.access)
    && !s.dismissedAnnouncements.includes(a.id));
  if (mine.length === 0) return null;
  return <div>{mine.map(a => <div className="announce" key={a.id} role="note">
    <span className="announce-icon" aria-hidden="true"><IconMegaphone size={22} /></span>
    <div className="grow">
      <p style={{ margin: 0 }}><strong>{a.title}</strong>
        {a.example && <> <span className="badge lock">Example</span></>}</p>
      <p style={{ margin: "4px 0 0" }}>{a.body}</p>
    </div>
    <button className="icon-btn" aria-label={`Dismiss announcement: ${a.title}`}
      onClick={() => set(x => ({ ...x, dismissedAnnouncements: [...x.dismissedAnnouncements, a.id] }))}>
      <IconX size={18} /></button>
  </div>)}</div>;
}

export function ReferralCard() {
  const { s } = useStore();
  if (!s.user || s.user.role !== "student") return null;
  const code = s.referralCode || referralCodeFor(s.user.email);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const link = `${origin}/signup?ref=${encodeURIComponent(code)}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(
    `I am learning AI video creation free on AI Creator Hub — 9 free lessons. Join with my link: ${link}`)}`;
  const reward = s.settings.referralReward;
  return <div className="card" style={{ marginBottom: 20 }}>
    <h3><IconShare size={18} /> Invite a friend</h3>
    <p>Share your link. Friends who join through it are counted as your
      referrals{reward.enabled && reward.note ? <> — {reward.note}</> : ""}.</p>
    <p className="ref-link"><code>{link}</code></p>
    <p><CopyButton text={link} label="Copy my referral link" />{" "}
      <a className="btn ghost small" href={wa} target="_blank" rel="noreferrer">Share on WhatsApp</a></p>
    <p className="small muted">Your referral code: <strong>{code}</strong>
      {!reward.enabled && " · No referral reward is running right now — this is tracking only."}</p>
  </div>;
}

// Coupon apply + discounted total + checkout for one product (pricing page).
export function CouponCheckout({ product, label }: { product: ProductId; label?: string }) {
  const { s } = useStore();
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string>("");
  const [error, setError] = useState("");
  const price = s.settings.prices[product];
  const coupon = applied ? findCoupon(s.coupons, applied) : undefined;
  const total = coupon && !couponError(coupon, product) ? discountedPrice(price, coupon) : price;
  if (s.access[product])
    return <p><span className="badge"><IconCheck size={14} /> You have access</span></p>;
  const apply = () => {
    if (PRODUCTION) {
      // Coupon codes are not readable from the browser (by design);
      // the server validates the code and amount at checkout.
      const clean = code.trim().toUpperCase();
      if (!clean) { setError("Enter a code first."); return; }
      setError(""); setApplied(clean); return;
    }
    const c = findCoupon(s.coupons, code);
    const err = couponError(c, product);
    if (err) { setError(err); setApplied(""); return; }
    setError(""); setApplied(c!.code);
  };
  return <div>
    <label htmlFor={`coupon-${product}`}><IconTag size={15} /> Have a coupon code?</label>
    <div className="coupon-row">
      <input id={`coupon-${product}`} value={code} autoComplete="off" spellCheck={false}
        placeholder="Enter code" aria-invalid={!!error}
        aria-describedby={error ? `coupon-${product}-error` : undefined}
        onChange={e => { setCode(e.target.value); setError(""); }} />
      <button type="button" className="btn ghost" onClick={apply}>Apply code</button>
    </div>
    {error && <p className="field-error" id={`coupon-${product}-error`} role="alert">{error}</p>}
    {PRODUCTION && applied && <p className="form-status" role="status">
      Code <strong>{applied}</strong> will be checked at checkout — if it is
      valid, the discount is applied before you pay.</p>}
    {coupon && total < price && <p className="form-status" role="status">
      Code <strong>{coupon.code}</strong> applied: {naira(price)} → <strong>{naira(total)}</strong>
      {" "}(you save {naira(price - total)}).</p>}
    <BuyButton product={product} amount={total} couponCode={PRODUCTION ? (applied || undefined) : (coupon && total < price ? coupon.code : undefined)}
      label={label ? `${label} — ${naira(total)}` : `Unlock — ${naira(total)}`} />
  </div>;
}

// One-tap cohort offer shown right after a Resources purchase.
// Price/headline are admin-configurable; the seeded price is an EXAMPLE
// for Sam to change or disable in Admin → Coupons — not his decision.
export function OrderBumpCard() {
  const { s } = useStore();
  const [declined, setDeclined] = useState(false);
  const bump = s.settings.orderBump;
  if (!bump.enabled || s.access.cohort || declined) return null;
  const normal = s.settings.prices.cohort;
  return <div className="card bump" style={{ textAlign: "left", marginTop: 24 }}>
    <span className="badge">One-time offer</span>{" "}
    {!PRODUCTION && <span className="badge lock">Example price — Sam sets the real one in Admin → Coupons</span>}
    <h3>{bump.headline}</h3>
    <p>{PRODUCTS.cohort.blurb}</p>
    <p className="lead"><strong>{naira(bump.price)}</strong>
      {bump.price < normal && <> <span className="muted"><s>{naira(normal)}</s>
        {" "}· save {naira(normal - bump.price)} when you add it now</span></>}</p>
    <p><BuyButton product="cohort" amount={bump.price} orderBump
        label={`Yes — add my cohort seat for ${naira(bump.price)}`} />{" "}
      <button type="button" className="btn ghost" onClick={() => setDeclined(true)}>
        No thanks</button></p>
    {!PRODUCTION && <p className="small muted">Demo preview: no real payment is taken. Live, this is a
      normal Paystack checkout at the price Sam set.</p>}
  </div>;
}
