// Server-only Supabase access via PostgREST with the service-role key.
// The service role bypasses RLS, so ONLY use this in API routes after
// verifying the request (e.g. Paystack signature). Never expose the key.
import { PUBLIC } from "../public-config";
const url = () => PUBLIC.supabaseUrl;
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
export const dbConfigured = () => Boolean(url() && key());
export async function dbInsert(table:string, row:object, onConflict?:string){
  const q = onConflict ? `?on_conflict=${onConflict}` : "";
  const res = await fetch(`${url()}/rest/v1/${table}${q}`, {
    method:"POST",
    headers:{ apikey:key()!, Authorization:`Bearer ${key()}`, "Content-Type":"application/json",
      Prefer: onConflict ? "resolution=merge-duplicates,return=representation" : "return=representation" },
    body: JSON.stringify(row),
  });
  if(!res.ok) throw new Error(`DB insert ${table} failed: ${res.status} ${await res.text()}`);
  return res.json();
}
export async function dbUpdate(table:string, query:string, row:object){
  const res = await fetch(`${url()}/rest/v1/${table}?${query}`, {
    method:"PATCH",
    headers:{ apikey:key()!, Authorization:`Bearer ${key()}`,
      "Content-Type":"application/json", Prefer:"return=representation" },
    body: JSON.stringify(row),
  });
  if(!res.ok) throw new Error(`DB update ${table} failed: ${res.status}`);
  return res.json();
}
export async function dbSelect(table:string, query:string){
  const res = await fetch(`${url()}/rest/v1/${table}?${query}`, {
    headers:{ apikey:key()!, Authorization:`Bearer ${key()}` },
  });
  if(!res.ok) throw new Error(`DB select ${table} failed: ${res.status}`);
  return res.json();
}
