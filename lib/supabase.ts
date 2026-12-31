// Supabase client over plain fetch (Auth + PostgREST).
// Why not @supabase/supabase-js? The app only needs email/password auth
// and table CRUD. Fetch keeps the Workers bundle small, adds zero
// dependencies, and every request is visible/auditable. RLS in Postgres
// is the real security boundary either way; the anon/publishable key is
// safe in the browser because policies decide what it can touch.
import { PUBLIC } from "./public-config";
const URL_ = PUBLIC.supabaseUrl;
const ANON = PUBLIC.supabaseAnonKey;
export const supabaseConfigured = () => Boolean(URL_ && ANON);
const SESSION_KEY = "ai-creator-hub-session-v1";

export interface Session { access_token: string; refresh_token: string;
  expires_at: number;
  user: { id: string; email: string; name?: string; avatarUrl?: string } }
// Google (and other OAuth) profiles arrive in user_metadata.
function metaOf(u: any): { name?: string; avatarUrl?: string } {
  const m = u?.user_metadata || {};
  return { name: m.full_name || m.name || undefined,
           avatarUrl: m.avatar_url || m.picture || undefined };
}

export function loadSession(): Session | null {
  try { const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function saveSession(s: Session | null) {
  try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s))
          : localStorage.removeItem(SESSION_KEY); } catch {}
}
function toSession(data: any): Session {
  return { access_token: data.access_token, refresh_token: data.refresh_token,
    expires_at: data.expires_at ?? Math.floor(Date.now() / 1000) + (data.expires_in ?? 3600),
    user: { id: data.user.id, email: data.user.email || "", ...metaOf(data.user) } };
}
async function authFetch(path: string, body?: object, token?: string) {
  const res = await fetch(`${URL_}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.msg || data.message || data.error_description
    || `Authentication failed (${res.status})`);
  return data;
}
// Returns a session, or null when Supabase requires email confirmation
// first (student must tap the link in their inbox, then log in).
export async function signUp(email: string, password: string,
  meta: Record<string, string>): Promise<Session | null> {
  const data = await authFetch("signup", { email, password, data: meta });
  if (!data.access_token) return null;
  const s = toSession(data); saveSession(s); return s;
}
export async function signIn(email: string, password: string): Promise<Session> {
  const s = toSession(await authFetch("token?grant_type=password", { email, password }));
  saveSession(s); return s;
}
export async function signOut() {
  const s = loadSession(); saveSession(null);
  if (s) await authFetch("logout", undefined, s.access_token).catch(() => {});
}
export async function recoverPassword(email: string) {
  const redirect = typeof window !== "undefined"
    ? `${window.location.origin}/reset-password` : "";
  await authFetch(`recover${redirect ? `?redirect_to=${encodeURIComponent(redirect)}` : ""}`,
    { email });
}
// Password-reset / confirmation links land with tokens in the URL hash.
export function sessionFromHash(): Session | null {
  if (typeof window === "undefined") return null;
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const access = h.get("access_token"), refresh = h.get("refresh_token");
  if (!access || !refresh) return null;
  try {
    const payload = JSON.parse(atob(access.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const s: Session = { access_token: access, refresh_token: refresh,
      expires_at: payload.exp || 0,
      user: { id: payload.sub, email: payload.email || "",
        ...metaOf({ user_metadata: payload.user_metadata }) } };
    saveSession(s);
    history.replaceState(null, "", window.location.pathname);
    return s;
  } catch { return null; }
}
export async function updatePassword(newPassword: string) {
  const s = await freshSession();
  if (!s) throw new Error("Your reset link has expired. Request a new one.");
  const res = await fetch(`${URL_}/auth/v1/user`, { method: "PUT",
    headers: { apikey: ANON, "Content-Type": "application/json",
      Authorization: `Bearer ${s.access_token}` },
    body: JSON.stringify({ password: newPassword }) });
  if (!res.ok) { const d = await res.json().catch(() => ({}));
    throw new Error(d.msg || d.message || "Could not update password."); }
}
// Valid session, refreshing the access token when it is near expiry.
export async function freshSession(): Promise<Session | null> {
  let s = loadSession(); if (!s) return null;
  if (s.expires_at - Math.floor(Date.now() / 1000) > 60) return s;
  try {
    s = toSession(await authFetch("token?grant_type=refresh_token",
      { refresh_token: s.refresh_token }));
    saveSession(s); return s;
  } catch { saveSession(null); return null; }
}

// "Continue with Google" via Supabase OAuth. The provider must be
// enabled by Sam (Google Cloud OAuth client + Supabase Auth settings —
// steps in DEPLOYMENT.md). Until then we check the public auth settings
// first and fail with a friendly message instead of dumping the student
// on a raw Supabase error page. Email login is unaffected either way.
export async function signInWithGoogle(next = ""): Promise<void> {
  let enabled = false;
  try {
    const res = await fetch(`${URL_}/auth/v1/settings`,
      { headers: { apikey: ANON } });
    const data = await res.json().catch(() => ({}));
    enabled = !!data?.external?.google;
  } catch { /* offline etc. — treated as not ready below */ }
  if (!enabled) throw new Error(
    "Google sign-in is not switched on yet. Use your email and password for now.");
  // Return ticket rides through the dashboard, which forwards to the
  // lesson (via onboarding first for brand-new students).
  const redirect = `${window.location.origin}/dashboard` +
    (next ? `?next=${encodeURIComponent(next)}` : "");
  window.location.href = `${URL_}/auth/v1/authorize?provider=google` +
    `&redirect_to=${encodeURIComponent(redirect)}`;
}
// Google Identity Services (GIS) button flow: Google runs on our own
// page, so the consent screen shows our app instead of the Supabase
// project domain. The credential is a Google ID token; exchange it for
// a Supabase session (equivalent of supabase-js signInWithIdToken).
// `nonce` is the RAW nonce; Google received its SHA-256 hex hash.
export async function signInWithGoogleIdToken(
  credential: string, nonce: string): Promise<Session> {
  const s = toSession(await authFetch("token?grant_type=id_token",
    { provider: "google", id_token: credential, nonce }));
  saveSession(s); return s;
}
// OAuth failures come back in the URL hash (error_description).
export function authErrorFromHash(): string {
  if (typeof window === "undefined") return "";
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const msg = h.get("error_description") || h.get("error") || "";
  if (msg) history.replaceState(null, "", window.location.pathname);
  return msg.replace(/\+/g, " ");
}

// Profile pictures: Supabase Storage bucket "avatars" (public read,
// owner write — created by supabase/personalisation.sql). The browser
// resizes to <=512px before upload, so each photo is a few tens of KB.
export async function uploadAvatar(userId: string, blob: Blob): Promise<string> {
  const session = await freshSession();
  if (!session) throw new Error("Please log in again, then retry.");
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  const res = await fetch(`${URL_}/storage/v1/object/avatars/${path}`, {
    method: "POST",
    headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}`,
      "Content-Type": blob.type, "x-upsert": "true" },
    body: blob,
  });
  if (!res.ok) throw new Error(`avatar upload ${res.status}: ${await res.text()}`);
  return `${URL_}/storage/v1/object/public/avatars/${path}`;
}
export async function deleteAvatar(publicUrl: string): Promise<void> {
  const marker = "/storage/v1/object/public/avatars/";
  const i = publicUrl.indexOf(marker);
  if (i < 0) return;
  const session = await freshSession(); if (!session) return;
  await fetch(`${URL_}/storage/v1/object/avatars/${publicUrl.slice(i + marker.length)}`, {
    method: "DELETE",
    headers: { apikey: ANON, Authorization: `Bearer ${session.access_token}` },
  }).catch(() => {});
}

