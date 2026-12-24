// Public deployment values (safe to commit): publishable/public keys only.
// Env vars override these. This exists so Sam never has to retype public
// variables into a dashboard that erases them on tab switch (2026-12-24).
// Secrets NEVER go here: service-role, Paystack secret, HighLevel token,
// Brevo API key live only in Cloudflare encrypted secrets.
export const PUBLIC = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://ai-creator-hub-platform.hi-aicreatorhub.workers.dev",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zthozvgnnmkvdaofanip.supabase.co",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_NHQTbasMjwKuAZYqyQOxJA_Nm4XDgCb",
  paystackPublicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || "pk_live_1b16c8d90e5484d8bdbc69f08f7d9ac85c25db28",
  highlevelLocationId: process.env.HIGHLEVEL_LOCATION_ID || "ooaam9Mv55824MEWn6cY",
  brevoSenderEmail: process.env.BREVO_SENDER_EMAIL || "hi.aicreatorhub@gmail.com",
  brevoSenderName: process.env.BREVO_SENDER_NAME || "AI Creator Hub",
};
