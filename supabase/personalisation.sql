-- AI Creator Hub — profile personalisation (Sam-approved 2026-12-25, ₦0)
-- Run ONCE in Supabase → SQL Editor (idempotent: safe to re-run).
-- Adds: profile picture + theme + accent colour on profiles, author
-- avatar snapshots for community, and the public "avatars" storage
-- bucket (public read, each student writes only their own folder).
-- The site works before this runs (settings save on the device); after
-- it runs they follow the student across devices.

-- 1. Personalisation columns on the profile.
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists theme text not null default 'system'
  check (theme in ('system','light','dark'));
alter table public.profiles add column if not exists accent text not null default 'brown'
  check (accent in ('brown','gold','green','navy','plum','terracotta'));

-- 2. Author avatar snapshots (community shows photos without exposing
--    other students' profile rows — same pattern as author_name).
alter table public.community_posts    add column if not exists author_avatar text default '';
alter table public.community_comments add column if not exists author_avatar text default '';

-- 3. Storage bucket for profile pictures. Public read (avatars appear
--    in the community); 2 MB cap + image types only as a backstop —
--    the site already resizes to <=512px before uploading.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152,
        array['image/webp','image/jpeg','image/png'])
on conflict (id) do update
  set public = true, file_size_limit = 2097152,
      allowed_mime_types = array['image/webp','image/jpeg','image/png'];

-- 4. Storage policies: anyone may READ avatars; a signed-in student may
--    write/replace/delete only inside their own folder (<user-id>/...).
drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects for select
  using (bucket_id = 'avatars');
drop policy if exists avatars_owner_insert on storage.objects;
create policy avatars_owner_insert on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists avatars_owner_update on storage.objects;
create policy avatars_owner_update on storage.objects for update
  using (bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists avatars_owner_delete on storage.objects;
create policy avatars_owner_delete on storage.objects for delete
  using (bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text);

-- 5. Google sign-in: new profiles adopt the Google name + Gmail photo
--    (full_name / avatar_url / picture in user metadata) automatically.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare code text;
begin
  code := upper(regexp_replace(split_part(coalesce(new.email,''),'@',1),
          '[^a-zA-Z0-9]','','g'));
  code := left(coalesce(nullif(code,''),'STUDENT'),8) || '-' ||
          upper(substr(md5(new.id::text),1,4));
  insert into public.profiles (id, email, name, avatar_url, referral_code, referred_by, last_active_at)
  values (new.id, coalesce(new.email,''),
          coalesce(new.raw_user_meta_data ->> 'name',
                   new.raw_user_meta_data ->> 'full_name',''),
          coalesce(new.raw_user_meta_data ->> 'avatar_url',
                   new.raw_user_meta_data ->> 'picture'),
          code,
          coalesce(new.raw_user_meta_data ->> 'referred_by',''), now())
  on conflict (id) do nothing;
  insert into public.events (type, user_id) values ('signup', new.id);
  return new;
end $$;

-- Check: expect avatar_bucket = 1, personalisation_columns = 3.
select (select count(*) from storage.buckets where id = 'avatars') as avatar_bucket,
       (select count(*) from information_schema.columns
         where table_schema = 'public' and table_name = 'profiles'
           and column_name in ('avatar_url','theme','accent'))
         as personalisation_columns;
