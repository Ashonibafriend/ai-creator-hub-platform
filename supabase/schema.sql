-- AI Creator Hub — Supabase (Postgres) schema + Row Level Security
-- Run this in Supabase → SQL Editor. Model:
--   * Lessons are FREE for any signed-in student.
--   * Resources + community require paid access (product = 'resources').
--   * Cohort room requires 'cohort'; private sessions require 'private'.
--   * Admin role (profiles.role = 'admin') can manage everything.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, position int not null, title text not null, subtitle text default '',
  body jsonb not null default '{}'::jsonb,           -- intro/definition/purpose/audience/steps
  video_provider text not null default 'youtube'
    check (video_provider in ('youtube','vimeo','bunny','cloudflare','mux','wistia','sproutvideo','direct')),
  video_id text not null default '', image_url text default '',
  published boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons(id) on delete cascade,
  kind text not null check (kind in ('Prompt pack','Guide')),
  title text not null, body text not null default '',
  created_at timestamptz not null default now()
);
-- One row per user per product they own. Granted ONLY by the server after
-- Paystack confirms payment (webhook/verify), never by the browser.
create table if not exists public.access_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product text not null check (product in ('resources','cohort','private')),
  granted_at timestamptz not null default now(),
  unique (user_id, product)
);
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,              -- Paystack reference (idempotency key)
  user_id uuid references auth.users(id) on delete set null,
  email text not null, product text not null,
  amount_kobo int not null, currency text not null default 'NGN',
  status text not null default 'pending' check (status in ('pending','success','failed')),
  raw jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'General', title text not null, body text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null, created_at timestamptz not null default now()
);
create table if not exists public.community_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (post_id, user_id)
);
create table if not exists public.cohort_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cohort_start date, cohort_end date,
  created_at timestamptz not null default now(), unique (user_id, cohort_start)
);
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null default 'private', requested_at timestamptz not null,
  note text default '', status text not null default 'Requested',
  created_at timestamptz not null default now()
);
create table if not exists public.settings (
  key text primary key, value jsonb not null, updated_at timestamptz not null default now()
);
insert into public.settings(key,value) values
  ('prices','{"resources":1500,"cohort":25000,"private":65000}'::jsonb)  -- Sam's prices, chosen 2026-12-20; editable in Admin Settings
on conflict (key) do nothing;

-- Helpers ---------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
create or replace function public.has_access(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.access_grants where user_id = auth.uid() and product = p);
$$;

-- Row Level Security ------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.resources enable row level security;
alter table public.access_grants enable row level security;
alter table public.payments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_likes enable row level security;
alter table public.cohort_members enable row level security;
alter table public.bookings enable row level security;
alter table public.settings enable row level security;

