# AI Creator Hub — Course Platform

Sam's course platform: students sign up and watch **9 AI video lessons free**;
they pay to unlock **per-lesson resources (prompts/guides) + the student
community**; upsells are a **1-month cohort/challenge** and **private 1-on-1
lessons**. Design: plain white, deep brown accent, premium and clean.

All **38 pages** are built — see `ROUTES.md`.

**Dashboard-first:** the first screen after login is a dashboard. A logged-in
student landing on `/` goes straight to `/dashboard` (progress hero: % and
x/9 lessons complete, continue-next-lesson, per-lesson list,
resources/community/cohort/private status, recent community activity). The
lecturer/admin goes straight to `/admin`, a KPI dashboard (total/free/paid
students, free→paid conversion, revenue and revenue by offer, purchases,
average lesson completion, videos added x/9, resources, community
posts/comments, cohort members, private bookings, recent students/payments).
Public visitors still see the marketing home page at `/`. In demo mode the
student/revenue KPIs use clearly labelled example data at Sam's real
prices; live KPIs come from Supabase (students/progress/community) and
Paystack (payments) once connected.

## Demo mode (works right now, no accounts needed)

```bash
npm install
npm run dev        # open http://localhost:3000
```

With no environment variables set, the app runs in **demo mode**: seeded
lessons/resources/community, and state saved in your browser's localStorage.
You can click through everything — sign up, watch lessons, see locked
resources, do a demo checkout to unlock, post in the community, and use the
admin area (Log in → "Continue as demo admin").

> ⚠️ Demo mode is a preview only. localStorage "login" is **not** security.
> Real accounts, access control and payments switch on when the services
> below are connected. Prices are Sam's chosen prices (2026-12-20):
> Resources + Community **₦1,500**, Cohort (1 month, weekly teaching with
> Sam) **₦25,000**, Private 1-on-1 **₦65,000**. Change them in
> Admin → Settings (demo) or `lib/config.ts`.

## Production mode (wired 2026-12-24)

Set `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the
publishable key works as the anon key) and the app switches to
production: real Supabase Auth (signup/login/logout/password reset via
`/reset-password`), state hydrated from Postgres, and every page change
diffed and written back (`lib/prod.ts`). Demo shortcuts, the demo bar
and ALL example data disappear; the example order bump is forced off
until Sam sets a real one in Admin → Coupons. The Supabase client is
plain `fetch` (Auth + PostgREST, `lib/supabase.ts`) — no extra
dependency, small Workers bundle; RLS in Postgres is the security
boundary. Route protection is a client guard (session in localStorage,
refreshed automatically) because SSR session cookies are impractical
with this fetch client on Workers; RLS still blocks data access for
anyone unauthenticated, so the guard is UX, not the security layer.
Checkout requires a logged-in session: identity comes from the verified
Supabase token server-side, amounts from the database, access granted
only by Paystack verify/webhook. Tests: `npm test` (incl. mocked-
Supabase hydrate/diff tests) and `scripts/verify-production.mjs`
(browser smoke with mocked Supabase; build with dummy Supabase env
first — see the script header).

## Video hosts

Each lesson has a video-host picker in **Admin → Lessons**. Paste a link or ID
from YouTube, Vimeo, Bunny Stream, Cloudflare Stream, Mux, Wistia,
SproutVideo, or a direct MP4/HLS URL — the player builds the right embed
(`lib/video.ts`, tested by `npm test`). Until a video is added, the lesson
page shows "Video coming soon" with the full written lesson below.

## Going live — step by step (for Sam)

You only open accounts in your name; the code is already written for each.
**No domain purchase is needed to launch** (Sam's decision, 2026-12-20):
the site starts on Cloudflare's free `workers.dev` subdomain, and a custom
domain can be bought later from profits and pointed at the same deployment.

1. **GitHub** (free) — put this code in a **private** repository so it is
   safe and hosting can deploy from it. Never commit real secrets:
   `.env`, `.env*.local` and `.dev.vars*` are git-ignored; only
   `.env.example` (placeholders) is tracked.
2. **Supabase** (database + login) — create a project at supabase.com, open
   SQL Editor, paste and run `supabase/schema.sql` (once; it also installs
   the signup trigger that creates each student's profile row). Then run
   `supabase/seed-lessons.sql` once to load the 9 free lessons into the
   database (the schema alone creates empty tables; the seed is idempotent
   and never overwrites later Admin edits or video links). Then run
   `supabase/production-wiring.sql` once (idempotent): author-name
   columns, student prefs, public read for published lessons, admin
   progress read for the CRM, a trigger blocking students from changing
   their own role/referral columns, referral-code generation + signup
   funnel event in the signup trigger, and switching OFF the example
   order bump. In Supabase → Authentication → URL Configuration set
   Site URL to the live address and add redirect URLs
   `https://<live-site>/reset-password` and `https://<live-site>/**`.
   Then copy
   the Project URL, anon key and service-role key into your environment
   variables (see `.env.example`) — the service-role key is a master key:
   it goes straight into Cloudflare's encrypted secrets, never into chat,
   email or the repo. After Sam signs up on the live site once, promote
   him to admin with the one-line update at the end of `schema.sql`. The
   schema enforces the model in the database itself: lessons free for
   signed-in students; resources/community paid-only; admin role manages
   everything.
