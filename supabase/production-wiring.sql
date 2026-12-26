-- AI Creator Hub — production wiring (run ONCE in Supabase → SQL Editor,
-- AFTER schema.sql and seed-lessons.sql, which Sam already ran).
-- Idempotent: safe to re-run. Adds the columns/policies the wired-up
-- production frontend needs, fixes a privilege-escalation hole, and
-- switches OFF the example order bump so it can never go live by accident.

-- 1. Display-name snapshots (community/submissions show author names
--    without exposing other students' profile rows).
alter table public.community_posts    add column if not exists author_name text default '';
alter table public.community_comments add column if not exists author_name text default '';
alter table public.submissions        add column if not exists student_name text default '';
alter table public.submissions        add column if not exists student_email text default '';

-- 2. Student prefs + onboarding skip flag on the profile.
alter table public.profiles add column if not exists onboarding_skipped boolean not null default false;
alter table public.profiles add column if not exists started_lessons jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists last_lesson text default '';
alter table public.profiles add column if not exists low_data boolean not null default false;

-- 3. Lessons are free WITH a free account (gate, Sam 2026-12-26):
--    full lesson rows are signed-in only; visitors get the
--    lesson_catalog metadata view (see gate-free-course.sql).
drop policy if exists lessons_read on public.lessons;
create policy lessons_read on public.lessons for select
  using (auth.uid() is not null and (published or public.is_admin()));

-- 4. Admin CRM needs every student's progress count.
drop policy if exists progress_admin_read on public.lesson_progress;
create policy progress_admin_read on public.lesson_progress for select
  using (public.is_admin());

-- 5. SECURITY: profiles_update_self let a student update ANY column of
--    their own row — including role='admin'. Block identity/role/referral
--    changes by non-admins at the database level.
create or replace function public.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.email is distinct from old.email
       or new.referral_code is distinct from old.referral_code
       or new.referred_by is distinct from old.referred_by then
      raise exception 'protected profile columns cannot be changed';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_profile_columns on public.profiles;
create trigger protect_profile_columns before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- 6. Signup: generate the student's referral code, record who referred
--    them (from signup metadata), stamp last-active, log the funnel event.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare code text;
begin
  code := upper(regexp_replace(split_part(coalesce(new.email,''),'@',1),
          '[^a-zA-Z0-9]','','g'));
  code := left(coalesce(nullif(code,''),'STUDENT'),8) || '-' ||
          upper(substr(md5(new.id::text),1,4));
  insert into public.profiles (id, email, name, referral_code, referred_by, last_active_at)
  values (new.id, coalesce(new.email,''),
          coalesce(new.raw_user_meta_data ->> 'name',''), code,
          coalesce(new.raw_user_meta_data ->> 'referred_by',''), now())
  on conflict (id) do nothing;
  insert into public.events (type, user_id) values ('signup', new.id);
  return new;
end $$;
-- Backfill referral codes for any profile created before this script.
update public.profiles
set referral_code = left(upper(regexp_replace(split_part(email,'@',1),
      '[^a-zA-Z0-9]','','g')),8) || '-' || upper(substr(md5(id::text),1,4))
where referral_code is null or referral_code = '';

-- 7. Example order bump must NOT be live: disable it. Sam sets his real
--    price/headline (or leaves it off) in Admin → Coupons before launch.
update public.settings
set value = jsonb_set(value, '{enabled}', 'false'::jsonb), updated_at = now()
where key = 'order_bump' and (value->>'price')::int = 20000;

-- 8. Cohort dates setting (empty until Sam chooses dates in Admin →
--    Settings; no dates are invented here).
insert into public.settings(key,value)
values ('cohort_dates','{"start":"","end":""}'::jsonb)
on conflict (key) do nothing;

-- Check: expect lessons=9, bump_enabled=false.
select (select count(*) from public.lessons) as lessons,
       (select value->>'enabled' from public.settings where key='order_bump')
         as bump_enabled;
