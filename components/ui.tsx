"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore, recordEvent, PRODUCTION } from "./store";
import { publishedLessons } from "@/lib/lessons";
import { freshSession } from "@/lib/supabase";
import { PRODUCTS, ProductId, naira } from "@/lib/config";
import { lessonCtaHref, signupHref, loginHref } from "@/lib/gate";
import type { Lesson } from "@/lib/seed";
import { lessonParts } from "@/lib/parts";
import { Avatar, ThemeQuickToggle } from "./personalisation";
import { IconAward, IconBook, IconCalendar, IconCard, IconChart, IconCheck,
  IconDashboard, IconFolder, IconGradCap, IconHome, IconList, IconMenu, IconNote,
  IconEye, IconEyeOff, IconLock, IconPlay, IconSettings, IconShield, IconSparkle,
  IconTag, IconUser, IconUsers, IconX } from "./icons";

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

type DrawerItem = { href: string; label: string; Icon: (p: { size?: number }) => React.ReactNode;
  badge?: string; badgeKind?: "free" | "price" | "done"; locked?: boolean };

export function Header() {
  const { s, ready } = useStore(); const path = usePathname() || "/";
  const [drawer, setDrawer] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const cur = (href: string) => isActive(path, href) ? "page" as const : undefined;
  useEffect(() => { setDrawer(false); }, [path]);
  const closeDrawer = () => { setDrawer(false); burgerRef.current?.focus(); };
  const paid = s.access.resources;
  // Ask Sam is a full-screen chat (Sam, 2026-12-31): no site header,
  // bottom nav or drawer there — only its own top bar (back to
  // dashboard, recent chats, new chat). Footer already hidden there.
  if (path === "/ask-sam" || path.startsWith("/ask-sam/")) return null;
  const badge = !s.user ? null
    : s.user.role === "admin" ? "Lecturer" : paid ? "Paid" : "Free account";
  return <>
    <header className="site"><div className="nav">
      <button ref={burgerRef} type="button" className="icon-btn burger"
        aria-label="Open menu" aria-haspopup="dialog" aria-expanded={drawer}
        onClick={() => setDrawer(true)}><IconMenu size={22} /></button>
      <Link className="logo" href="/" aria-label="AI Creator Hub — home">
        <img src="/logo-icon.png?v=9" alt="" height="40" width="40" style={{height:40,width:40,borderRadius:"50%",display:"block"}} /><span className="logo-word">AI Creator Hub</span></Link>
      {badge && <span className={`account-badge${badge === "Paid" ? " paid" : ""}`}>{badge}</span>}
      <nav aria-label="Main">
        <Link className="hide-mobile" href="/course" aria-current={cur("/course")}>Free Course</Link>
        <Link className="hide-mobile" href={s.user?"/resources":"/pricing"} aria-current={cur(s.user?"/resources":"/pricing")}>Resources</Link>
        <Link className="hide-mobile" href="/community" aria-current={cur("/community")}>Community</Link>
        {s.user && <Link className="hide-mobile" href="/ask-sam" aria-current={cur("/ask-sam")}>Ask Sam</Link>}
        <Link className="hide-mobile" href="/cohort" aria-current={cur("/cohort")}>Cohort</Link>
        <Link className="hide-mobile" href="/private" aria-current={cur("/private")}>Private Lessons</Link>
        {!ready ? <span className="header-auth-skeleton" aria-hidden="true" /> : s.user ? <>
          {s.user.role === "student" && !paid &&
            <Link className="btn small header-cta" href="/pricing">Unlock {naira(s.settings.prices.resources)}</Link>}
          <Link className="avatar-link" href="/profile" aria-current={cur("/profile")}
            aria-label={`Your profile, ${s.user.name}`}>
            <Avatar name={s.user.name} src={s.user.avatarUrl} />
            <span className="avatar-name">{s.user.name.split(" ")[0]}</span></Link>
        </> : <><Link className="login-link" href="/login" aria-current={cur("/login")}>Log in</Link>
          <Link className="btn small header-cta" href="/signup" aria-current={cur("/signup")}>Start free</Link></>}
      </nav></div></header>
    {drawer && <Drawer onClose={closeDrawer} />}
    {s.user && <nav className="bottom-nav" aria-label={s.user.role === "admin" ? "Admin" : "Student"}>
      {(s.user.role === "admin" ? ADMIN_NAV : STUDENT_NAV).map(([href, label, Icon]) =>
        <Link key={href} href={href} aria-current={cur(href)}>
          <Icon size={23} />{label}
        </Link>)}
    </nav>}
  </>;
}

