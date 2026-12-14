-- Wash & Dip update 1: appointments, cashier role, GCash, loyalty card, add-ons, chat, expenses.
-- Run ONCE in Supabase → SQL Editor, after supabase.sql. Existing accounts, prices and tickets are kept.
-- It is all-or-nothing: if any line fails, nothing is changed.
begin;

-- ---------- Roles: each team member is staff, cashier or admin ----------
alter table public.staff add column role text not null default 'staff' check (role in ('staff', 'cashier', 'admin'));
update public.staff set role = 'admin' where admin;
alter table public.staff drop column admin;

create function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff where lower(email) = lower(auth.jwt() ->> 'email') limit 1
$$;
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.my_role() = 'admin', false)
$$;
-- Staff and admins run the jobs; cashiers only handle payments.
create function public.works_jobs() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.my_role() in ('staff', 'admin'), false)
$$;

-- Admins manage the team in the app, but can't change their own row, so they can't lock themselves out.
revoke all on public.staff from anon, authenticated;
grant select, insert, delete on public.staff to authenticated;
grant update (role) on public.staff to authenticated;
create policy "admins read team" on public.staff for select to authenticated using (public.is_admin());
create policy "admins add team" on public.staff for insert to authenticated with check (public.is_admin());
create policy "admins change others" on public.staff for update to authenticated
  using (public.is_admin() and lower(email) <> lower(auth.jwt() ->> 'email')) with check (public.is_admin());
create policy "admins remove others" on public.staff for delete to authenticated
  using (public.is_admin() and lower(email) <> lower(auth.jwt() ->> 'email'));

-- ---------- Price list ----------
-- free_wash = the services a loyalty reward can pay for.
alter table public.services add column free_wash boolean not null default false;
update public.services set free_wash = true where name = 'Car Wash';

update public.vehicle_types set name = 'Small – Sedan' where name = 'Small';
update public.vehicle_types set name = 'Medium – Crossover' where name = 'Medium';
update public.vehicle_types set name = 'Large – SUV' where name = 'Large';
update public.vehicle_types set name = 'XLarge – Pickup' where name = 'XLarge';
update public.vehicle_types set name = 'XXLarge – Van' where name = 'XXLarge';

insert into public.services (name, position)
select x.name, (select coalesce(max(position), 0) from public.services) + x.n
from (values ('Bactozero', 1), ('Premium Wash', 2)) as x (name, n)
on conflict (name) do nothing;
insert into public.service_prices (service_id, vehicle_type_id, price)
select s.id, v.id, x.price from (values
  ('Bactozero', 'Standard', 450),
  ('Premium Wash', 'Small – Sedan', 1500),
  ('Premium Wash', 'Medium – Crossover', 1800),
  ('Premium Wash', 'Large – SUV', 2200),
  ('Premium Wash', 'XXLarge – Van', 2500)
) as x (service, vehicle_type, price)
join public.services s on s.name = x.service
join public.vehicle_types v on v.name = x.vehicle_type
on conflict do nothing;

-- ---------- Tickets ----------
create function public.addons_total(a jsonb) returns integer
language sql immutable set search_path = '' as $$
  select coalesce(sum((x ->> 'price')::integer), 0)::integer from jsonb_array_elements(a) x
$$;

drop trigger tickets_fill_price on public.tickets;
drop function public.fill_ticket_price();

