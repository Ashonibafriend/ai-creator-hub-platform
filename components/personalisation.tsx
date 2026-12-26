"use client";
// Profile personalisation UI (Sam-approved 2026-12-25, ₦0): avatar
// upload (resized on the phone first), Continue with Google, theme
// (System/Light/Dark) + curated accent colour settings.
import { useRef, useState } from "react";
import { useStore, PRODUCTION } from "./store";
import { ACCENTS, THEMES, loadPersonalisation, savePersonalisation,
  applyPersonalisation, type ThemePref, type AccentId } from "@/lib/personalisation";
import { signInWithGoogle, uploadAvatar, deleteAvatar } from "@/lib/supabase";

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

export function GoogleButton({ label = "Continue with Google", next = "" }: { label?: string; next?: string }) {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  if (!PRODUCTION) return null; // demo mode: no real OAuth
  const go = async () => {
    setBusy(true); setError("");
    try { await signInWithGoogle(next); }
    catch (err: any) {
      setError(err.message || "Google sign-in is not available right now.");
      setBusy(false);
    }
  };
  return <div className="google-row">
    <button type="button" className="btn ghost google-btn" onClick={go}
      disabled={busy} aria-busy={busy}>
      <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16 44 24 44z"/>
        <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
      </svg>
      {busy ? "Opening Google…" : label}</button>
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
