-- Wash & Dip: run once in Supabase → SQL Editor.
-- Then run supabase-update-1.sql. Add the first admin before that update (afterwards the app has a Team panel):
--   insert into public.staff (email, admin) values ('owner@example.com', true);

-- Staff list. RLS on with no policies = browsers can't read or change it; edit it in the dashboard/SQL editor.
create table public.staff (
  email text primary key,
  admin boolean not null default false
);
alter table public.staff enable row level security;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where lower(email) = lower(auth.jwt() ->> 'email'))
$$;
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where lower(email) = lower(auth.jwt() ->> 'email') and admin)
$$;

-- Customer profiles: name + mobile from the sign-up form (or Google). Customers edit their own; staff can read all.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  first_name text check (char_length(first_name) <= 60),
  last_name text check (char_length(last_name) <= 60),
  mobile text check (mobile ~ '^09[0-9]{9}$'),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;
grant insert (id, first_name, last_name, mobile) on public.profiles to authenticated;
grant update (id, first_name, last_name, mobile) on public.profiles to authenticated;
create policy "own profile or staff" on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff());
create policy "create own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- New account → profile row. Bad or missing values become null (never block sign-up); the app asks for them after sign-in.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  fullname text := trim(coalesce(m ->> 'full_name', m ->> 'name', ''));
  mob text := regexp_replace(coalesce(m ->> 'mobile', ''), '[^0-9]', '', 'g');
begin
  if mob ~ '^639[0-9]{9}$' then mob := '0' || substr(mob, 3); end if;
  insert into public.profiles (id, first_name, last_name, mobile) values (
    new.id,
    left(coalesce(nullif(trim(m ->> 'first_name'), ''), nullif(split_part(fullname, ' ', 1), '')), 60),
    left(coalesce(nullif(trim(m ->> 'last_name'), ''), nullif(trim(substr(fullname, length(split_part(fullname, ' ', 1)) + 1)), '')), 60),
    case when mob ~ '^09[0-9]{9}$' then mob end
  ) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Price list = services × vehicle types. Everyone can read it; only admins can change it.
-- A service only offers the vehicle types that have a row in service_prices.
create table public.vehicle_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 1 and 40),
  position integer not null default 0
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 1 and 60),
  position integer not null default 0
);
create table public.service_prices (
  service_id uuid not null references public.services on delete cascade,
  vehicle_type_id uuid not null references public.vehicle_types on delete cascade,
  price integer not null check (price between 0 and 100000),
  primary key (service_id, vehicle_type_id)
);

-- Written out (not in the loop below) so Supabase's SQL editor can see RLS is on.
alter table public.vehicle_types enable row level security;
alter table public.services enable row level security;
alter table public.service_prices enable row level security;

