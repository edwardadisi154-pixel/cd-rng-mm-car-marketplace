-- Car marketplace: cars for sale, cars for hire, and a paid car-sourcing service.
-- Paste this whole file into the Supabase SQL Editor and press Run.
-- It is safe to run again (e.g. after an error part-way): it skips what
-- already exists and never deletes data.
--
-- Money is stored in pence (integers), never as floating-point pounds.
-- Access is enforced here with Row Level Security, not only hidden in the UI.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum ('customer', 'admin');
exception when duplicate_object then null;
end $$;
-- sale     : shown publicly under "Cars for sale", and used for sourcing matches
-- hire     : shown publicly under "Cars for hire"
-- sourcing : never shown publicly; only offered to paying sourcing customers
--            whose requirements it matches (e.g. a car being sold privately)
do $$ begin
  create type public.listing_type as enum ('sale', 'hire', 'sourcing');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type public.car_status as enum ('available', 'reserved', 'sold', 'hidden');
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles & roles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  email      text,
  full_name  text,
  phone      text,
  role       public.app_role not null default 'customer',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'phone');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Through the API, only an admin can change anyone's role, and nobody edits
-- the email directly (it follows the login, via sync_profile_email below).
-- Not security definer, so current_user is the API caller's role.
create or replace function public.protect_profile_role() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.role is distinct from old.role and not public.is_admin() then
      new.role := old.role;
    end if;
    new.email := old.email;
  end if;
  return new;
end $$;

create or replace function public.sync_profile_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.sync_profile_email();

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

alter table public.profiles enable row level security;
drop policy if exists "profiles: read own, admin reads all" on public.profiles;
create policy "profiles: read own, admin reads all" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles: update own, admin updates all" on public.profiles;
create policy "profiles: update own, admin updates all" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Settings (one row) — fees, access period, match threshold, contact details
-- ---------------------------------------------------------------------------
create table if not exists public.settings (
  id                    int primary key default 1 check (id = 1),
  sourcing_fee_pence    int  not null default 599 check (sourcing_fee_pence >= 0),
  sourcing_days         int  not null default 30  check (sourcing_days > 0),
  match_threshold       int  not null default 80  check (match_threshold between 1 and 100),
  payment_instructions  text not null default
    'Pay by bank transfer and use your payment reference so we can find it. We will switch on your access as soon as the payment arrives.',
  contact_email         text,
  contact_phone         text,
  updated_at            timestamptz not null default now()
);
insert into public.settings default values on conflict (id) do nothing;

alter table public.settings enable row level security;
drop policy if exists "settings: anyone reads" on public.settings;
create policy "settings: anyone reads" on public.settings for select using (true);
drop policy if exists "settings: admin updates" on public.settings;
create policy "settings: admin updates" on public.settings for update using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Cars
-- ---------------------------------------------------------------------------
create table if not exists public.cars (
  id                  uuid primary key default gen_random_uuid(),
  listing_type        public.listing_type not null,
  status              public.car_status   not null default 'available',
  make                text not null,
  model               text not null,
  variant             text,
  year                int  not null check (year between 1950 and 2100),
  mileage             int  check (mileage >= 0),
  fuel                text,
  transmission        text,
  body_type           text,
  colour              text,
  doors               int  check (doors between 1 and 9),
  seats               int  check (seats between 1 and 99),
  engine_size         numeric(3,1),
  price_pence         int  check (price_pence >= 0),
  hire_daily_pence    int  check (hire_daily_pence >= 0),
  hire_weekly_pence   int  check (hire_weekly_pence >= 0),
  hire_deposit_pence  int  check (hire_deposit_pence >= 0),
  seller_type         text not null default 'dealer' check (seller_type in ('dealer', 'private')),
  location            text,
  description         text,
  features            text[] not null default '{}',
  photos              text[] not null default '{}',  -- public URLs in the car-photos bucket
  spin_photos         text[] not null default '{}',  -- 360° spin frames, in walk-around order
  model_url           text,                          -- the car's own 3D model (.glb) in the car-photos bucket
  spin_video_url      text,                          -- a turntable video of the car (MP4), played slowly on a loop
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint cars_price_for_type check (
    (listing_type = 'hire' and hire_daily_pence is not null)
    or (listing_type <> 'hire' and price_pence is not null)
  )
);
-- Added after launch; keeps databases created by an earlier version of this script up to date.
alter table public.cars add column if not exists spin_photos text[] not null default '{}';
alter table public.cars add column if not exists model_url text;
alter table public.cars add column if not exists spin_video_url text;
create index if not exists cars_type_status_idx on public.cars (listing_type, status);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists cars_touch on public.cars;
create trigger cars_touch before update on public.cars
  for each row execute function public.touch_updated_at();