alter table public.tickets
  -- Walk-ins have no account; deleting an account must not delete its sales.
  alter column customer_id drop not null,
  alter column customer_id drop default,
  alter column customer_email drop default,
  drop constraint tickets_customer_id_fkey,
  add constraint tickets_customer_id_fkey foreign key (customer_id) references auth.users on delete set null,
  drop constraint tickets_status_check,
  add constraint tickets_status_check check (status in
    ('appointment-requested', 'appointment-confirmed', 'waiting', 'washing', 'ready', 'collected', 'cancelled')),
  add column car_color text check (char_length(car_color) <= 40),
  add column appointment_at timestamptz,
  add column queued_at timestamptz not null default now(),
  add column assigned_to text check (char_length(assigned_to) <= 40),
  add column wait_minutes integer check (wait_minutes between 0 and 1440),
  add column service_minutes integer check (service_minutes between 0 and 1440),
  add column started_at timestamptz,
  add column finished_at timestamptz,
  add column collected_at timestamptz,
  add column addons jsonb not null default '[]',
  add column loyalty_reward boolean not null default false,
  add column gcash_ref text check (gcash_ref ~ '^[A-Za-z0-9 -]{6,40}$'),
  add column paid_via text check (paid_via in ('cash', 'gcash')),
  add column paid_at timestamptz,
  add column archived boolean not null default false,
  add column total integer generated always as
    ((case when loyalty_reward then 0 else price end) + public.addons_total(addons)) stored;
update public.tickets set queued_at = created_at;
update public.tickets set paid_via = 'cash', paid_at = created_at where paid;
update public.tickets set collected_at = created_at where status = 'collected';
create index tickets_customer on public.tickets (customer_id);
create index tickets_status on public.tickets (status);
create index tickets_paid_at on public.tickets (paid_at);

-- From here on tickets change only through book_ticket() and ticket_action(), which check the rules.
drop policy "customers create own" on public.tickets;
drop policy "customers cancel own waiting" on public.tickets;
drop policy "staff update" on public.tickets;
drop policy "staff delete" on public.tickets;
revoke insert, update, delete on public.tickets from authenticated;

-- Loyalty card: +1 per paid and collected ticket, -5 per free wash. Kept apart from tickets so deleting an old ticket never takes a stamp away.
create table public.loyalty_log (
  id bigint primary key generated always as identity,
  customer_id uuid not null references auth.users on delete cascade,
  ticket_no bigint not null,
  points integer not null check (points in (1, -5)),
  created_at timestamptz not null default now(),
  unique (ticket_no, points)
);
create index loyalty_log_customer on public.loyalty_log (customer_id);
alter table public.loyalty_log enable row level security;
revoke all on public.loyalty_log from anon, authenticated;
grant select on public.loyalty_log to authenticated;
create policy "own stamps" on public.loyalty_log for select to authenticated using (customer_id = auth.uid());
insert into public.loyalty_log (customer_id, ticket_no, points, created_at)
select customer_id, ticket_no, 1, created_at from public.tickets where paid and status = 'collected' and customer_id is not null;

-- Looks up a price. Fails if the price is no longer the one the person saw on screen.
create function public.price_row(p_service uuid, p_type uuid, p_price integer, out service_name text, out size_label text, out price integer)
language plpgsql stable set search_path = '' as $$
begin
  select s.name, v.name, p.price into service_name, size_label, price
  from public.service_prices p
  join public.services s on s.id = p.service_id
  join public.vehicle_types v on v.id = p.vehicle_type_id
  where p.service_id = p_service and p.vehicle_type_id = p_type;
  if not found then raise exception 'That service is no longer available. Please pick again.'; end if;
  if price is distinct from p_price then raise exception 'The price has changed to ₱%. Please check it and try again.', price; end if;
end $$;

create function public.book_ticket(p_service uuid, p_type uuid, p_price integer, p_plate text, p_color text, p_mobile text,
  p_appointment timestamptz default null, p_walk_in boolean default false) returns bigint
