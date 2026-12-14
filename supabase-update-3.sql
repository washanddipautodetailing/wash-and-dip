-- Wash & Dip update 3: the admins' Customers page.
-- Run ONCE in Supabase > SQL Editor, after supabase-update-2.sql. It only adds a way to read; no data is changed.
reset role; -- the SQL Editor may be set to run as a signed-in user, who cannot change the database
begin;

-- Admins only: customers with an account (not the team), with their visits and loyalty stamps.
-- points = stamps minus used rewards. total = how many customers match, also beyond the 100 returned.
create function public.customer_list(p_search text default '') returns table
  (id uuid, name text, email text, mobile text, joined timestamptz, plates text[], visits bigint, spent bigint, last_visit timestamptz,
   stamps bigint, points bigint, total bigint)
language sql stable security definer set search_path = '' as $$
  select u.id, coalesce(nullif(trim(concat_ws(' ', pr.first_name, pr.last_name)), ''), u.email::text), u.email::text, pr.mobile, pr.created_at,
    t.plates, t.visits, t.spent, t.last_visit, l.stamps, l.points, count(*) over ()
  from auth.users u
  left join public.profiles pr on pr.id = u.id
  cross join lateral (
    select coalesce(array_agg(distinct plate) filter (where status <> 'cancelled'), '{}') as plates, count(*) filter (where status = 'collected') as visits,
      coalesce(sum(tickets.total) filter (where paid), 0)::bigint as spent, max(collected_at) as last_visit
    from public.tickets where customer_id = u.id) t
  cross join lateral (
    select count(*) filter (where loyalty_log.points > 0) as stamps, coalesce(sum(loyalty_log.points), 0)::bigint as points
    from public.loyalty_log where customer_id = u.id) l
  where public.is_admin() and not public.on_team(u.id)
    and (position(lower(trim(p_search)) in lower(concat_ws(' ', pr.first_name, pr.last_name, u.email, pr.mobile))) > 0
      or exists (select 1 from public.tickets where customer_id = u.id and position(upper(trim(p_search)) in plate) > 0))
  order by lower(coalesce(nullif(trim(concat_ws(' ', pr.first_name, pr.last_name)), ''), u.email::text)), u.id limit 100
$$;

revoke execute on function public.customer_list(text) from public, anon;
grant execute on function public.customer_list(text) to authenticated;

commit;
