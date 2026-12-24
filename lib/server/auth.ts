import { PUBLIC } from "../public-config";
// Verify a Supabase access token server-side (API routes). The browser
// sends Authorization: Bearer <session token>; identity comes from
// Supabase, never from request-body fields a caller could forge.
export async function requireUser(req: Request):
  Promise<{ id: string; email: string } | null> {
  const url = PUBLIC.supabaseUrl;
  const anon = PUBLIC.supabaseAnonKey;
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!url || !anon || !token) return null;
  const res = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anon, Authorization: `Bearer ${token}` },
  }).catch(() => null);
  if (!res?.ok) return null;
  const user = await res.json().catch(() => null);
  return user?.id ? { id: user.id, email: user.email || "" } : null;
}