language plpgsql security definer set search_path = '' as $$
declare pr record; num bigint; cname text;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  if p_walk_in and not public.works_jobs() then raise exception 'Only staff can add walk-ins.'; end if;
  if p_mobile is null or p_mobile !~ '^09[0-9]{9}$' then raise exception 'Enter a valid mobile number, e.g. 0917 123 4567.'; end if;
  if p_appointment is not null and (p_walk_in or p_appointment < now() or p_appointment > now() + interval '90 days') then
    raise exception 'Choose an appointment time within the next 90 days.';
  end if;
  select * into pr from public.price_row(p_service, p_type, p_price);
  if not p_walk_in then
    select nullif(trim(concat_ws(' ', first_name, last_name)), '') into cname from public.profiles where id = auth.uid();
  end if;
  insert into public.tickets (plate, service_id, vehicle_type_id, service_name, size_label, price, car_color, customer_mobile,
    customer_id, customer_email, customer_name, appointment_at, status)
  values (upper(regexp_replace(trim(p_plate), '\s+', ' ', 'g')), p_service, p_type, pr.service_name, pr.size_label, pr.price,
    nullif(trim(p_color), ''), p_mobile,
    case when not p_walk_in then auth.uid() end, case when not p_walk_in then auth.jwt() ->> 'email' end, cname,
    p_appointment, case when p_appointment is null then 'waiting' else 'appointment-requested' end)
  returning ticket_no into num;
  return num;
end $$;

-- Every change to an existing ticket. The row is locked first, so two people can't act on it at the same moment.
create function public.ticket_action(p_ticket uuid, p_action text, p jsonb default '{}') returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.tickets;
  my text := coalesce(public.my_role(), '');
  job boolean := my in ('staff', 'admin');
  own boolean;
  active boolean;
  pr record;
  ref text := nullif(trim(p ->> 'ref'), '');
