"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore, recordEvent, PRODUCTION } from "./store";
import { freshSession } from "@/lib/supabase";
import { PRODUCTS, ProductId, naira } from "@/lib/config";
import type { Lesson } from "@/lib/seed";
import { IconBook, IconCard, IconChart, IconCheck, IconDashboard, IconFolder,
  IconEye, IconEyeOff, IconLock, IconPlay, IconSettings, IconUser, IconUsers } from "./icons";

const STUDENT_NAV = [
  ["/dashboard", "Dashboard", IconDashboard],
  ["/course", "Lessons", IconBook],
  ["/resources", "Resources", IconFolder],
  ["/community", "Community", IconUsers],
  ["/profile", "Profile", IconUser],
] as const;
const ADMIN_NAV = [
  ["/admin", "KPIs", IconChart],
  ["/admin/lessons", "Lessons", IconPlay],
  ["/admin/students", "Students", IconUsers],
  ["/admin/payments", "Payments", IconCard],
  ["/admin/settings", "Settings", IconSettings],
] as const;

function isActive(path: string, href: string) {
  return href === "/dashboard" || href === "/admin"
    ? path === href
    : path === href || path.startsWith(href + "/");
}

export function Header() {
  const { s } = useStore(); const router = useRouter(); const path = usePathname() || "/";
  const cur = (href: string) => isActive(path, href) ? "page" as const : undefined;
  return <>
    <header className="site"><div className="wrap nav">
      <Link className="logo" href="/" aria-label="AI Creator Hub — home"><span className="logo-mark" aria-hidden="true">A</span>AI CREATOR&nbsp;<span>HUB</span></Link>
      <nav aria-label="Main">
        <Link className="hide-mobile" href="/course" aria-current={cur("/course")}>Free Course</Link>
        <Link className="hide-mobile" href="/pricing" aria-current={cur("/pricing")}>Resources</Link>
        <Link className="hide-mobile" href="/community" aria-current={cur("/community")}>Community</Link>
        <Link className="hide-mobile" href="/cohort" aria-current={cur("/cohort")}>Cohort</Link>
        <Link className="hide-mobile" href="/private" aria-current={cur("/private")}>Private Lessons</Link>
        {s.user ? <>
          <Link className="hide-mobile" href="/dashboard" aria-current={cur("/dashboard")}>My Dashboard</Link>
          {s.user.role === "admin" && <Link className="hide-mobile" href="/admin" aria-current={cur("/admin")}>Admin</Link>}
          <Link className="avatar-link" href="/profile" aria-current={cur("/profile")}
            aria-label={`Your profile, ${s.user.name}`}>
            <span className="avatar" aria-hidden="true">{(s.user.name.trim()[0] || "S").toUpperCase()}</span>
            <span className="avatar-name">{s.user.name.split(" ")[0]}</span></Link>
        </> : <><Link href="/login" aria-current={cur("/login")}>Log in</Link>
          <Link href="/signup" aria-current={cur("/signup")}><strong>Start Free</strong></Link></>}
      </nav></div></header>
    {s.user && <nav className="bottom-nav" aria-label={s.user.role === "admin" ? "Admin" : "Student"}>
      {(s.user.role === "admin" ? ADMIN_NAV : STUDENT_NAV).map(([href, label, Icon]) =>
        <Link key={href} href={href} aria-current={cur(href)}>
          <Icon size={23} />{label}
        </Link>)}
    </nav>}
  </>;
}
export function Footer() {
  return <footer className="site"><div className="wrap">
    <p className="footer-brand"><span className="logo-mark" aria-hidden="true">A</span><strong>AI Creator Hub</strong> — learn how to create videos with AI, step by step.</p>
    <p><Link href="/course">Free Course</Link><Link href="/pricing">Resources + Community</Link>
      <Link href="/cohort">Cohort</Link><Link href="/private">Private Lessons</Link><Link href="/about">About Sam</Link></p>
    <p className="small muted"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refund">Refund Policy</Link></p>
    <p className="small muted">© {new Date().getFullYear()} AI Creator Hub. Built by Sam.</p>
  </div></footer>;
}
export function LessonCard({ lesson }: { lesson: Lesson }) {
  const { s } = useStore(); const done = s.completed.includes(lesson.slug);
  return <article className="card lesson-card">
    <Link className="lesson-card-link" href={`/learn/${lesson.slug}`}
      aria-label={`Watch free lesson ${lesson.n}: ${lesson.title}`}>
      <img src={lesson.image} alt="" loading="lazy" />
      <span className="lesson-card-body">
        <span className="small muted">Lesson {lesson.n} of 9 {done && <span className="badge"><IconCheck size={14} /> Completed</span>}</span>
        <span className="lesson-card-title">{lesson.title}</span>
        {lesson.subtitle && <span className="lesson-card-sub">{lesson.subtitle}</span>}
        <span className="lesson-card-cta">Watch free lesson →</span>
      </span>
    </Link>
  </article>;
}
export function Price({ product }: { product: ProductId }) {
  const { s } = useStore();
  return <span>{naira(s.settings.prices[product])}</span>;
}
// Demo checkout: in production this calls /api/paystack/initialize and
// Paystack confirms payment by webhook before access is granted. The
// server re-validates price + coupon (lib/server/checkout.ts) — the
// amount here is display/demo only and is never trusted in production.
export function BuyButton({ product, label, amount, couponCode, orderBump }:
  { product: ProductId; label?: string; amount?: number; couponCode?: string; orderBump?: boolean }) {
  const { s, set } = useStore(); const router = useRouter();
  const [busy, setBusy] = useState(false);
  const price = amount ?? s.settings.prices[product];
  const [error, setError] = useState("");
  if (s.access[product]) return <span className="badge"><IconCheck size={14} /> You have access</span>;
  const buy = async () => {
    if (!s.user) { router.push(`/signup?next=/pricing`); return; }
    if (PRODUCTION) {
      // Real checkout: server decides the amount (price/coupon/bump from
      // the database), Paystack collects, webhook/verify grants access.
      setBusy(true); setError("");
      try {
        const session = await freshSession();
        if (!session) { router.push("/login"); return; }
        if (product !== "resources")
          fetch("/api/highlevel/sync", { method: "POST",
            headers: { "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ name: s.user.name, tag: PRODUCTS[product].tag }),
          }).catch(() => {});
        const res = await fetch("/api/paystack/initialize", {
          method: "POST",
          headers: { "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ product, couponCode, bump: !!orderBump }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.authorizationUrl)
          throw new Error(data.error || "Could not start checkout. Try again.");
        window.location.href = data.authorizationUrl;
      } catch (err: any) {
        setError(err.message || "Could not start checkout. Try again.");
        setBusy(false);
      }
      return;
    }
    if (!confirm(`DEMO CHECKOUT — no real money will move.\n\nUnlock "${PRODUCTS[product].name}" for ${naira(price)}${couponCode ? ` with code ${couponCode}` : ""}?`)) return;
    setBusy(true);
    const email = s.user.email; const today = new Date().toISOString().slice(0, 10);
    set(x => recordEvent({
      ...x, access: { ...x.access, [product]: true },
      purchases: [{ id: Math.random().toString(36).slice(2, 10), product, amount: price,
        date: new Date().toISOString(), reference: "DEMO-" + Date.now(),
        couponCode, orderBump }, ...x.purchases],
      coupons: couponCode ? x.coupons.map(c =>
        c.code.toUpperCase() === couponCode.toUpperCase() ? { ...c, used: c.used + 1 } : c) : x.coupons,
      // Keep the CRM in step so referral conversions + segments stay true.
      students: x.students.map(st => st.email === email ? {
        ...st, lastActive: today,
        products: st.products.includes(product) ? st.products : [...st.products, product],
        purchases: [...st.purchases, { product, amount: price, date: today, couponCode }],
      } : st),
    }, "purchase", { product }));
    router.push(`/payment-success?product=${product}${orderBump ? "&bump=1" : ""}`);
  };
  return <><button className="btn" onClick={buy} disabled={busy} aria-busy={busy}>
    {busy && <span className="spinner" aria-hidden="true" />}
    {busy ? (PRODUCTION ? "Opening secure checkout…" : "Unlocking…")
          : (label || `Unlock — ${naira(price)}`)}</button>
    {error && <p className="field-error" role="alert">{error}</p>}</>;
}
// First-party page-view tracking for the funnel (public pages only).
// No third-party analytics, no tracking cookies. Production inserts into
// public.events; demo records into local state.
const PUBLIC_PATHS = ["/", "/course", "/pricing", "/cohort", "/private", "/about", "/signup", "/login"];
export function PageViewTracker() {
  const { set, ready } = useStore(); const path = usePathname() || "/";
  const last = useRef("");
  useEffect(() => {
    if (!ready || last.current === path || !PUBLIC_PATHS.includes(path)) return;
    last.current = path;
    set(x => recordEvent(x, "page_view", { path }));
  }, [path, ready, set]);
  return null;
}
export function LockedBox({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="locked" role="note">
    <p className="lock-icon" aria-hidden="true"><IconLock size={30} /></p>
    <h3>{title}</h3>{children}
    <p><BuyButton product="resources" label="Unlock Resources + Community" /></p>
    <p className="small muted">The lessons stay free forever. This unlock is for the prompts, guides and community.</p>
  </div>;
}
export function NeedLogin({ what }: { what: string }) {
  const { ready } = useStore();
  if (!ready) return <div className="wrap"><section aria-busy="true">
    <p className="sr-only" role="status">Loading…</p>
    <div className="skeleton sk-title" /><div className="skeleton sk-card" />
    <div className="skeleton sk-card" /></section></div>;
  return <div className="wrap"><section><h1>Log in first</h1>
    <p className="lead">Create a free account or log in to {what}. The course itself is free.</p>
    <p><Link className="btn" href="/signup">Create free account</Link>{" "}
      <Link className="btn ghost" href="/login">Log in</Link></p></section></div>;
}

export function CopyButton({ text, label = "Copy text" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return <button className="btn ghost small" aria-live="polite"
    onClick={async () => { try { await navigator.clipboard?.writeText(text); } catch {}
      setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
    {copied ? <><IconCheck size={15} /> Copied</> : label}</button>;
}

// Gentle fade-up reveal for marketing pages only (home/pricing).
// Transform/opacity only; reduced-motion users see content immediately.
export function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver === "undefined" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(true); return; }
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { setShown(true); io.disconnect(); }
    }, { threshold: 0.12 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal${shown ? " in" : ""}`}
    style={delay ? { transitionDelay: `${delay}ms` } : undefined}>{children}</div>;
}
// Shaped loading placeholder — shown while production data hydrates so a
// paid student never briefly sees a locked/empty state.
export function SkeletonPage({ label = "Loading…" }: { label?: string }) {
  return <section aria-busy="true"><div className="wrap">
    <p className="sr-only" role="status">{label}</p>
    <div className="skeleton sk-title" /><div className="skeleton sk-hero" />
    <div className="skeleton sk-card" /><div className="skeleton sk-card" />
  </div></section>;
}
export function PasswordField({ id, label, value, onChange, autoComplete,
  describedBy, minLength }: { id: string; label: string; value: string;
  onChange: (v: string) => void; autoComplete: string;
  describedBy?: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return <>
    <label htmlFor={id}>{label}</label>
    <div className="password-row">
      <input id={id} type={show ? "text" : "password"} required minLength={minLength}
        value={value} onChange={e => onChange(e.target.value)}
        autoComplete={autoComplete} aria-describedby={describedBy} />
      <button type="button" className="icon-btn password-toggle"
        aria-pressed={show} aria-label={show ? "Hide password" : "Show password"}
        onClick={() => setShow(v => !v)}>
        {show ? <IconEyeOff size={20} /> : <IconEye size={20} />}</button>
    </div>
  </>;
}
