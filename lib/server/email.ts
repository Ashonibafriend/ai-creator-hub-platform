// System email via Resend (password resets are handled by Supabase Auth
// SMTP; receipts/welcome mail go through here). Marketing email lives in
// HighLevel — this is only for instant transactional messages.
export async function sendSystemEmail(opts:{to:string;subject:string;html:string}){
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "AI Creator Hub <hello@example.com>";
  if(!key) return { skipped:true, reason:"Resend not configured" };
  const res = await fetch("https://api.resend.com/emails", {
    method:"POST",
    headers:{ Authorization:`Bearer ${key}`, "Content-Type":"application/json" },
    body: JSON.stringify({ from, to:opts.to, subject:opts.subject, html:opts.html }),
  });
  if(!res.ok) throw new Error(`Resend failed: ${res.status} ${await res.text()}`);
  return { skipped:false };
}