alter table public.cars enable row level security;
-- The public sees sale and hire listings that aren't hidden. Sourcing-only cars
-- are never readable directly: customers only receive them through
-- request_matches(), and only when they match well enough.
drop policy if exists "cars: public reads sale & hire" on public.cars;
create policy "cars: public reads sale & hire" on public.cars
  for select using ((listing_type in ('sale', 'hire') and status <> 'hidden') or public.is_admin());
drop policy if exists "cars: admin inserts" on public.cars;
create policy "cars: admin inserts" on public.cars for insert with check (public.is_admin());
drop policy if exists "cars: admin updates" on public.cars;
create policy "cars: admin updates" on public.cars for update using (public.is_admin());
drop policy if exists "cars: admin deletes" on public.cars;
create policy "cars: admin deletes" on public.cars for delete using (public.is_admin());

-- Photos: public bucket, admin-only writes.
insert into storage.buckets (id, name, public) values ('car-photos', 'car-photos', true)
  on conflict (id) do nothing;
drop policy if exists "car-photos: admin inserts" on storage.objects;
create policy "car-photos: admin inserts" on storage.objects
  for insert with check (bucket_id = 'car-photos' and public.is_admin());
drop policy if exists "car-photos: admin updates" on storage.objects;
create policy "car-photos: admin updates" on storage.objects
  for update using (bucket_id = 'car-photos' and public.is_admin());
drop policy if exists "car-photos: admin deletes" on storage.objects;
create policy "car-photos: admin deletes" on storage.objects
  for delete using (bucket_id = 'car-photos' and public.is_admin());

-- ---------------------------------------------------------------------------
-- Enquiries about cars for sale (anyone can send one, signed in or not)
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id         uuid primary key default gen_random_uuid(),
  car_id     uuid references public.cars on delete set null,
  name       text not null check (length(name) between 1 and 200),
  email      text not null check (length(email) between 3 and 320),
  phone      text check (length(phone) <= 40),
  message    text check (length(message) <= 5000),
  status     text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.enquiries enable row level security;
drop policy if exists "enquiries: anyone sends" on public.enquiries;
create policy "enquiries: anyone sends" on public.enquiries
  for insert with check (status = 'new');