3. **Paystack** (payments) — create/verify your account at paystack.com
   (identity + bank details — only you can do this). Start with **test keys**
   (`sk_test_...`), test a full purchase, then switch to **live keys**.
   In Paystack → Settings → API Keys & Webhooks, set the webhook URL to
   `https://ai.creatorhub.workers.dev/api/paystack/webhook`
   (use the exact `workers.dev` address Cloudflare gives you at deploy time;
   later, swap in your custom domain). Access unlocks only after
   Paystack confirms payment (signature-checked webhook, idempotent).
   **Payment receipts come from Paystack** — no other service sends them.
4. **HighLevel** (marketing email/CRM) — in your HighLevel account, create a
   Private Integration token and note your sub-account (location) ID; put both
   in the environment variables. New students are tagged automatically:
   `free-student`, `paid-resources`, `cohort-interest`, `private-interest` —
   build your welcome/follow-up workflows on those tags.
5. **Brevo** (free plan, 300 emails/day, auth/system email only) —
   create an account at brevo.com, verify one sender email address
   (no domain needed to start), and add the API key + sender address
   to the environment variables. Brevo is only for instant system
   messages; password resets/signup confirmations go through Supabase
   Auth custom SMTP pointed at Brevo (`smtp-relay.brevo.com`, port 587,
   SMTP key from Brevo Settings -> SMTP & API) configured in Supabase
   Authentication -> Emails -> SMTP Settings. Receipts come from
   Paystack and marketing email from HighLevel. Free-plan catches: a
   small "Sent with Brevo" sticker on emails and account approval
   before sending starts. When a domain is bought later, authenticate
   it in Brevo for a cleaner sender. The app skips Brevo gracefully
   when it is not configured.
6. **Cloudflare Workers** (hosting, free subdomain) — this app has server
   API routes (Paystack initialize/verify/webhook, HighLevel sync), so it
   deploys to **Cloudflare Workers** via the OpenNext adapter
   (`@opennextjs/cloudflare` + Wrangler, already configured:
   `wrangler.jsonc`, `open-next.config.ts`), **not** Cloudflare Pages
   static hosting — so the free address ends in **`workers.dev`**, not
   `pages.dev`. Create a free Cloudflare account, then deploy from the
   GitHub repo (Workers Builds) or locally with `npm run deploy`
   (`npm run preview` runs it locally in the Workers runtime first).
   Cloudflare assigns the exact address, in the form
   `https://ai.creatorhub.workers.dev` — the worker name in
   `wrangler.jsonc` is `ai` (Sam's choice, 2026-12-24); claim the
   `creatorhub` account subdomain at Cloudflare signup (availability is
   only confirmed then). Add every variable from
   `.env.example` in the Worker's settings (secrets as encrypted secrets,
   never in the repo), and set `NEXT_PUBLIC_SITE_URL` to the assigned
   `workers.dev` address. When profits allow, buy a custom domain, attach
   it to the same Worker, update `NEXT_PUBLIC_SITE_URL` and the Paystack
   webhook URL, and verify the domain in Brevo.
