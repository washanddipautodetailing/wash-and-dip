-- Wash & Dip update 2: admins can search people and message them; messages with team members are private.
-- Run ONCE in Supabase → SQL Editor, after supabase-update-1.sql. Existing messages are kept.
-- It is all-or-nothing: if any line fails, nothing is changed.
reset role; -- the SQL Editor may be set to run as a signed-in user, who cannot change the database
begin;

create function public.on_team(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s join auth.users u on lower(u.email) = lower(s.email) where u.id = p_user)
$$;

-- team = written while that person was on the team. Stored, so it stays private after they leave the team.
alter table public.messages add column team boolean not null default false;
update public.messages set team = public.on_team(customer_id);
create function public.mark_team_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.team := public.on_team(new.customer_id);
  return new;
end $$;
create trigger messages_mark_team before insert on public.messages
  for each row execute function public.mark_team_message();

-- Your own conversation; admins: all; staff: customers only.
create function public.sees_chat(p_customer uuid, p_team boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_customer = auth.uid(), false) or public.is_admin() or (public.works_jobs() and not p_team)
$$;
drop policy "own chat or staff" on public.messages;
drop policy "send as yourself" on public.messages;
create policy "read allowed chats" on public.messages for select to authenticated using (public.sees_chat(customer_id, team));
create policy "send in allowed chats" on public.messages for insert to authenticated
  with check (case when from_shop then customer_id <> auth.uid() and public.sees_chat(customer_id, team) else customer_id = auth.uid() end);

-- Inbox: the newest message of each conversation this person may read.
drop function public.chat_threads();
create function public.chat_threads() returns table
  (customer_id uuid, name text, role text, plate text, ticket_no bigint, body text, from_shop boolean, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.customer_id, coalesce(nullif(trim(concat_ws(' ', pr.first_name, pr.last_name)), ''), case when s.role is not null then u.email::text end),
    s.role, t.plate, t.ticket_no, m.body, m.from_shop, m.created_at
  from (select distinct on (x.customer_id) x.* from public.messages x where public.sees_chat(x.customer_id, x.team) order by x.customer_id, x.id desc) m
  join auth.users u on u.id = m.customer_id
  left join public.profiles pr on pr.id = m.customer_id
  left join lateral (select role from public.staff where lower(email) = lower(u.email) limit 1) s on true
  left join lateral (select plate, ticket_no from public.tickets where customer_id = m.customer_id order by ticket_no desc limit 1) t on true
  order by m.id desc limit 200
$$;

-- Admins only: find anyone with an account by name, email, mobile or plate. Team members come first.
create function public.chat_people(p_search text default '') returns table (id uuid, name text, email text, role text)
language sql stable security definer set search_path = '' as $$
  select u.id, coalesce(nullif(trim(concat_ws(' ', pr.first_name, pr.last_name)), ''), u.email::text), u.email::text, s.role
  from auth.users u
  left join public.profiles pr on pr.id = u.id
  left join lateral (select role from public.staff where lower(email) = lower(u.email) limit 1) s on true
  where public.is_admin() and u.id <> auth.uid()
    and (position(lower(trim(p_search)) in lower(concat_ws(' ', pr.first_name, pr.last_name, u.email, pr.mobile))) > 0
      or exists (select 1 from public.tickets where customer_id = u.id and position(upper(trim(p_search)) in plate) > 0))
  order by s.role is null, 2 limit 30
$$;

revoke execute on function public.on_team(uuid) from public, anon, authenticated;
revoke execute on function public.mark_team_message() from public, anon, authenticated;
revoke execute on function public.sees_chat(uuid, boolean) from public, anon;
revoke execute on function public.chat_threads() from public, anon;
revoke execute on function public.chat_people(text) from public, anon;
grant execute on function public.sees_chat(uuid, boolean) to authenticated;
grant execute on function public.chat_threads() to authenticated;
grant execute on function public.chat_people(text) to authenticated;

commit;
