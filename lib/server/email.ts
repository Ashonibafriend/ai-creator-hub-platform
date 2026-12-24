import { PUBLIC } from "../public-config";
// System email via Brevo free plan (300/day; switched from Resend
// 2026-12-24 because Brevo allows a single verified sender address with
// no domain, so student mail works before a domain is bought).
// Password resets/signup confirmations: Supabase Auth custom SMTP
// pointed at Brevo (smtp-relay.brevo.com). Receipts come from Paystack,
// marketing email lives in HighLevel — this helper is only for instant
// transactional messages the app itself sends.
export async function sendSystemEmail(opts:{to:string;subject:string;html:string}){
  const key = process.env.BREVO_API_KEY;
  const senderEmail = PUBLIC.brevoSenderEmail;
  const senderName = PUBLIC.brevoSenderName;
  if(!key || !senderEmail) return { skipped:true, reason:"Brevo not configured" };
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method:"POST",
    headers:{ "api-key":key, "Content-Type":"application/json", Accept:"application/json" },
    body: JSON.stringify({
      sender:{ name:senderName, email:senderEmail },
      to:[{ email:opts.to }],
      subject:opts.subject,
      htmlContent:opts.html,
    }),
  });
  if(!res.ok) throw new Error(`Brevo failed: ${res.status} ${await res.text()}`);
  return { skipped:false };
}
