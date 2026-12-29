-- Ask Sam daily limits (Sam runs once in Supabase SQL Editor). Idempotent.
create table if not exists public.ask_sam_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);
alter table public.ask_sam_usage enable row level security;
-- No student policies: only the server (service role) reads/writes usage.
select 'ask_sam_usage ready' as result;
