-- Lesson parts playlist (2026-12-31): durable per-student part progress.
-- Parts themselves live in lessons.body.parts (no schema change needed);
-- this only adds where each student stopped / which parts are done.
-- Run once in Supabase -> SQL Editor. Safe to run again.
alter table public.profiles
  add column if not exists part_progress jsonb not null default '{}'::jsonb;
select 'lesson parts progress ready' as result,
  count(*) as profiles_with_column
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles'
  and column_name = 'part_progress';
