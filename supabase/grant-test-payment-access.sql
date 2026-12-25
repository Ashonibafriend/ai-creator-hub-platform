-- Grant Resources + Community access to the test-payment account.
-- Run once in Supabase SQL Editor. Safe to run again.
insert into public.access_grants (user_id, product)
select id, 'resources' from auth.users
where lower(email) = 'ashonibafriend1@gmail.com'
on conflict (user_id, product) do nothing;

select u.email, g.product, g.granted_at
from public.access_grants g
join auth.users u on u.id = g.user_id
where lower(u.email) = 'ashonibafriend1@gmail.com';
