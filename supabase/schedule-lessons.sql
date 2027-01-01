-- Scheduled lesson publishing (2027-01-01): Sam schedules a lesson
-- in Admin (status = Scheduled + date/time, Africa/Lagos). It is
-- stored published=false with body.publishAt (ISO UTC), hidden from
-- students by RLS. This job flips it live every minute when due,
-- even if nobody is on the site. Run once in Supabase SQL Editor,
-- in the SAME visit as lesson-parts.sql + lesson-3-comedy-title.sql.
-- Safe to run again.
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job
  where jobname = 'publish-scheduled-lessons';
select cron.schedule('publish-scheduled-lessons', '* * * * *', $$
  update public.lessons
     set published = true, updated_at = now()
   where published = false
     and body ? 'publishAt'
     and (body->>'publishAt')::timestamptz <= now();
$$);
select 'scheduled lessons ready' as result, count(*) as cron_jobs
  from cron.job where jobname = 'publish-scheduled-lessons';
