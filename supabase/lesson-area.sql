-- AI Creator Hub — clean lesson area (2026-12-25)
-- Sam: run this once in Supabase → SQL Editor → New query → Run.
-- Safe to run more than once. Two things:
--  1. resource_catalog: titles/kinds ONLY (never the body), so free
--     students can see which resources a lesson has while the content
--     stays behind the ₦1,500 paywall (resources table RLS unchanged).
--  2. lesson_notes: private per-student notes that sync across devices
--     (already created by schema.sql; repeated here so this file stands
--     alone).

-- 1) Titles-only catalog. A plain view runs with the view owner's rights,
--    so it can list titles even though the resources table itself is
--    paid-only. The body column is deliberately NOT in the view.
create or replace view public.resource_catalog as
  select id, lesson_id, kind, title, created_at
  from public.resources;

revoke all on public.resource_catalog from public;
grant select on public.resource_catalog to anon, authenticated;

-- 2) Private lesson notes (own rows only).
create table if not exists public.lesson_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  body text not null default '', updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
alter table public.lesson_notes enable row level security;
drop policy if exists notes_own on public.lesson_notes;
create policy notes_own on public.lesson_notes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Check: expect catalog_titles = number of resources loaded (0 until the
-- draft packs are loaded), notes_table = 1.
select (select count(*) from public.resource_catalog) as catalog_titles,
       (select count(*) from pg_tables
         where schemaname = 'public' and tablename = 'lesson_notes') as notes_table;