// PostgREST table access. `query` is a PostgREST query string.
export interface Rest {
  select(table: string, query: string): Promise<any[]>;
  insert(table: string, row: object): Promise<any[]>;
  upsert(table: string, row: object, onConflict: string): Promise<any[]>;
  update(table: string, query: string, patch: object): Promise<void>;
  remove(table: string, query: string): Promise<void>;
}
export function restClient(getToken: () => Promise<string | null>): Rest {
  async function call(table: string, query: string, init: RequestInit = {}) {
    const token = await getToken();
    const res = await fetch(`${URL_}/rest/v1/${table}${query ? `?${query}` : ""}`, {
      ...init,
      headers: { apikey: ANON, "Content-Type": "application/json",
        Authorization: `Bearer ${token || ANON}`,
        Prefer: "return=representation", ...(init.headers || {}) },
    });
    if (!res.ok) throw new Error(`${table} ${init.method || "GET"} ${res.status}: ${await res.text()}`);
    const text = await res.text();
    return text ? JSON.parse(text) : [];
  }
  return {
    select: (t, q) => call(t, q),
    insert: (t, row) => call(t, "", { method: "POST", body: JSON.stringify(row) }),
    upsert: (t, row, onConflict) => call(t, `on_conflict=${onConflict}`,
      { method: "POST", body: JSON.stringify(row),
        headers: { Prefer: "resolution=merge-duplicates,return=representation" } }),
    update: async (t, q, patch) => { await call(t, q,
      { method: "PATCH", body: JSON.stringify(patch) }); },
    remove: async (t, q) => { await call(t, q, { method: "DELETE" }); },
  };
}
export const browserRest = () =>
  restClient(async () => (await freshSession())?.access_token ?? null);