begin
  select * into t from public.tickets where id = p_ticket for update;
  own := coalesce(t.customer_id = auth.uid(), false);
  if t.id is null or (my = '' and not own) then raise exception 'Ticket not found.'; end if;

  if not (case
    when p_action in ('cancel', 'add-service', 'remove-service') then job or own
    when p_action in ('redeem', 'submit-gcash') then own
    when p_action in ('pay', 'record-gcash', 'verify-gcash', 'reject-gcash') then my in ('cashier', 'admin')
    when p_action in ('start', 'ready', 'return', 'collect', 'confirm', 'check-in', 'assign', 'estimates', 'edit', 'archive') then job
    when p_action in ('restore', 'delete') then my = 'admin'
    else false end) then raise exception 'You don''t have permission to do that.'; end if;

  active := t.status in ('waiting', 'washing', 'ready');
  if not (case p_action
    when 'start' then t.status = 'waiting'
    when 'ready' then t.status = 'washing'
    when 'return' then t.status = 'ready'
    when 'collect' then t.status = 'ready'
    when 'confirm' then t.status = 'appointment-requested'
    when 'check-in' then t.status = 'appointment-confirmed'
    when 'estimates' then t.status in ('waiting', 'washing')
    when 'cancel' then t.status in ('waiting', 'appointment-requested', 'appointment-confirmed') or (job and active)
    when 'add-service' then t.status in ('waiting', 'washing') or (job and active)
    when 'remove-service' then t.status in ('waiting', 'washing') or (job and active)
    when 'archive' then t.status = 'collected' and not t.archived
    when 'restore' then t.archived
    when 'delete' then t.archived
    else active end) then raise exception 'This ticket was just updated by someone else. Please check its status.'; end if;

  -- Once money is involved, the total can't move.
  if p_action in ('cancel', 'add-service', 'remove-service', 'redeem', 'pay', 'record-gcash') and (t.paid or t.gcash_ref is not null) then
    raise exception 'This ticket is paid or has a GCash payment waiting for checking.';
  end if;
  if p_action in ('submit-gcash', 'verify-gcash', 'reject-gcash') and t.paid then raise exception 'This ticket is already paid.'; end if;
  if p_action in ('pay', 'record-gcash', 'submit-gcash') and (t.total = 0 or (p ->> 'amount')::integer is distinct from t.total) then
    raise exception 'The total is now ₱%. Please check it and try again.', t.total;
  end if;
  if p_action in ('record-gcash', 'submit-gcash') and (ref is null or ref !~ '^[A-Za-z0-9 -]{6,40}$') then
    raise exception 'Enter the GCash reference number from the receipt.';
  end if;
  if p_action in ('verify-gcash', 'reject-gcash') and t.gcash_ref is distinct from ref then
    raise exception 'The GCash reference was changed. Please check it again.';
  end if;

  case p_action
    when 'start' then update public.tickets set status = 'washing', started_at = now() where id = t.id;
    when 'ready' then update public.tickets set status = 'ready', finished_at = now() where id = t.id;
    when 'return' then update public.tickets set status = 'washing', finished_at = null where id = t.id;
    when 'confirm' then update public.tickets set status = 'appointment-confirmed' where id = t.id;
    when 'check-in' then update public.tickets set status = 'waiting', queued_at = now() where id = t.id;
    when 'collect' then
      if not t.paid and t.total > 0 then raise exception 'Record the payment first.'; end if;
      update public.tickets set status = 'collected', collected_at = now() where id = t.id;
      if t.paid and t.customer_id is not null then
        insert into public.loyalty_log (customer_id, ticket_no, points) values (t.customer_id, t.ticket_no, 1) on conflict do nothing;
      end if;
    when 'cancel' then
      update public.tickets set status = 'cancelled' where id = t.id;
      delete from public.loyalty_log where ticket_no = t.ticket_no and points = -5; -- give the free wash back
    when 'assign' then update public.tickets set assigned_to = nullif(trim(p ->> 'name'), '') where id = t.id;
    when 'estimates' then
      update public.tickets set wait_minutes = (p ->> 'wait')::integer, service_minutes = (p ->> 'service')::integer where id = t.id;
    when 'edit' then
      update public.tickets set plate = upper(regexp_replace(trim(p ->> 'plate'), '\s+', ' ', 'g')), car_color = nullif(trim(p ->> 'color'), '')
      where id = t.id;
      if p ? 'service_id' and ((p ->> 'service_id')::uuid, (p ->> 'type_id')::uuid) is distinct from (t.service_id, t.vehicle_type_id) then
        if t.status <> 'waiting' or t.paid or t.gcash_ref is not null then
          raise exception 'The service can only be changed while the ticket is waiting and unpaid.';
        end if;
        if t.loyalty_reward and not exists (select 1 from public.services where id = (p ->> 'service_id')::uuid and free_wash) then
          raise exception 'This ticket uses a free car wash, so it has to stay a car wash.';
        end if;
        select * into pr from public.price_row((p ->> 'service_id')::uuid, (p ->> 'type_id')::uuid, (p ->> 'price')::integer);
        update public.tickets set service_id = (p ->> 'service_id')::uuid, vehicle_type_id = (p ->> 'type_id')::uuid,
          service_name = pr.service_name, size_label = pr.size_label, price = pr.price where id = t.id;
      end if;
    when 'add-service' then
      if jsonb_array_length(t.addons) >= 20 then raise exception 'This ticket already has 20 extra services.'; end if;
      select * into pr from public.price_row((p ->> 'service_id')::uuid, (p ->> 'type_id')::uuid, (p ->> 'price')::integer);
      update public.tickets set
        addons = addons || jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'name', pr.service_name, 'size', pr.size_label, 'price', pr.price)),
        status = case when status = 'ready' then 'washing' else status end,
        finished_at = null
      where id = t.id;
    when 'remove-service' then
      update public.tickets set addons =
        (select coalesce(jsonb_agg(x order by n), '[]') from jsonb_array_elements(t.addons) with ordinality a (x, n) where x ->> 'id' is distinct from p ->> 'addon')
      where id = t.id;
    when 'redeem' then
      if t.loyalty_reward or not exists (select 1 from public.services where id = t.service_id and free_wash) then
        raise exception 'A free car wash can only be used on a car wash ticket.';
      end if;
      perform 1 from public.profiles where id = t.customer_id for update; -- one reward can't be used on two tickets at once
      if (select coalesce(sum(points), 0) from public.loyalty_log where customer_id = t.customer_id) < 5 then
        raise exception 'You need 5 stamps for a free car wash.';
      end if;
      insert into public.loyalty_log (customer_id, ticket_no, points) values (t.customer_id, t.ticket_no, -5);
      update public.tickets set loyalty_reward = true where id = t.id;
    when 'submit-gcash' then update public.tickets set gcash_ref = ref where id = t.id;
    when 'reject-gcash' then update public.tickets set gcash_ref = null where id = t.id;
    when 'pay' then update public.tickets set paid = true, paid_via = 'cash', paid_at = now() where id = t.id;
    when 'record-gcash', 'verify-gcash' then
      update public.tickets set paid = true, paid_via = 'gcash', paid_at = now(), gcash_ref = ref where id = t.id;
    when 'archive' then update public.tickets set archived = true where id = t.id;
    when 'restore' then update public.tickets set archived = false where id = t.id;
    when 'delete' then delete from public.tickets where id = t.id;
  end case;
