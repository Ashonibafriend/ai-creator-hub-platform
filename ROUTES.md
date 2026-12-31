# AI Creator Hub — pages checklist

| # | Page | Route |
|---|------|-------|
| 1 | Home (public) — logged-in users are sent straight to their dashboard | `/` |
| 2 | Free course / curriculum | `/course` |
| 3 | Resources + Community pricing (₦1,500) | `/pricing` |
| 4 | Cohort / 1-month challenge, weekly teaching with Sam (₦25,000) | `/cohort` |
| 5 | Private 1-on-1 lessons (₦65,000) | `/private` |
| 6 | About Sam + FAQ | `/about` |
| 7 | Sign up | `/signup` |
| 8 | Log in | `/login` |
| 9 | Forgot / reset password | `/forgot-password` |
| 9b | Set new password (reset-email landing) | `/reset-password` |
| 10 | Student dashboard (welcome message at top — text + optional tap-to-play video, collapsible to a slim bar — then announcements, progress hero: % complete, next lesson, access status, recent community) | `/dashboard` |
| 11 | Lesson player (9 lessons) | `/learn/[slug]` e.g. `/learn/talking-head-videos` |
| 12 | Central resources — all 9 lessons as cards, tap a card for that lesson's resources | `/resources` |
| 12b | Dedicated resources page for one lesson (locked titles + unlock for free students; full contents with copy/download for paid/admin). Lesson-area Resources card/rows link here | `/resources/[slug]` e.g. `/resources/talking-head-videos` |
| 13 | Community feed | `/community` |
| 14 | Community post + comments | `/community/[id]` e.g. `/community/ex1` |
| 15 | Profile & settings | `/profile` |
| 16 | My purchases | `/purchases` |
| 17 | Payment success | `/payment-success` |
| 18 | Cohort room | `/cohort-room` |
| 19 | Private sessions / booking | `/my-sessions` |
| 20 | Lecturer/admin KPI dashboard (students, conversion, revenue by offer, completion, content, community) | `/admin` |
| 21 | Admin lessons (video host picker) | `/admin/lessons` |
| 22 | Admin resources | `/admin/resources` |
| 23 | Admin students (CRM: search, segments, detail, CSV export, grant/revoke Resources) | `/admin/students` |
| 24 | Admin payments | `/admin/payments` |
| 25 | Admin community moderation | `/admin/moderation` |
| 26 | Admin settings (welcome message editor + preview, prices, cohort dates, HighLevel) | `/admin/settings` |
| 27 | Terms | `/terms` |
| 28 | Privacy policy | `/privacy` |
| 29 | Refund policy | `/refund` |
| 30 | Onboarding — one question at a time, auto-advance on select, no visible question count (goal / level / weekly time, skippable) | `/onboarding` |
| 31 | Assignments & feedback overview — **paid students only** | `/assignments` |
| 32 | Certificate (earned at 9/9, free in-browser PNG/print) | `/certificate` |
| 33 | Admin assignment submissions / feedback queue | `/admin/submissions` |
| 34 | Admin announcements (in-app only, segment-targeted, dismissible — no email) | `/admin/announcements` |
| 35 | Admin coupons & order bump (codes, expiry/limits, bump price on/off) | `/admin/coupons` |
| 36 | Admin referrals (tracking report; reward off by default) | `/admin/referrals` |
| 37 | Admin funnel analytics (visitors → signups → Lesson 1 → paid → cohort) | `/admin/analytics` |
| 38 | Ask Sam knowledge chatbot (signed-in; free 5/day, paid 50/day) | `/ask-sam` |

API routes (not pages): `/api/paystack/initialize`, `/api/paystack/verify`,
`/api/paystack/webhook`, `/api/highlevel/sync`, `/api/ask-sam`.