do $$
declare t text;
begin
  foreach t in array array['vehicle_types', 'services', 'service_prices'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "anyone reads" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "admins insert" on public.%I for insert to authenticated with check (public.is_admin())', t);
    execute format('create policy "admins update" on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "admins delete" on public.%I for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

insert into public.vehicle_types (name, position) values
  ('Small', 1),
  ('Medium', 2),
  ('Large', 3),
  ('XLarge', 4),
  ('XXLarge', 5),
  ('Jeep — Small', 6),
  ('Jeep — Medium', 7),
  ('Jeep — Large', 8),
  ('Owner', 9),
  ('Motor — Small', 10),
  ('Motor — Large', 11),
  ('Tricycle', 12),
  ('Bike', 13),
  ('Standard', 14);

insert into public.services (name, position) values
  ('Car Wash', 1),
  ('Motorcycle & Specialty Wash', 2),
  ('Engine Wash', 3),
  ('Hand Wax', 4),
  ('Buff Wax', 5),
  ('Spray Wax', 6),
  ('Seat Cover (I)', 7),
  ('Seat Cover (R)', 8),
  ('Armour All (Interior Dressing)', 9),
  ('Steam (Interior Sanitizing)', 10),
  ('Asphalt Removal', 11);

insert into public.service_prices (service_id, vehicle_type_id, price)
select s.id, v.id, x.price from (values
  ('Car Wash', 'Small', 160),
  ('Car Wash', 'Medium', 180),
  ('Car Wash', 'Large', 200),
  ('Car Wash', 'XLarge', 250),
  ('Car Wash', 'XXLarge', 300),
  ('Car Wash', 'Jeep — Small', 350),
  ('Car Wash', 'Jeep — Medium', 400),
  ('Car Wash', 'Jeep — Large', 450),
  ('Car Wash', 'Owner', 200),
  ('Motorcycle & Specialty Wash', 'Motor — Small', 150),
  ('Motorcycle & Specialty Wash', 'Motor — Large', 180),
  ('Motorcycle & Specialty Wash', 'Tricycle', 220),
  ('Motorcycle & Specialty Wash', 'Bike', 100),
  ('Engine Wash', 'Standard', 400),
  ('Hand Wax', 'Small', 400),
  ('Hand Wax', 'Medium', 450),
  ('Hand Wax', 'Large', 500),
  ('Hand Wax', 'XLarge', 550),
  ('Hand Wax', 'XXLarge', 600),
  ('Buff Wax', 'Small', 600),
  ('Buff Wax', 'Medium', 700),
  ('Buff Wax', 'Large', 800),
  ('Buff Wax', 'XLarge', 850),
  ('Buff Wax', 'XXLarge', 1000),
  ('Spray Wax', 'Small', 150),
  ('Spray Wax', 'Medium', 160),
  ('Spray Wax', 'Large', 180),
  ('Spray Wax', 'XLarge', 200),
  ('Spray Wax', 'XXLarge', 250),
  ('Seat Cover (I)', 'Small', 150),
  ('Seat Cover (I)', 'Medium', 150),
  ('Seat Cover (I)', 'Large', 180),
  ('Seat Cover (I)', 'XLarge', 180),
  ('Seat Cover (I)', 'XXLarge', 200),
  ('Seat Cover (R)', 'Small', 120),
  ('Seat Cover (R)', 'Medium', 120),
  ('Seat Cover (R)', 'Large', 160),
  ('Seat Cover (R)', 'XLarge', 160),
  ('Seat Cover (R)', 'XXLarge', 150),
  ('Armour All (Interior Dressing)', 'Small', 150),
  ('Armour All (Interior Dressing)', 'Medium', 180),
  ('Armour All (Interior Dressing)', 'Large', 200),
  ('Armour All (Interior Dressing)', 'XLarge', 250),
  ('Armour All (Interior Dressing)', 'XXLarge', 300),
  ('Steam (Interior Sanitizing)', 'Small', 300),
  ('Steam (Interior Sanitizing)', 'Medium', 350),
  ('Steam (Interior Sanitizing)', 'Large', 400),
  ('Steam (Interior Sanitizing)', 'XLarge', 500),
  ('Steam (Interior Sanitizing)', 'XXLarge', 600),
  ('Asphalt Removal', 'Small', 250),
  ('Asphalt Removal', 'Medium', 250),
  ('Asphalt Removal', 'Large', 350),
  ('Asphalt Removal', 'XLarge', 250),
  ('Asphalt Removal', 'XXLarge', 300)
) as x (service, vehicle_type, price)
join public.services s on s.name = x.service
join public.vehicle_types v on v.name = x.vehicle_type;

-- Tickets copy the service name, vehicle type and price when booked, so later price edits don't change old tickets.
create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_no bigint generated always as identity,
  plate text not null check (plate ~ '^[A-Z0-9][A-Z0-9 -]{1,14}$'),
  service_id uuid references public.services on delete set null,
  vehicle_type_id uuid references public.vehicle_types on delete set null,
  service_name text not null,
  size_label text not null,
  price integer not null,
  customer_id uuid not null default auth.uid() references auth.users on delete cascade,
  customer_email text default (auth.jwt() ->> 'email'),
  customer_name text,
  customer_mobile text,
  status text not null default 'waiting' check (status in ('waiting','washing','ready','collected','cancelled')),
  paid boolean not null default false,
  created_at timestamptz not null default now()
);
-- A plate can only be in the active queue once.
create unique index tickets_one_active_per_plate on public.tickets (plate) where status in ('waiting','washing','ready');

-- The customer only sends plate + service + vehicle type; the database fills in the name and price from the price list.
create function public.fill_ticket_price() returns trigger
language plpgsql security definer set search_path = '' as $$
declare svc text; veh text; amount integer; cname text; cmobile text;
begin
  select s.name, v.name, p.price into svc, veh, amount
  from public.service_prices p
  join public.services s on s.id = p.service_id
  join public.vehicle_types v on v.id = p.vehicle_type_id
  where p.service_id = new.service_id and p.vehicle_type_id = new.vehicle_type_id;
  if not found then raise exception 'That service is no longer available. Please pick again.'; end if;
  new.service_name := svc;
  new.size_label := veh;
  new.price := amount;
  -- Copy the customer's name and mobile so staff can call them when the car is ready.
  select nullif(trim(concat_ws(' ', first_name, last_name)), ''), mobile into cname, cmobile
  from public.profiles where id = new.customer_id;
  if cmobile is null then raise exception 'Please add your mobile number before booking.'; end if;
  new.customer_name := cname;
  new.customer_mobile := cmobile;
  return new;
end $$;
create trigger tickets_fill_price before insert on public.tickets
  for each row execute function public.fill_ticket_price();

-- Column-level grants: customers can only send plate/service/vehicle type; number, owner, price, status and paid are set by the database.
alter table public.tickets enable row level security;
revoke all on public.tickets from anon, authenticated;
grant select, delete on public.tickets to authenticated;
grant insert (plate, service_id, vehicle_type_id) on public.tickets to authenticated;
grant update (status, paid) on public.tickets to authenticated;

create policy "own tickets or staff" on public.tickets for select to authenticated
  using (customer_id = auth.uid() or public.is_staff());
create policy "customers create own" on public.tickets for insert to authenticated
  with check (customer_id = auth.uid());
create policy "customers cancel own waiting" on public.tickets for update to authenticated
  using (customer_id = auth.uid() and status = 'waiting')
  with check (customer_id = auth.uid() and status in ('waiting','cancelled') and paid = false);
create policy "staff update" on public.tickets for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff delete" on public.tickets for delete to authenticated
  using (public.is_staff());

-- Public live queue: number, service and status of active tickets; plates only for signed-in users.
create function public.public_queue() returns table (ticket_no bigint, plate text, service_name text, status text)
language sql stable security definer set search_path = '' as $$
  select ticket_no, case when auth.uid() is not null then plate end, service_name, status from public.tickets
  where status in ('waiting','washing','ready') order by ticket_no
$$;
grant execute on function public.public_queue() to anon, authenticated;
