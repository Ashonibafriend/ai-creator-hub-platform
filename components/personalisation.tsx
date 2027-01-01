"use client";
// Profile personalisation UI (Sam-approved 2026-12-25, ₦0): avatar
// upload (resized on the phone first), Continue with Google, theme
// (System/Light/Dark) + curated accent colour settings.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, PRODUCTION } from "./store";
import { ACCENTS, THEMES, loadPersonalisation, savePersonalisation,
  applyPersonalisation, type ThemePref, type AccentId } from "@/lib/personalisation";
import { signInWithGoogle, signInWithGoogleIdToken, uploadAvatar, deleteAvatar } from "@/lib/supabase";
import { PUBLIC } from "@/lib/public-config";
import { withNext } from "@/lib/gate";

// Avatar with photo when available, initial letter otherwise. The ring
// uses the student's accent colour.
export function Avatar({ name, src, size = "md" }:
  { name: string; src?: string; size?: "sm" | "md" | "big" | "xl" }) {
  const cls = `avatar${size === "big" ? " big" : size === "xl" ? " xl" : size === "sm" ? " sm" : ""}`;
  if (src) return <span className={`${cls} has-photo`} aria-hidden="true">
    {/* Plain img: avatar URLs are user/Google/Storage hosts, not Next images. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt="" referrerPolicy="no-referrer" /></span>;
  return <span className={cls} aria-hidden="true">
    {(name.trim()[0] || "S").toUpperCase()}</span>;
}

// Google sign-in. Preferred: Google Identity Services button rendered
// on our own page (consent shows AI Creator Hub, not the Supabase
// domain), credential exchanged via signInWithIdToken. Fallback: the
// existing Supabase OAuth redirect — used when no public client ID is
// configured yet, GIS fails to load/render, or the student taps the
// "another way" link. Sign-in must never break.
declare global { interface Window { google?: any } }
async function noncePair(): Promise<{ raw: string; hashed: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const raw = btoa(String.fromCharCode(...bytes));
  const digest = await crypto.subtle.digest("SHA-256",
    new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}
export function GoogleButton({ label = "Continue with Google", next = "" }: { label?: string; next?: string }) {
  const { refresh } = useStore(); const router = useRouter();
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const clientId = PUBLIC.googleClientId;
  const goRedirect = async () => {
    setBusy(true); setError("");
    try { await signInWithGoogle(next); }
    catch (err: any) {
      setError(err.message || "Google sign-in is not available right now.");
      setBusy(false);
    }
  };
  useEffect(() => {
    if (!PRODUCTION || !clientId || !slotRef.current) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const fail = () => { if (!cancelled) setGisReady(false); };
    const timer = setTimeout(fail, 6000); // slow/blocked GIS -> fallback
    (async () => {
      try {
        if (!window.google?.accounts?.id) {
          await new Promise<void>((resolve, reject) => {
            const existing = document.querySelector<HTMLScriptElement>(
              'script[src="https://accounts.google.com/gsi/client"]');
            const script = existing || document.createElement("script");
            script.addEventListener("load", () => resolve(), { once: true });
            script.addEventListener("error", () => reject(new Error("gis")), { once: true });
            if (!existing) {
              script.src = "https://accounts.google.com/gsi/client";
              script.async = true; script.defer = true;
              document.head.appendChild(script);
            } else if (window.google?.accounts?.id) resolve();
          });
        }
        if (cancelled || !slotRef.current || !window.google?.accounts?.id) return fail();
        const { raw, hashed } = await noncePair();
        window.google.accounts.id.initialize({
          client_id: clientId, nonce: hashed, ux_mode: "popup",
          callback: async (resp: any) => {
            if (!resp?.credential) { setError("Google sign-in did not finish. Try again."); return; }
            setBusy(true); setError("");
            try {
              const session = await signInWithGoogleIdToken(resp.credential, raw);
              await refresh(); // hydrates profile incl. Google name/photo adoption
              fetch("/api/highlevel/sync", { method: "POST",
                headers: { "Content-Type": "application/json",
                  Authorization: `Bearer ${session.access_token}` },
                body: JSON.stringify({ email: session.user.email, tag: "free-student" }) }).catch(() => {});
              // Dashboard forwards to `next` (lesson), via onboarding/admin as needed.
              router.push(withNext("/dashboard", next));
            } catch (err: any) {
              setError(err.message || "Google sign-in did not finish. Try again, or use email below.");
              setBusy(false);
            }
          },
        });
        // Re-render whenever the page theme flips or the slot resizes,
        // so the button background always matches the card (dark pill
        // on dark, outline on light) at the exact container width.
        const render = () => {
          if (cancelled || !slotRef.current) return;
          const dark = document.documentElement.dataset.theme === "dark";
          slotRef.current.innerHTML = "";
          window.google.accounts.id.renderButton(slotRef.current, {
            type: "standard", theme: dark ? "filled_black" : "outline",
            size: "large", shape: "pill", logo_alignment: "center",
            text: /sign up/i.test(label) ? "signup_with" : "continue_with",
            width: Math.floor(slotRef.current.clientWidth || 320),
          });
        };
        render();
        const themeObs = new MutationObserver(render);
        themeObs.observe(document.documentElement,
          { attributes: true, attributeFilter: ["data-theme"] });
        let lastW = slotRef.current.clientWidth;
        const sizeObs = new ResizeObserver(() => {
          const w = slotRef.current?.clientWidth || 0;
          if (Math.abs(w - lastW) > 2) { lastW = w; render(); }
        });
        sizeObs.observe(slotRef.current);
        cleanup = () => { themeObs.disconnect(); sizeObs.disconnect(); };
        if (!cancelled) { clearTimeout(timer); setGisReady(true); }
      } catch { fail(); }
    })();
    return () => { cancelled = true; clearTimeout(timer); cleanup?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);
  if (!PRODUCTION) return null; // demo mode: no real OAuth
  return <div className={`google-row${gisReady ? "" : " gis-pending"}`}>
    {/* GIS slot keeps a fixed height so swapping in never shifts layout. */}
    <div ref={slotRef} className="gis-slot" aria-hidden={!gisReady} />
    {!gisReady &&
      <button type="button" className="btn ghost google-btn" onClick={goRedirect}
        disabled={busy} aria-busy={busy}>
        <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16 44 24 44z"/>
          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
        </svg>
        {busy ? "Opening Google…" : label}</button>}
    {gisReady &&
      <p className="gis-fallback"><button type="button" className="linklike"
        onClick={goRedirect} disabled={busy}>
        {busy ? "Signing you in…" : "Trouble with the Google button? Continue another way"}</button></p>}
    <p className="auth-divider" aria-hidden="true"><span>or with email</span></p>
    {error && <p className="field-error" role="alert">{error}</p>}
  </div>;
}