// Slide-in navigation drawer (ACS-inspired, our identity): grouped links,
// lock + price badges on paid areas so students see what unlocking gives.
// Basic focus management: focus moves to Close on open, Esc/backdrop/link
// close it, focus returns to the hamburger.
function Drawer({ onClose }: { onClose: () => void }) {
  const { s, ready } = useStore(); const path = usePathname() || "/";
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev; };
  }, [onClose]);
  const paid = s.access.resources;
  const price = (p: ProductId) => naira(s.settings.prices[p]);
  const unlockItem = (href: string, label: string, Icon: DrawerItem["Icon"]): DrawerItem =>
    paid ? { href, label, Icon, badge: "Unlocked", badgeKind: "done" }
         : { href, label, Icon, badge: price("resources"), badgeKind: "price", locked: true };
  const groups: { title: string; items: DrawerItem[] }[] =
    s.user?.role === "admin" ? [
      { title: "Lecturer", items: [
        { href: "/admin", label: "KPIs", Icon: IconChart },
        { href: "/admin/lessons", label: "Lessons", Icon: IconPlay },
        { href: "/admin/resources", label: "Resources", Icon: IconFolder },
        { href: "/admin/students", label: "Students", Icon: IconUsers },
        { href: "/admin/payments", label: "Payments", Icon: IconCard },
        { href: "/admin/submissions", label: "Submissions", Icon: IconNote },
        { href: "/admin/moderation", label: "Moderation", Icon: IconShield },
        { href: "/admin/coupons", label: "Coupons", Icon: IconTag },
        { href: "/admin/settings", label: "Settings", Icon: IconSettings },
      ]},
      { title: "View the school", items: [
        { href: "/dashboard", label: "Student dashboard", Icon: IconDashboard },
        { href: "/course", label: "Free course", Icon: IconGradCap, badge: "9 free", badgeKind: "free" },
        { href: "/community", label: "Community", Icon: IconUsers },
        { href: "/profile", label: "Profile", Icon: IconUser },
      ]},
    ] : [
      { title: "Learn", items: [
        ...(s.user ? [{ href: "/dashboard", label: "Your dashboard", Icon: IconDashboard }] : []),
        { href: "/course", label: "Free course", Icon: IconGradCap, badge: "9 free lessons", badgeKind: "free" as const },
        ...(s.user ? [{ href: "/ask-sam", label: "Ask Sam", Icon: IconSparkle, badge: paid ? "50/day" : "5/day", badgeKind: "free" as const },
          { href: "/certificate", label: "Your certificate", Icon: IconAward }] : []),
      ]},
      { title: "Unlock more", items: [
        unlockItem("/resources", "Prompt packs & guides", IconFolder),
        unlockItem("/community", "Student community", IconUsers),
        unlockItem("/assignments", "Assignments & feedback", IconNote),
        s.access.cohort
          ? { href: "/cohort-room", label: "Cohort room", Icon: IconCalendar, badge: "You're in", badgeKind: "done" as const }
          : { href: "/cohort", label: "1-Month Cohort", Icon: IconCalendar, badge: price("cohort"), badgeKind: "price" as const, locked: true },
        s.access.private
          ? { href: "/my-sessions", label: "My private sessions", Icon: IconSparkle, badge: "Active", badgeKind: "done" as const }
          : { href: "/private", label: "Private 1-on-1", Icon: IconSparkle, badge: price("private"), badgeKind: "price" as const, locked: true },
      ]},
      { title: "Account", items: s.user ? [
        { href: "/profile", label: "Profile", Icon: IconUser },
        { href: "/purchases", label: "My purchases", Icon: IconCard },
        { href: "/pricing", label: "Pricing", Icon: IconTag },
        { href: "/about", label: "About Sam", Icon: IconHome },
      ] : [
        { href: "/signup", label: "Create free account", Icon: IconSparkle },
        { href: "/login", label: "Log in", Icon: IconUser },
        { href: "/pricing", label: "Pricing", Icon: IconTag },
        { href: "/about", label: "About Sam", Icon: IconHome },
      ]},
    ];
  return <div className="drawer-backdrop" onClick={onClose}>
    <div className="drawer" role="dialog" aria-modal="true" aria-label="Menu"
      onClick={e => e.stopPropagation()}>
      <div className="drawer-head">
        <img src="/logo-icon.png?v=9" alt="" width="44" height="44" style={{borderRadius:"50%",display:"block"}} />
        <span className="drawer-title">AI Creator Hub</span>
        <button ref={closeRef} type="button" className="icon-btn drawer-close"
          aria-label="Close menu" onClick={onClose}><IconX size={20} /></button>
      </div>
      <div className="drawer-account">
        {!ready ? <span className="small muted">Loading your account…</span> : s.user ? <>
          <Avatar name={s.user.name} src={s.user.avatarUrl} size="big" />
          <span className="drawer-account-text">
            <strong>{s.user.name}</strong>
            <span className="small muted">{s.user.role === "admin" ? "Lecturer account"
              : paid ? "Paid — everything unlocked" : "Free account"}</span>
          </span>
        </> : <>
          <span className="avatar big" aria-hidden="true"><IconGradCap size={22} /></span>
          <span className="drawer-account-text">
            <strong>Welcome</strong>
            <span className="small muted">All {publishedLessons(s.lessons).length} lessons free with a free account</span>
          </span>
        </>}
      </div>
      <nav aria-label="Menu">
        {groups.map(g => <div key={g.title} className="drawer-group">
          <p className="drawer-group-title">{g.title}</p>
          {g.items.map(it => <Link key={it.href + it.label} href={it.href}
            className="drawer-item" onClick={onClose}
            aria-current={isActive(path, it.href) ? "page" : undefined}>
            <span className="drawer-item-icon" aria-hidden="true"><it.Icon size={21} /></span>
            <span className="drawer-item-label">{it.label}</span>
            {it.badge && <span className={`drawer-badge ${it.badgeKind || ""}`}>
              {it.locked && <IconLock size={12} />}{it.badgeKind === "done" && <IconCheck size={12} />}
              {it.badge}</span>}
          </Link>)}
        </div>)}
      </nav>
      <ThemeQuickToggle />
    </div>
  </div>;
}
// Footer shows on public marketing/legal/auth pages only. Inside the
// signed-in student/app area (and admin) it is hidden so the platform
// feels like an app, not a website (Sam, 2026-12-31).
const NO_FOOTER_PREFIXES = [
  "/dashboard", "/learn", "/resources", "/community", "/profile",
  "/purchases", "/assignments", "/certificate", "/cohort-room",
  "/my-sessions", "/onboarding", "/ask-sam", "/admin", "/payment-success",
];
export function Footer() {
  const pathname = usePathname() || "/";
  if (NO_FOOTER_PREFIXES.some(p => pathname === p || pathname.startsWith(p + "/"))) return null;
  return <footer className="site"><div className="wrap">
    <div className="footer-panel">
      <div className="footer-grid">
        <div className="footer-brand-col">
          <p className="footer-brand">
            <img src="/logo-icon.png?v=9" alt="" height="52" width="52" style={{height:52,width:52,borderRadius:"50%",display:"block"}} /><span className="footer-brand-name">AI Creator Hub</span>
          </p>
          <p className="footer-tagline">Learn how to create videos with AI, step by step —
            all lessons free with a free account, with prompt packs, community and coaching when you want to go further.</p>
          <p className="footer-contact">
            <span className="footer-contact-label">Questions?</span>
            <a href="mailto:hi.aicreatorhub@gmail.com">hi.aicreatorhub@gmail.com</a>
          </p>
        </div>
      </div>
      <div className="footer-legal">
        <p className="footer-earnings">Results vary. Nothing here is a promise or guarantee of
          income, clients, or monetization. Your results depend on your effort, consistency,
          and market.</p>
        <p className="footer-disclaimer">AI Creator Hub is an independent training platform.
          It is not part of, endorsed by, or affiliated with YouTube, Google, Meta, or TikTok.
          All trademarks belong to their owners.</p>
        <p className="footer-copy">© {new Date().getFullYear()} AI Creator Hub · Built by Sam in Nigeria</p>
      </div>
    </div>
  </div></footer>;
}
export function LessonCard({ lesson }: { lesson: Lesson }) {
  const { s } = useStore();
  const done = s.completed.includes(lesson.slug);
  const started = s.started.includes(lesson.slug);
  const doneCount = publishedLessons(s.lessons).filter(l => s.completed.includes(l.slug)).length;
  const isNext = !!s.user && !done &&
    publishedLessons(s.lessons).find(l => !s.completed.includes(l.slug))?.slug === lesson.slug;
  const parts = lessonParts(lesson);
  const doneParts = (s.partProgress[lesson.slug]?.done || [])
    .filter(id => parts.some(p => p.id === id)).length;
  const status = done ? "Completed"
    : started || doneParts > 0 ? "In progress"
    : isNext && doneCount > 0 ? "Up next"
    : s.user ? "Not started" : "Free lesson";
  const cta = !s.user ? "Create free account to watch"
    : done ? "Review lesson"
    : started || (isNext && doneCount > 0) ? "Continue lesson"
    : "Watch free lesson";
  // Free-course gate: visitors go to signup and return to this lesson.
  return <article className="card lesson-card">
    <Link className="lesson-card-link" href={lessonCtaHref(lesson.slug, !!s.user)}
      aria-label={s.user ? `${cta} ${lesson.n}: ${lesson.title}`
        : `Create a free account to watch lesson ${lesson.n}: ${lesson.title}`}>
      <span className="lesson-card-media">
        <img src={lesson.image} alt="" loading="lazy" />
        <span className="lesson-number-badge">Lesson {lesson.n}</span>
        <span className={`lesson-status-badge${done ? " done" : ""}`}>
          {done && <IconCheck size={13} />}{status}</span>
        <span className="lesson-play-badge" aria-hidden="true"><IconPlay size={30} /></span>
      </span>
      <span className="lesson-card-body">
        <span className="lesson-card-title">{lesson.title}</span>
        {lesson.subtitle && <span className="lesson-card-sub">{lesson.subtitle}</span>}
        {lesson.intro?.[0] && <span className="lesson-card-desc">{lesson.intro[0]}</span>}
        <span className="lesson-meta">
          <span>{s.user ? `${doneParts} of ${parts.length} parts done`
            : `${parts.length} parts`}</span>
          {!s.user && <span>Free with a free account</span>}
        </span>
        <span className="lesson-card-cta"><IconPlay size={19} /><span className="lesson-card-cta-text">{cta}</span></span>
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
    if (!s.user) { router.push(signupHref("/pricing")); return; }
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
    <p className="small muted">The lessons stay free forever with a free account. This unlock is for the prompts, guides and community.</p>
  </div>;
}
export function NeedLogin({ what }: { what: string }) {
  const { ready } = useStore(); const path = usePathname() || "";
  if (!ready) return <div className="wrap"><section aria-busy="true">
    <p className="sr-only" role="status">Loading…</p>
    <div className="skeleton sk-title" /><div className="skeleton sk-card" />
    <div className="skeleton sk-card" /></section></div>;
  return <div className="wrap"><section><h1>Log in first</h1>
    <p className="lead">Create a free account or log in to {what}. The course itself is free with your account.</p>
    <p><Link className="btn" href={signupHref(path)}>Create free account</Link>{" "}
      <Link className="btn ghost" href={loginHref(path)}>Log in</Link></p></section></div>;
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