7. **Before launch checklist**
   - [x] Prices set (₦1,500 / ₦25,000 / ₦65,000 — Admin → Settings / `lib/config.ts` / settings table)
   - [ ] Record and add the 9 lesson videos (Admin → Lessons)
   - [ ] Add real resources in Admin → Resources (production starts empty —
         no example content is loaded; Sam's draft packs are ready to load)
   - [ ] Set cohort dates; review Terms/Privacy/Refund drafts
   - [ ] Set a real order-bump price/headline in Admin → Coupons, or leave it off
   - [ ] Run `supabase/production-wiring.sql`; set Supabase Auth URLs + Brevo SMTP
   - [ ] Make one real ₦1,500 test purchase end to end
   - [x] Demo shortcuts/example data: hidden automatically in production

## Costs (lean stack)

Building/testing: ₦0. Lean launch: **₦0 fixed** — Cloudflare Workers free
plan on a free `workers.dev` subdomain (no domain purchase) + Supabase free
tier + Brevo free tier (auth/system email only; receipts via Paystack,
marketing via HighLevel) + Paystack per-sale fee only. Later, from profits:
a custom domain (~$11/year) and, once students are paying, Supabase
(~$25/mo) / Cloudflare paid plan if usage needs it.

## Tech notes

- Next.js App Router + TypeScript, plain CSS, mobile-first.
- Production backend: `supabase/schema.sql` (tables + RLS), Paystack
  initialize/verify/webhook API routes, HighLevel sync helper, Brevo helper.
- Hosting: Cloudflare Workers via the OpenNext adapter
  (`@opennextjs/cloudflare`, `wrangler.jsonc` with `nodejs_compat` — needed
  for the Node `crypto` HMAC check in `lib/server/paystack.ts` — and the
  `ASSETS` binding). `npm run preview` builds and previews in the Workers
  runtime; `npm run deploy` builds and deploys; `npm run cf-typegen`
  regenerates Cloudflare binding types.
- `npm test` runs the video/owner/welcome/production-wiring tests. `npm run build` builds all routes.

## UI/UX upgrade (2026-12-20)
Guided by the UI UX Pro Max skill (ux/style/typography/chart/icons domains +
pro-rules checklist), keeping Sam's plain-white/deep-brown premium identity:
semantic CSS tokens, 16px base type, >=44px touch targets, visible focus,
SVG icons (no emoji UI icons), mobile bottom navigation for students/admin,
inline form errors/feedback, progress steps + empty states, reduced-motion
support, responsive 375–1440 with no horizontal scroll.
Verify with `node scripts/verify-uiux.mjs` against `next start -p 3100`.

## Welcome message (Sam, 2026-12-20)

At the very top of the student dashboard, above announcements and
progress: a personalised greeting ("Welcome, {first name} — a message
from Sam"), a heading and message text, and — only if Sam adds one — a
welcome video behind a tap-to-play poster, so no data is used until the
student taps. No video added means text only. Students can collapse it
to a slim "Welcome message from Sam" bar and reopen it anytime; editing
the message re-shows the new version expanded. Sam edits heading, text,
video host/link (same multi-host picker as lessons) and on/off in
**Admin → Settings**, with a live preview. The seeded text is a labelled
**draft in Sam's voice** (no income claims) for him to make his own;
`{name}` and `{price}` in the text fill in per student. Production:
`welcome` row in `public.settings` (signed-in students read, admin
writes), dismissal stored per student in
`profiles.welcome_dismissed_for`.

## Student features (approved 2026-12-20)

- **Onboarding** (`/onboarding`): goal, level, weekly time — one
  question at a time, selecting an answer automatically moves to the
  next question, and no question count is ever shown (Sam's design).
  Skippable, editable in Profile. The dashboard shows a
  personalised "Your path" lesson order plus a first-win checklist.
- **Proper lesson player**: prev/next navigation, mark complete, private
  per-lesson notes, written-lesson transcript, copy-prompt buttons,
  low-data tap-to-load mode, playback speed + real resume for direct
  MP4/HLS, and an honest manual timestamp note for iframe embeds
  (embed players do not report position — no fake resume).
- **Assignments with feedback — PAID ONLY**: each lesson has a practical
  assignment; Resources+Community students (₦1,500) submit a video link
  and get lecturer feedback in `/admin/submissions`, with featured Wins
  shown to paid students. Free users see only a locked teaser — enforced
  in demo UI and by RLS on `public.submissions`.
- **Certificate at 9/9** (`/certificate`): generated entirely in the
  student's browser (canvas PNG download + print-to-PDF + WhatsApp/X
  share) — ₦0 per certificate, no paid service, no external fonts.
- **Reminders were rejected by Sam over cost** — no notification system.

## Owner tools (approved 2026-12-20, all ₦0 extra)

Sam approved all five after a cost check. Everything runs on the platform's
own database — no paid services, and announcements never send email.

- **Student CRM** (`/admin/students`): search by name/email, segment
  filters (All/Free/Paid/Cohort/Private/Inactive), per-student detail
  (progress, purchases, goal/level, joined/last active, referral source),
  CSV export, and manual grant/revoke of Resources + Community for
  students who pay Sam directly (admin-only `access_grants` RLS).
- **Announcements** (`/admin/announcements`): in-app only. Title, message,
  target segment (all/free/paid/cohort/private), optional expiry,
  edit/switch off. Students see matching announcements on their dashboard
  and can dismiss them; segment targeting is enforced by RLS
  (`announcement_visible()`), not just the UI.
- **Coupons + order bump** (`/admin/coupons`): percentage or fixed-₦ codes,
  per-offer or any offer, expiry, max uses, on/off. Students apply codes
  on the pricing page with clear invalid/expired/used-up errors. Checkout
  amounts are resolved server-side (`lib/server/checkout.ts`): list price,
  coupon and bump price are read from the database, a pending payment row
  records the expected amount, and verify/webhook compare Paystack's
  confirmed amount against it before granting access or recording the
  redemption (one per payment reference). Coupon codes are not readable
  by students in the database, so they cannot be enumerated.
  The **order bump** shows a one-tap cohort offer right after a Resources
  purchase. The seeded ₦20,000 bump price is an **example for Sam to
  change or disable** in Admin → Coupons — not his chosen price.
  Example coupons (EXAMPLE10 / EXPIRED500 / FULLCODE) are labelled; switch
  them off before launch.
- **Referrals** (`/admin/referrals`): tracking only. Every student has a
  share link (`/signup?ref=CODE`, copy + WhatsApp) on dashboard/profile;
  signups are attributed, and the admin report shows signups, paid
  conversions and referred revenue per referrer. The reward setting is
  **off by default and nothing is promised** anywhere; Sam can switch it
  on and write the exact reward wording himself.
- **Funnel analytics** (`/admin/analytics`): visitors → free signups →
  Lesson 1 complete → paid Resources → cohort, with counts and conversion
  % at every step (always as text, never colour alone) and 7/30/all-time
  ranges. Counted from first-party events (`public.events`: public page
  views, signups, lesson completions, purchases) — no third-party
  analytics or advertising cookies. Demo example events are labelled.

Verify with `node scripts/verify-owner-tools.mjs` against
`next start -p 3100`. `npm test` covers video embeds + owner-tool logic
(segments, announcement targeting, coupon validation/discounts, funnel).
