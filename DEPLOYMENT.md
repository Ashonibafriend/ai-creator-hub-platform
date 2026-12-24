# AI Creator Hub — deployment state

Public values only. Secrets (Supabase service-role key, Paystack secret key,
HighLevel token, Brevo key) go into Cloudflare encrypted secrets at deploy
time — never into chat, git, or this file.

## Done
- GitHub: private repo Ashonibafriend/ai-creator-hub-platform (branch main)
- Supabase project created; schema.sql run (21 tables, RLS on)
  - seed-lessons.sql run 2026-12-24, lessons_seeded = 9 (verified by Sam;
    anon read returns [] by design — lessons_read requires signed-in user)
  - Project URL: https://zthozvgnnmkvdaofanip.supabase.co
  - Publishable key: sb_publishable_NHQTbasMjwKuAZYqyQOxJA_Nm4XDgCb
- Paystack: "Ai Creator Hub" Starter Business (no CAC), Live, Pre-Approved,
  dormant until first transaction (2026-12-24)
  - Live public key: pk_live_1b16c8d90e5484d8bdbc69f08f7d9ac85c25db28

- HighLevel connected in Muse 2026-12-24; one sub-account found
  - Location ID: ooaam9Mv55824MEWn6cY
  - Still needed at deploy: Private Integration token -> Cloudflare secret

- Brevo sender Gmail created by Sam 2026-12-24: hi.aicreatorhub@gmail.com
  (account name "AI Creator Hub"; Brevo account created and sender VERIFIED 2026-12-24;
  DKIM/DMARC warning expected for a Gmail sender until a domain is authenticated)

- Target free address chosen by Sam 2026-12-24: ai.creatorhub.workers.dev
  (worker name "ai" set in wrangler.jsonc; Cloudflare account subdomain
  "creatorhub" to claim at signup, availability confirmed only then)

## Still to do
1. Fix Paystack trading name capitalisation: Ai -> AI Creator Hub
2. Create HighLevel Private Integration token (deploy-day secret)
3. Cloudflare deploy (free workers.dev): set env vars + encrypted secrets,
   remove demo shortcuts, server-side dashboard redirect
4. Paystack webhook -> https://<live-site>/api/paystack/webhook
5. Supabase Auth site/redirect URLs for the live address
6. Sam signs up on live site, then run admin-promotion line from schema.sql
7. Small live test payment (also reactivates dormant Paystack account)