// Resize/crop on the student's phone: square centre crop, max 512px,
// WebP where supported (JPEG fallback) — a few tens of KB per photo.
async function resizeAvatar(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i); i.onerror = () => reject(new Error("bad image"));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const out = Math.min(512, side);
    const canvas = document.createElement("canvas");
    canvas.width = out; canvas.height = out;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2, side, side, 0, 0, out, out);
    const blob = await new Promise<Blob | null>(r =>
      canvas.toBlob(r, "image/webp", 0.85));
    if (blob && blob.type === "image/webp") return blob;
    const jpg = await new Promise<Blob | null>(r =>
      canvas.toBlob(r, "image/jpeg", 0.85));
    if (!jpg) throw new Error("could not process image");
    return jpg;
  } finally { URL.revokeObjectURL(url); }
}
const blobToDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result)); r.onerror = reject;
  r.readAsDataURL(blob);
});

export function AppearanceSettings() {
  const { s, set } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(""); const [error, setError] = useState("");
  if (!s.user) return null;
  const local = loadPersonalisation();
  const theme: ThemePref = s.user.theme || local.theme;
  const accent: AccentId = s.user.accent || local.accent;

  const choose = (patch: { theme?: ThemePref; accent?: AccentId }) => {
    const next = { theme, accent, ...patch };
    applyPersonalisation(next); savePersonalisation(next);
    set(x => x.user ? { ...x, user: { ...x.user, ...patch } } : x);
    setMsg("Saved. Your look is updated everywhere.");
  };
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true); setError(""); setMsg("");
    try {
      if (!file.type.startsWith("image/"))
        throw new Error("Please choose an image file (JPG, PNG or WebP).");
      const blob = await resizeAvatar(file);
      let avatarUrl: string; let note = "Profile picture saved.";
      if (PRODUCTION && s.user!.id) {
        try { avatarUrl = await uploadAvatar(s.user!.id, blob); }
        catch {
          // Bucket not created yet (SQL not run): keep the small resized
          // photo itself so the student still sees it everywhere.
          avatarUrl = await blobToDataUrl(blob);
          note = "Profile picture saved on your account.";
        }
      } else avatarUrl = await blobToDataUrl(blob);
      const old = s.user!.avatarUrl;
      set(x => x.user ? { ...x, user: { ...x.user, avatarUrl } } : x);
      if (PRODUCTION && old && old !== avatarUrl) deleteAvatar(old);
      setMsg(note);
    } catch (err: any) {
      setError(err.message === "bad image"
        ? "That image could not be opened. Try another photo."
        : (err.message || "Could not save that photo. Try again."));
    } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  };
  const remove = () => {
    const old = s.user!.avatarUrl;
    set(x => x.user ? { ...x, user: { ...x.user, avatarUrl: undefined } } : x);
    if (PRODUCTION && old) deleteAvatar(old);
    setMsg("Profile picture removed.");
  };

  return <div className="appearance">
    <h2>Profile picture &amp; appearance</h2>
    <div className="avatar-edit">
      <Avatar name={s.user.name} src={s.user.avatarUrl} size="xl" />
      <div className="avatar-edit-actions">
        <input ref={fileRef} type="file" accept="image/*" className="sr-only"
          id="avatar-file" aria-label="Choose a profile picture"
          onChange={e => onFile(e.target.files?.[0])} />
        <label className="btn small" htmlFor="avatar-file" aria-disabled={busy}>
          {busy ? "Saving photo…" : s.user.avatarUrl ? "Change photo" : "Add photo"}</label>
        {s.user.avatarUrl &&
          <button type="button" className="btn ghost small" onClick={remove}>
            Remove</button>}
        <p className="small muted" style={{ margin: "6px 0 0" }}>
          Or sign in with Google and your Gmail photo is used automatically.</p>
      </div>
    </div>

    <fieldset className="choice-group">
      <legend>Theme</legend>
      <div className="segmented" role="group" aria-label="Theme">
        {THEMES.map(t => <button key={t.id} type="button"
          aria-pressed={theme === t.id} onClick={() => choose({ theme: t.id })}>
          {t.label}<span>{t.hint}</span></button>)}
      </div>
      <p className="small muted">System follows your phone: dark mode on your
        phone means a dark AI Creator Hub, and it changes live when you flip it.</p>
    </fieldset>

    <fieldset className="choice-group">
      <legend>Your colour</legend>
      <div className="accent-row" role="group" aria-label="Accent colour">
        {ACCENTS.map(a => <button key={a.id} type="button"
          className="accent-swatch" aria-pressed={accent === a.id}
          aria-label={`${a.label}${accent === a.id ? " (selected)" : ""}`}
          onClick={() => choose({ accent: a.id })}>
          <span className="accent-dot" style={{ background: a.swatch }} aria-hidden="true" />
          {a.label}</button>)}
      </div>
      <p className="small muted">Buttons, progress and your avatar ring use
        this colour, in light and dark.</p>
    </fieldset>
    {msg && <p className="form-status" role="status">{msg}</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
  </div>;
}

// Compact theme switch for the drawer.
export function ThemeQuickToggle() {
  const { s, set } = useStore();
  const theme: ThemePref = s.user?.theme || loadPersonalisation().theme;
  const choose = (t: ThemePref) => {
    const next = { theme: t, accent: s.user?.accent || loadPersonalisation().accent };
    applyPersonalisation(next); savePersonalisation(next);
    if (s.user) set(x => x.user ? { ...x, user: { ...x.user, theme: t } } : x);
  };
  return <div className="drawer-theme">
    <p className="drawer-group-title">Theme</p>
    <div className="segmented small" role="group" aria-label="Theme">
      {THEMES.map(t => <button key={t.id} type="button"
        aria-pressed={theme === t.id} onClick={() => choose(t.id)}>{t.label}</button>)}
    </div>
  </div>;
}