-- Profiles: own row; admin sees all.
create policy profiles_self on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_update_self on public.profiles for update using (id = auth.uid());
-- Lessons: FREE for any signed-in student; admin writes.
create policy lessons_read on public.lessons for select using (auth.uid() is not null and (published or public.is_admin()));
create policy lessons_admin on public.lessons for all using (public.is_admin()) with check (public.is_admin());
-- Resources: PAID only. This is the paywall, enforced by the database.
create policy resources_paid on public.resources for select using (public.has_access('resources'));
create policy resources_admin on public.resources for all using (public.is_admin()) with check (public.is_admin());
-- Access grants & payments: read own; writes happen server-side with the
-- service-role key (which bypasses RLS) after Paystack confirmation.
create policy grants_read_own on public.access_grants for select using (user_id = auth.uid() or public.is_admin());
create policy payments_read_own on public.payments for select using (user_id = auth.uid() or public.is_admin());
-- Progress: own rows.
create policy progress_own on public.lesson_progress for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Community: PAID only (Sam's model). Authors edit own; admin moderates.
create policy posts_paid_read on public.community_posts for select
  using (public.has_access('resources') and (not hidden or public.is_admin()));
create policy posts_paid_insert on public.community_posts for insert
  with check (public.has_access('resources') and author_id = auth.uid());
create policy posts_author_update on public.community_posts for update
  using (author_id = auth.uid() or public.is_admin());
create policy comments_paid_read on public.community_comments for select using (public.has_access('resources'));
create policy comments_paid_insert on public.community_comments for insert
  with check (public.has_access('resources') and author_id = auth.uid());
create policy likes_paid on public.community_likes for all
  using (public.has_access('resources')) with check (public.has_access('resources') and user_id = auth.uid());
-- Cohort & bookings.
create policy cohort_read on public.cohort_members for select using (user_id = auth.uid() or public.is_admin());
create policy bookings_own on public.bookings for all
  using (user_id = auth.uid() or public.is_admin())
  with check ((user_id = auth.uid() and public.has_access('private')) or public.is_admin());
-- Settings (prices etc.): public read for pricing pages; admin writes.
-- Prices etc. are public (pricing pages); the welcome message (which may
-- carry Sam's video link) is for signed-in students only.
create policy settings_read on public.settings for select
  using (key <> 'welcome' or auth.uid() is not null);
create policy settings_admin on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- Student features (approved 2026-12-20) -----------------------------------
-- Onboarding answers on the profile (60-second setup; editable in Profile).
alter table public.profiles add column if not exists goal text default '';
alter table public.profiles add column if not exists level text default '';
alter table public.profiles add column if not exists weekly_time text default '';
alter table public.profiles add column if not exists onboarding_completed_at timestamptz;

-- Private per-lesson notes + playback position (own rows only).
-- Direct MP4/HLS stores real seconds; iframe embeds store a manual
-- timestamp note because embed players do not report position.
create table if not exists public.lesson_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  body text not null default '', updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create table if not exists public.lesson_playback (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  seconds int not null default 0, manual_note text default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
alter table public.lesson_notes enable row level security;
alter table public.lesson_playback enable row level security;
create policy notes_own on public.lesson_notes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy playback_own on public.lesson_playback for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Assignments with lecturer feedback: PAID ONLY (Sam's rule).
-- Free users cannot insert, cannot read anyone's submissions, and cannot
-- see featured Wins. Paid students read own + featured; admin reads all
-- and is the only role that can write feedback/status/featured.
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  url text not null, note text default '',
  status text not null default 'pending' check (status in ('pending','reviewed')),
  feedback text default '', featured boolean not null default false,
  created_at timestamptz not null default now(), reviewed_at timestamptz
);
alter table public.submissions enable row level security;
create policy submissions_paid_insert on public.submissions for insert
  with check (public.has_access('resources') and user_id = auth.uid());
create policy submissions_paid_read on public.submissions for select
  using (public.is_admin()
    or (public.has_access('resources') and (user_id = auth.uid() or featured)));
create policy submissions_admin_update on public.submissions for update
  using (public.is_admin()) with check (public.is_admin());
create policy submissions_admin_delete on public.submissions for delete
  using (public.is_admin());

-- Certificates: issued at 9/9, generated free in the browser (PNG/print).
-- This table only records the certificate ID for verification.
create table if not exists public.certificates (
  id text primary key,              -- e.g. ACH-2026-ABC123
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, issued_at timestamptz not null default now(),
  unique (user_id)
);
alter table public.certificates enable row level security;
create policy certificates_read_own on public.certificates for select
  using (user_id = auth.uid() or public.is_admin());
-- A student may record a certificate only after completing every
-- published lesson (checked in the database, not trusted from the browser).
create policy certificates_insert_complete on public.certificates for insert
  with check (user_id = auth.uid() and (
    select count(*) from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id and l.published
    where lp.user_id = auth.uid()
  ) >= (select count(*) from public.lessons where published));

-- Owner tools (approved 2026-12-20; all ₦0 extra — own database only) ----
-- CRM: last-active + referral attribution on the profile.
alter table public.profiles add column if not exists last_active_at timestamptz;
alter table public.profiles add column if not exists referral_code text unique;
alter table public.profiles add column if not exists referred_by text default '';
create index if not exists profiles_referred_by_idx on public.profiles(referred_by);
-- Manual grant/revoke from the CRM (student paid Sam directly):
-- admin may insert/delete access grants; students still cannot.
create policy grants_admin_insert on public.access_grants for insert
  with check (public.is_admin());
create policy grants_admin_delete on public.access_grants for delete
  using (public.is_admin());

-- Announcements: IN-APP ONLY (no email — Sam rejected reminder/email
-- systems over cost). Segment targeting enforced here, not just in UI:
-- paid = resources/cohort/private access; free = none of those.
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text not null,
  segment text not null default 'all'
    check (segment in ('all','free','paid','cohort','private')),
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.announcement_dismissals (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  dismissed_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);
create or replace function public.announcement_visible(seg text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or case seg
    when 'all' then auth.uid() is not null
    when 'free' then auth.uid() is not null
      and not public.has_access('resources')
      and not public.has_access('cohort')
      and not public.has_access('private')
    when 'paid' then public.has_access('resources')
      or public.has_access('cohort') or public.has_access('private')
    when 'cohort' then public.has_access('cohort')
    when 'private' then public.has_access('private')
    else false end;
$$;
alter table public.announcements enable row level security;
alter table public.announcement_dismissals enable row level security;
create policy announcements_read on public.announcements for select
  using (active and (expires_at is null or expires_at > now())
    and public.announcement_visible(segment));
create policy announcements_admin on public.announcements for all
  using (public.is_admin()) with check (public.is_admin());
create policy dismissals_own on public.announcement_dismissals for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Coupons + order bump. Coupon codes are NOT readable by students (no
-- select policy): validation happens server-side in
-- lib/server/checkout.ts so codes cannot be enumerated from the browser.
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  kind text not null check (kind in ('percent','fixed')),
  value int not null check (value > 0),
  product text not null default 'any'
    check (product in ('any','resources','cohort','private')),
  expires_at timestamptz, max_uses int not null default 0,  -- 0 = unlimited
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons(id) on delete cascade,
  reference text unique not null,   -- one redemption per payment (idempotent)
  user_id uuid references auth.users(id) on delete set null,
  email text not null, product text not null, discount_kobo int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;
create policy coupons_admin on public.coupons for all
  using (public.is_admin()) with check (public.is_admin());
create policy redemptions_admin_read on public.coupon_redemptions for select
  using (public.is_admin());
-- Redemption inserts happen server-side (service role) after Paystack
-- confirms payment; no browser insert policy.
alter table public.payments add column if not exists coupon_code text;
alter table public.payments add column if not exists discount_kobo int not null default 0;
-- EXAMPLE order-bump price so the flow can be tested — Sam sets his real
-- price (or disables it) in Admin → Coupons before launch.
insert into public.settings(key,value) values
  ('order_bump','{"enabled":true,"price":20000,"headline":"Add a cohort seat now — one month learning with Sam, weekly teaching"}'::jsonb),
  ('referral_reward','{"enabled":false,"note":""}'::jsonb)  -- tracking only, nothing promised
on conflict (key) do nothing;

-- Funnel events: first-party only (page_view/signup/lesson_complete/
-- purchase). No third-party analytics, no advertising cookies.
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('page_view','signup','lesson_complete','purchase')),
  path text default '', product text default '', lesson_slug text default '',
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists events_type_created_idx on public.events(type, created_at);
alter table public.events enable row level security;
-- Anyone may record a public page view; signed-in students record their
-- own signup/lesson events. Purchase events are server-side only.
create policy events_insert_page_view on public.events for insert
  with check (type = 'page_view' and (user_id is null or user_id = auth.uid()));
create policy events_insert_own on public.events for insert
  with check (type in ('signup','lesson_complete') and user_id = auth.uid());
create policy events_admin_read on public.events for select
  using (public.is_admin());

-- Welcome message (Sam, 2026-12-20) ----------------------------------------
-- Top of the student dashboard: text always, video only if Sam adds one
-- (same multi-host picker as lessons; empty videoId = text only).
-- Stored in settings: signed-in students read it (settings_read above),
-- only admin writes (settings_admin). Seeded with DRAFT text for Sam to
-- edit in Admin → Settings; {name} and {price} are filled in per student.
insert into public.settings(key,value) values
  ('welcome', $json${
    "enabled": true,
    "heading": "Welcome to AI Creator Hub",
    "body": "I am Sam, and I am glad you are here. In this course I will show you, step by step, how to create videos with AI — the same way I create mine.\n\nThere are 9 lessons, one for each type of video: talking head, UGC, product demonstration and comedy skits, cinematic adverts, short drama, 3D cartoons, voice-over YouTube videos, videos with music for adverts, and animation. Every lesson is free, and you can watch them in any order — start with the type of video you want to make first, or follow the path on your dashboard below.\n\nWhen you are ready to go faster, unlock Resources + Community for {price}: you get my copy-and-paste prompt packs and step-by-step guides for every lesson, assignments with my feedback on your videos, and a community of students posting their results and helping each other.\n\nFor now, start with your first lesson below. Create something today — that is how this works.",
    "videoProvider": "youtube",
    "videoId": "",
    "draft": true,
    "updatedAt": "draft-2026-12-20"
  }$json$::jsonb)
on conflict (key) do nothing;
-- Per-student dismissal: the updatedAt stamp of the welcome version the
-- student collapsed to the slim bar ('' = expanded). Editing the message
-- bumps updatedAt, so the new version shows expanded again. Students
-- update their own profile row (profiles_update_self); admin reads all.
alter table public.profiles add column if not exists welcome_dismissed_for text default '';

-- Signup -> profile (added 2026-12-20, before first production run) -------
-- Without this, a new student account exists in auth.users but has no
-- profiles row, so role/progress/onboarding have nowhere to live and
-- is_admin() can never match. The trigger creates the profile the moment
-- someone signs up; the insert policy covers any client-side fallback.
create policy profiles_insert_self on public.profiles for insert
  with check (id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Making Sam the admin (run ONCE, after Sam has signed up on the live
-- site with his own email — replace the address, then run this one line
-- in the SQL Editor):
--   update public.profiles set role = 'admin'
--   where email = 'sam@example.com';
