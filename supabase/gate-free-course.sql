-- AI Creator Hub — free-course gate (Sam, 2026-12-26)
-- Sam: run this once in Supabase → SQL Editor → New query → Run.
-- Safe to run more than once.
--
-- Visitors may see the curriculum (titles, art, step counts) but must
-- create a free account before opening a lesson. Two changes:
--  1. lesson_catalog: metadata ONLY — no written body, no video id.
--  2. lessons table: back to signed-in students only (production-wiring
--     had opened it to visitors for marketing; the catalog view now
--     covers marketing, so the full rows close again).
-- The site already requests only safe columns for visitors, so it works
-- before this runs; this closes direct API access too.

create or replace view public.lesson_catalog as
  select id, position, slug, title, subtitle, image_url,
         coalesce(jsonb_array_length(body -> 'steps'), 0) as step_count
  from public.lessons
  where published;

revoke all on public.lesson_catalog from public;
grant select on public.lesson_catalog to anon, authenticated;

drop policy if exists lessons_read on public.lessons;
create policy lessons_read on public.lessons for select
  using (auth.uid() is not null and (published or public.is_admin()));

-- Resource titles are student-only too (the lesson gate shows none).
revoke select on public.resource_catalog from anon;
grant select on public.resource_catalog to authenticated;

-- Check: expect catalog_lessons = 9, visitor_lesson_rows = 0 is NOT
-- testable from the SQL editor (it runs as owner); verify in the app
-- logged out instead.
select (select count(*) from public.lesson_catalog) as catalog_lessons;
