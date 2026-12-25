// Profile personalisation (Sam-approved 2026-12-25, ₦0): profile picture,
// System/Light/Dark theme following the phone, and a curated accent
// colour. Preferences persist to the student's profile row AND to
// localStorage, so they apply instantly (no flash) and keep working
// before supabase/personalisation.sql has been run.
export type ThemePref = "system" | "light" | "dark";
export type AccentId = "brown" | "gold" | "green" | "navy" | "plum" | "terracotta";

export const ACCENTS: { id: AccentId; label: string; swatch: string }[] = [
  { id: "brown", label: "Brown", swatch: "#4a2c17" },
  { id: "gold", label: "Gold", swatch: "#8a5a00" },
  { id: "green", label: "Deep green", swatch: "#14532d" },
  { id: "navy", label: "Navy", swatch: "#1e3a5f" },
  { id: "plum", label: "Plum", swatch: "#581c4f" },
  { id: "terracotta", label: "Terracotta", swatch: "#9a3412" },
];
export const THEMES: { id: ThemePref; label: string; hint: string }[] = [
  { id: "system", label: "System", hint: "Follows your phone" },
  { id: "light", label: "Light", hint: "Always light" },
  { id: "dark", label: "Dark", hint: "Always dark" },
];
export const isTheme = (v: unknown): v is ThemePref =>
  v === "system" || v === "light" || v === "dark";
export const isAccent = (v: unknown): v is AccentId =>
  ACCENTS.some(a => a.id === v);

export interface Personalisation { theme: ThemePref; accent: AccentId }
export const DEFAULT_PERSONALISATION: Personalisation = { theme: "system", accent: "brown" };
const KEY = "ai-creator-hub-personalisation-v1";

export function loadPersonalisation(): Personalisation {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return { theme: isTheme(p.theme) ? p.theme : "system",
               accent: isAccent(p.accent) ? p.accent : "brown" };
    }
  } catch {}
  return { ...DEFAULT_PERSONALISATION };
}
export function savePersonalisation(p: Personalisation) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {}
}
export function resolveTheme(pref: ThemePref): "light" | "dark" {
  if (pref !== "system") return pref;
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
// Stamp the resolved theme + accent on <html>; CSS variables do the rest.
export function applyPersonalisation(p: Personalisation) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(p.theme);
  root.dataset.themePref = p.theme;
  root.dataset.accent = p.accent;
  root.style.colorScheme = root.dataset.theme;
}
// Inline <head> script (layout.tsx): applies the saved choice before
// first paint so there is no light-flash for dark-mode students.
export const PERSONALISATION_INIT_SCRIPT = `(function(){try{
var p=JSON.parse(localStorage.getItem("${KEY}")||"{}");
var pref=["system","light","dark"].indexOf(p.theme)>-1?p.theme:"system";
var accents=${JSON.stringify(ACCENTS.map(a => a.id))};
var accent=accents.indexOf(p.accent)>-1?p.accent:"brown";
var dark=pref==="dark"||(pref==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);
var r=document.documentElement;
r.dataset.theme=dark?"dark":"light";r.dataset.themePref=pref;r.dataset.accent=accent;
r.style.colorScheme=dark?"dark":"light";
}catch(e){}})();`;