end $$;

-- Public live queue: ticket number and status only, no plates.
drop function public.public_queue();
create function public.public_queue() returns table (ticket_no bigint, status text)
language sql stable security definer set search_path = '' as $$
  select ticket_no, status from public.tickets where status in ('waiting', 'washing', 'ready') order by queued_at, ticket_no
$$;

-- ---------- Chat: one conversation per customer ----------
create table public.messages (
  id bigint primary key generated always as identity,
  customer_id uuid not null references auth.users on delete cascade,
  from_shop boolean not null default false,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index messages_customer on public.messages (customer_id, id);
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;
grant insert (customer_id, from_shop, body) on public.messages to authenticated;
create policy "own chat or staff" on public.messages for select to authenticated using (customer_id = auth.uid() or public.works_jobs());
create policy "send as yourself" on public.messages for insert to authenticated
  with check (case when from_shop then public.works_jobs() else customer_id = auth.uid() end);

-- Inbox: the newest message of each conversation, with the customer's name and latest ticket.
create function public.chat_threads() returns table
  (customer_id uuid, name text, plate text, ticket_no bigint, body text, from_shop boolean, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.customer_id, nullif(trim(concat_ws(' ', pr.first_name, pr.last_name)), ''), t.plate, t.ticket_no, m.body, m.from_shop, m.created_at
  from (select distinct on (customer_id) * from public.messages order by customer_id, id desc) m
  left join public.profiles pr on pr.id = m.customer_id
  left join lateral (select plate, ticket_no from public.tickets where customer_id = m.customer_id order by ticket_no desc limit 1) t on true
  where public.works_jobs()
  order by m.id desc limit 200
$$;

-- ---------- Expenses (admin only) ----------
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  category text not null check (category in ('Supplies', 'Payroll', 'Utilities', 'Equipment', 'Rent', 'Other')),
  description text not null check (char_length(trim(description)) between 1 and 160),
  amount numeric(8, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create index expenses_spent_on on public.expenses (spent_on);
alter table public.expenses enable row level security;
revoke all on public.expenses from anon, authenticated;
grant select, insert, update on public.expenses to authenticated;
create policy "admins read" on public.expenses for select to authenticated using (public.is_admin());
create policy "admins insert" on public.expenses for insert to authenticated with check (public.is_admin());
create policy "admins update" on public.expenses for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Who may call what ----------
revoke execute on function public.price_row(uuid, uuid, integer) from public, anon, authenticated;
revoke execute on function public.book_ticket(uuid, uuid, integer, text, text, text, timestamptz, boolean) from public, anon;
revoke execute on function public.ticket_action(uuid, text, jsonb) from public, anon;
revoke execute on function public.chat_threads() from public, anon;
grant execute on function public.book_ticket(uuid, uuid, integer, text, text, text, timestamptz, boolean) to authenticated;
grant execute on function public.ticket_action(uuid, text, jsonb) to authenticated;
grant execute on function public.chat_threads() to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.public_queue() to anon, authenticated;

commit;