drop policy if exists "enquiries: admin reads" on public.enquiries;
create policy "enquiries: admin reads" on public.enquiries for select using (public.is_admin());
drop policy if exists "enquiries: admin updates" on public.enquiries;
create policy "enquiries: admin updates" on public.enquiries for update using (public.is_admin());
drop policy if exists "enquiries: admin deletes" on public.enquiries;
create policy "enquiries: admin deletes" on public.enquiries for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Hire booking requests
-- ---------------------------------------------------------------------------
create table if not exists public.hire_bookings (
  id          uuid primary key default gen_random_uuid(),
  car_id      uuid not null references public.cars on delete cascade,
  name        text not null check (length(name) between 1 and 200),
  email       text not null check (length(email) between 3 and 320),
  phone       text check (length(phone) <= 40),
  start_date  date not null,
  end_date    date not null,
  message     text check (length(message) <= 5000),
  status      text not null default 'requested'
              check (status in ('requested', 'confirmed', 'declined', 'cancelled')),
  quote_pence int check (quote_pence >= 0),
  created_at  timestamptz not null default now(),
  check (end_date >= start_date),
  -- Two confirmed bookings for the same car can never overlap.
  constraint hire_no_double_booking exclude using gist (
    car_id with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (status = 'confirmed')
);

alter table public.hire_bookings enable row level security;
drop policy if exists "hire: anyone requests" on public.hire_bookings;
create policy "hire: anyone requests" on public.hire_bookings
  for insert with check (status = 'requested' and start_date >= current_date);
drop policy if exists "hire: admin reads" on public.hire_bookings;
create policy "hire: admin reads" on public.hire_bookings for select using (public.is_admin());
drop policy if exists "hire: admin updates" on public.hire_bookings;
create policy "hire: admin updates" on public.hire_bookings for update using (public.is_admin());
drop policy if exists "hire: admin deletes" on public.hire_bookings;
create policy "hire: admin deletes" on public.hire_bookings for delete using (public.is_admin());

-- Dates a hire car is already booked (no customer details exposed).
create or replace function public.hire_booked_dates(p_car uuid)
returns table (start_date date, end_date date)
language sql stable security definer set search_path = public as $$
  select b.start_date, b.end_date
  from public.hire_bookings b
  where b.car_id = p_car and b.status = 'confirmed' and b.end_date >= current_date
  order by b.start_date;
$$;

-- ---------------------------------------------------------------------------
-- Car sourcing: a customer's requirements, paid access period
-- ---------------------------------------------------------------------------
create table if not exists public.sourcing_requests (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references public.profiles on delete cascade,
  budget_min_pence    int check (budget_min_pence >= 0),
  budget_max_pence    int not null check (budget_max_pence > 0),
  makes               text[] not null default '{}',
  models              text[] not null default '{}',
  body_types          text[] not null default '{}',
  fuel_types          text[] not null default '{}',
  transmissions       text[] not null default '{}',
  min_year            int,
  max_mileage         int check (max_mileage >= 0),
  min_seats           int check (min_seats >= 1),
  must_have_features  text[] not null default '{}',
  location            text,
  notes               text check (length(notes) <= 5000),
  payment_reference   text not null default ('SRC-' || upper(substr(md5(gen_random_uuid()::text), 1, 6))),
  paid_at             timestamptz,
  amount_paid_pence   int,
  access_until        timestamptz,
  closed              boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (budget_min_pence is null or budget_min_pence <= budget_max_pence)
);
create index if not exists sourcing_requests_user_idx on public.sourcing_requests (user_id);

drop trigger if exists sourcing_touch on public.sourcing_requests;
create trigger sourcing_touch before update on public.sourcing_requests
  for each row execute function public.touch_updated_at();

-- Customers can edit their requirements, but only an admin can record a
-- payment or change the access period.
create or replace function public.protect_sourcing_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.paid_at := null;
    new.amount_paid_pence := null;
    new.access_until := null;
    new.payment_reference := 'SRC-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  else
    new.user_id := old.user_id;
    new.paid_at := old.paid_at;
    new.amount_paid_pence := old.amount_paid_pence;
    new.access_until := old.access_until;
    new.payment_reference := old.payment_reference;
  end if;
  return new;
end $$;

drop trigger if exists sourcing_protect_payment on public.sourcing_requests;
create trigger sourcing_protect_payment
  before insert or update on public.sourcing_requests
  for each row execute function public.protect_sourcing_payment();

alter table public.sourcing_requests enable row level security;
drop policy if exists "sourcing: own or admin reads" on public.sourcing_requests;
create policy "sourcing: own or admin reads" on public.sourcing_requests
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "sourcing: signed-in user creates own" on public.sourcing_requests;
create policy "sourcing: signed-in user creates own" on public.sourcing_requests
  for insert with check (auth.uid() is not null and user_id = auth.uid());
drop policy if exists "sourcing: own or admin updates" on public.sourcing_requests;
create policy "sourcing: own or admin updates" on public.sourcing_requests
  for update using (user_id = auth.uid() or public.is_admin());
drop policy if exists "sourcing: admin deletes" on public.sourcing_requests;
create policy "sourcing: admin deletes" on public.sourcing_requests
  for delete using (public.is_admin());

-- Admin records a payment: access runs for settings.sourcing_days from now,
-- or is extended from the current end date if still active.
create or replace function public.record_sourcing_payment(p_request uuid, p_amount_pence int default null)
returns public.sourcing_requests
language plpgsql security definer set search_path = public as $$
declare
  s public.settings;
  r public.sourcing_requests;
begin
  if not public.is_admin() then raise exception 'Only an admin can record payments'; end if;
  select * into s from public.settings where id = 1;
  update public.sourcing_requests
     set paid_at = now(),
         amount_paid_pence = coalesce(p_amount_pence, s.sourcing_fee_pence),
         access_until = greatest(now(), coalesce(access_until, now())) + make_interval(days => s.sourcing_days),
         closed = false
   where id = p_request
  returning * into r;
  if r.id is null then raise exception 'Sourcing request not found'; end if;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Matching engine
-- Scores a car against a customer's requirements, 0–100. Only criteria the
-- customer actually filled in count towards the total, so a short wish list
-- isn't penalised. Near-misses get partial credit (e.g. a little over budget).
--
--   budget        30   full inside the range; falls to 0 at 10% over the max;
--                      20 if cheaper than their minimum
--   make          20   any of the chosen makes
--   model         10   car's model contains any of the model words
--   body type     10
--   fuel          10
--   transmission  10
--   year          10   full at/after min year; 5 if one year older
--   mileage       10   full at/under max; falls to 0 at 20% over
--   seats          5
--   features       5   share of must-have features the car has
-- ---------------------------------------------------------------------------
create or replace function public.match_score(c public.cars, r public.sourcing_requests) returns int
language plpgsql stable set search_path = public as $$
declare
  earned   numeric := 0;
  possible numeric := 30;
  over     numeric;
  have     int;
begin
  if c.price_pence is null then return 0; end if;

  -- budget
  if c.price_pence > r.budget_max_pence then
    over := (c.price_pence - r.budget_max_pence)::numeric / r.budget_max_pence;
    if over < 0.10 then earned := earned + 30 * (1 - over / 0.10); end if;
  elsif r.budget_min_pence is not null and c.price_pence < r.budget_min_pence then
    earned := earned + 20;
  else
    earned := earned + 30;
  end if;

  if cardinality(r.makes) > 0 then
    possible := possible + 20;
    if exists (select 1 from unnest(r.makes) m where lower(trim(m)) = lower(trim(c.make))) then
      earned := earned + 20;
    end if;
  end if;

  if cardinality(r.models) > 0 then
    possible := possible + 10;
    if exists (select 1 from unnest(r.models) m
               where length(trim(m)) > 0 and lower(c.model || ' ' || coalesce(c.variant, '')) like '%' || lower(trim(m)) || '%') then
      earned := earned + 10;
    end if;
  end if;

  if cardinality(r.body_types) > 0 then
    possible := possible + 10;
    if lower(coalesce(c.body_type, '')) = any (select lower(x) from unnest(r.body_types) x) then earned := earned + 10; end if;
  end if;

  if cardinality(r.fuel_types) > 0 then
    possible := possible + 10;
    if lower(coalesce(c.fuel, '')) = any (select lower(x) from unnest(r.fuel_types) x) then earned := earned + 10; end if;
  end if;

  if cardinality(r.transmissions) > 0 then
    possible := possible + 10;
    if lower(coalesce(c.transmission, '')) = any (select lower(x) from unnest(r.transmissions) x) then earned := earned + 10; end if;
  end if;

  if r.min_year is not null then
    possible := possible + 10;
    if c.year >= r.min_year then earned := earned + 10;
    elsif c.year = r.min_year - 1 then earned := earned + 5;
    end if;
  end if;

  if r.max_mileage is not null then
    possible := possible + 10;
    if c.mileage is not null then
      if c.mileage <= r.max_mileage then earned := earned + 10;
      elsif r.max_mileage > 0 then
        over := (c.mileage - r.max_mileage)::numeric / r.max_mileage;
        if over < 0.20 then earned := earned + 10 * (1 - over / 0.20); end if;
      end if;
    end if;
  end if;

  if r.min_seats is not null then
    possible := possible + 5;
    if coalesce(c.seats, 0) >= r.min_seats then earned := earned + 5; end if;
  end if;

  if cardinality(r.must_have_features) > 0 then
    possible := possible + 5;
    select count(*) into have
      from unnest(r.must_have_features) f
     where lower(trim(f)) in (select lower(trim(x)) from unnest(c.features) x);
    earned := earned + 5 * have::numeric / cardinality(r.must_have_features);
  end if;

  return round(100 * earned / possible);
end $$;

-- Cars matching a sourcing request, best first.
-- Customers: only their own request, only while access is paid up, and only
--   cars at or above the match threshold (80% by default).
-- Admins: any request, with an optional lower cut-off to see near-misses.
create or replace function public.request_matches(p_request uuid, p_min_score int default null)
returns table (score int, car jsonb)
language plpgsql stable security definer set search_path = public as $$
declare
  r public.sourcing_requests;
  cutoff int;
begin
  select * into r from public.sourcing_requests where id = p_request;
  if r.id is null then return; end if;

  if public.is_admin() then
    cutoff := coalesce(p_min_score, (select match_threshold from public.settings where id = 1));
  else
    if r.user_id <> auth.uid() or r.closed or r.access_until is null or r.access_until < now() then
      return;
    end if;
    cutoff := (select match_threshold from public.settings where id = 1);
  end if;

  return query
    select m.score, to_jsonb(c) as car
      from public.cars c
      cross join lateral (select public.match_score(c, r) as score) m
     where c.listing_type in ('sale', 'sourcing')
       and c.status = 'available'
       and m.score >= cutoff
     order by m.score desc, c.created_at desc;
end $$;

-- Active sourcing customers a car matches (admin), so you can tell them about it.
create or replace function public.car_matching_requests(p_car uuid)
returns table (request_id uuid, score int, full_name text, email text, phone text, access_until timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, public.match_score(c, r), p.full_name, p.email, p.phone, r.access_until
    from public.cars c
    join public.sourcing_requests r on not r.closed and r.access_until > now()
    join public.profiles p on p.id = r.user_id
   where c.id = p_car
     and c.listing_type in ('sale', 'sourcing')
     and public.is_admin()
     and public.match_score(c, r) >= (select match_threshold from public.settings where id = 1)
   order by 2 desc;
$$;

-- How many cars currently match each request (for the admin list).
create or replace function public.request_match_counts()
returns table (request_id uuid, matches int)
language sql stable security definer set search_path = public as $$
  select r.id, count(c.id)::int
    from public.sourcing_requests r
    left join public.cars c
      on c.listing_type in ('sale', 'sourcing') and c.status = 'available'
     and public.match_score(c, r) >= (select match_threshold from public.settings where id = 1)
   where public.is_admin()
   group by r.id;
$$;

-- ---------------------------------------------------------------------------
-- Guided purchase: customer asks for help buying a car; admin quotes a fee
-- ---------------------------------------------------------------------------
create table if not exists public.guidance_requests (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references public.profiles on delete cascade,
  sourcing_request_id  uuid references public.sourcing_requests on delete set null,
  car_id               uuid references public.cars on delete set null,
  car_summary          text,  -- e.g. "2019 Ford Focus ST-Line", kept if the car is later removed
  message              text check (length(message) <= 5000),
  status               text not null default 'new'
                       check (status in ('new', 'quoted', 'accepted', 'in_progress', 'completed', 'declined', 'cancelled')),
  fee_pence            int check (fee_pence >= 0),
  admin_notes          text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

drop trigger if exists guidance_touch on public.guidance_requests;
create trigger guidance_touch before update on public.guidance_requests
  for each row execute function public.touch_updated_at();

-- Customers may only accept a quote or cancel; everything else is the admin's.
create or replace function public.protect_guidance() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.status := 'new';
    new.fee_pence := null;
    new.admin_notes := null;
    return new;
  end if;
  if not (
       (old.status = 'quoted' and new.status in ('accepted', 'cancelled'))
    or (old.status = 'new' and new.status = 'cancelled')
    or (new.status = old.status)
  ) then
    raise exception 'You can only accept a quote or cancel your request';
  end if;
  new.user_id := old.user_id;
  new.fee_pence := old.fee_pence;
  new.admin_notes := old.admin_notes;
  new.sourcing_request_id := old.sourcing_request_id;
  new.car_id := old.car_id;
  new.car_summary := old.car_summary;
  new.message := old.message;
  return new;
end $$;

drop trigger if exists guidance_protect on public.guidance_requests;
create trigger guidance_protect
  before insert or update on public.guidance_requests
  for each row execute function public.protect_guidance();

alter table public.guidance_requests enable row level security;
drop policy if exists "guidance: own or admin reads" on public.guidance_requests;
create policy "guidance: own or admin reads" on public.guidance_requests
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "guidance: signed-in user creates own" on public.guidance_requests;
create policy "guidance: signed-in user creates own" on public.guidance_requests
  for insert with check (auth.uid() is not null and user_id = auth.uid());
drop policy if exists "guidance: own or admin updates" on public.guidance_requests;
create policy "guidance: own or admin updates" on public.guidance_requests
  for update using (user_id = auth.uid() or public.is_admin());
drop policy if exists "guidance: admin deletes" on public.guidance_requests;
create policy "guidance: admin deletes" on public.guidance_requests
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Table access for the website
-- Newer Supabase projects don't give the website's roles (anon = signed-out
-- visitors, authenticated = signed-in users) access to new tables
-- automatically. These grants open the door; the Row Level Security
-- policies above still decide exactly which rows each person can see or change.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.settings, public.cars to anon, authenticated;
grant insert on public.enquiries, public.hire_bookings to anon, authenticated;

grant select, update on public.profiles to authenticated;
grant update on public.settings to authenticated;
grant insert, update, delete on public.cars to authenticated;
grant select, update, delete on public.enquiries, public.hire_bookings to authenticated;
grant select, insert, update, delete on public.sourcing_requests, public.guidance_requests to authenticated;

-- ---------------------------------------------------------------------------
-- Function permissions
-- ---------------------------------------------------------------------------
revoke execute on function public.record_sourcing_payment(uuid, int) from public, anon;
revoke execute on function public.request_matches(uuid, int) from public, anon;
revoke execute on function public.request_match_counts() from public, anon;
revoke execute on function public.car_matching_requests(uuid) from public, anon;
grant execute on function public.car_matching_requests(uuid) to authenticated;
grant execute on function public.record_sourcing_payment(uuid, int) to authenticated;
grant execute on function public.request_matches(uuid, int) to authenticated;
grant execute on function public.request_match_counts() to authenticated;
grant execute on function public.hire_booked_dates(uuid) to anon, authenticated;
