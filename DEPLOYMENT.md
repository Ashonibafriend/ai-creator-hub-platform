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

- Production wiring DONE 2026-12-24 (code): Supabase Auth + data layer
  (lib/supabase.ts fetch client, lib/prod.ts hydrate/diff-sync), real
  checkout, demo shortcuts/example data auto-hidden when Supabase env
  is set, example order bump forced off, /reset-password page.
  Verified: npm test 19/19, demo + production builds, demo verify
  scripts, production browser smoke with mocked Supabase (8/8).

- production-wiring.sql run by Sam 2026-12-24 (result: bump_enabled = false)

## Still to do (deploy day, in order)
1. Sam runs supabase/production-wiring.sql once in Supabase SQL Editor
   (idempotent; expect lessons=9, bump_enabled=false)
2. Fix Paystack trading name capitalisation: Ai -> AI Creator Hub; set up 2FA
3. Create HighLevel Private Integration token (deploy-day secret)
4. Cloudflare account (claim subdomain "creatorhub") + deploy worker "ai"
   -> https://ai.creatorhub.workers.dev
   Env vars (public): NEXT_PUBLIC_SITE_URL=https://ai.creatorhub.workers.dev
   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (publishable key),
   NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY, HIGHLEVEL_LOCATION_ID,
   BREVO_SENDER_EMAIL=hi.aicreatorhub@gmail.com, BREVO_SENDER_NAME=AI Creator Hub
   Encrypted secrets: SUPABASE_SERVICE_ROLE_KEY, PAYSTACK_SECRET_KEY,
   HIGHLEVEL_API_TOKEN, BREVO_API_KEY
5. Paystack webhook -> https://ai.creatorhub.workers.dev/api/paystack/webhook
6. Supabase Auth: Site URL = live address; redirect URLs
   https://ai.creatorhub.workers.dev/reset-password and .../**
   Custom SMTP -> Brevo smtp-relay.brevo.com:587 (SMTP key in Supabase only)
7. Sam signs up on live site, then run admin-promotion line from schema.sql
   (update public.profiles set role='admin' where email='<Sam email>';)
8. Sam sets real order-bump price/headline in Admin -> Coupons (or leaves
   off), creates any coupons, loads real resources, adds lesson videos,
   edits welcome text, sets cohort dates when chosen
9. Small live test payment (also reactivates dormant Paystack account)

## Live 2026-12-25
- URL: https://ai-creator-hub-platform.hi-aicreatorhub.workers.dev (worker ai-creator-hub-platform, account hi-aicreatorhub)
- Build: npm run build -> scripts/build.mjs recursion guard -> OpenNext. Deploy green 00:34 WAT.
- Pending: 4 encrypted secrets, Paystack webhook, Supabase auth URLs + Brevo SMTP, admin promotion, domain aicreatorhub.com.ng (Whogohost ₦5,500 shown, purchase unconfirmed)
