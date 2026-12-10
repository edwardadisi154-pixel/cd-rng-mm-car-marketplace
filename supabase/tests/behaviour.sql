\set ON_ERROR_STOP 1
\pset footer off
-- users
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','admin@x.test','{"full_name":"Admin"}'),
 ('00000000-0000-0000-0000-0000000000c1','c1@x.test','{"full_name":"Cust One","phone":"0700"}'),
 ('00000000-0000-0000-0000-0000000000c2','c2@x.test','{"full_name":"Cust Two"}');
update public.profiles set role='admin' where id='00000000-0000-0000-0000-00000000000a';

create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(u,''), false); end $$;

-- ===== admin adds cars
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a'); set role authenticated;
insert into cars (id, listing_type, make, model, variant, year, mileage, fuel, transmission, body_type, seats, price_pence, features, seller_type) values
 ('11111111-0000-0000-0000-000000000001','sale','Volkswagen','Golf','1.5 TSI Life',2020,30000,'Petrol','Manual','Hatchback',5,1400000,'{"Apple CarPlay / Android Auto","Parking sensors"}','dealer'),
 ('11111111-0000-0000-0000-000000000002','sale','Volkswagen','Golf','2.0 TDI',2018,70000,'Diesel','Manual','Hatchback',5,1100000,'{}','dealer'),
 ('11111111-0000-0000-0000-000000000003','sourcing','Volkswagen','Golf','1.0 TSI',2021,25000,'Petrol','Manual','Hatchback',5,1500000,'{"Apple CarPlay / Android Auto"}','private'),
 ('11111111-0000-0000-0000-000000000004','sale','Ford','Focus','ST-Line',2020,28000,'Petrol','Manual','Hatchback',5,1300000,'{"Parking sensors"}','dealer'),
 ('11111111-0000-0000-0000-000000000005','sale','BMW','3 Series','320d',2021,20000,'Diesel','Automatic','Saloon',5,2500000,'{}','dealer'),
 ('11111111-0000-0000-0000-000000000006','sourcing','Volkswagen','Golf','hidden one',2020,30000,'Petrol','Manual','Hatchback',5,1400000,'{}','private');
update cars set status='hidden' where id='11111111-0000-0000-0000-000000000006';
insert into cars (id, listing_type, make, model, year, hire_daily_pence, hire_weekly_pence) values
 ('22222222-0000-0000-0000-000000000001','hire','Toyota','Yaris',2023,3500,20000);
reset role;

-- ===== anon sees sale + hire only
select pg_temp.as_user(null); set role anon;
\echo '--- anon visible cars (expect 4 sale + 1 hire, no sourcing):'
select listing_type, count(*) from cars group by 1 order by 1;
reset role;

-- ===== customer 1 creates a request, tries to self-activate
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1'); set role authenticated;
insert into sourcing_requests (id, budget_max_pence, makes, models, fuel_types, transmissions, min_year, max_mileage, must_have_features, access_until, paid_at, payment_reference)
values ('33333333-0000-0000-0000-000000000001', 1450000, '{Volkswagen}', '{Golf}', '{Petrol}', '{Manual}', 2019, 35000, '{"Apple CarPlay / Android Auto"}', now()+interval '1 year', now(), 'FREE');
\echo '--- after insert (expect access_until/paid_at null, ref not FREE):'
select access_until is null as no_access, paid_at is null as unpaid, payment_reference <> 'FREE' as ref_generated from sourcing_requests;
update sourcing_requests set access_until = now()+interval '1 year', notes='edited' where id='33333333-0000-0000-0000-000000000001';
\echo '--- after self-update (expect still no access, notes edited):'
select access_until is null as no_access, notes from sourcing_requests;
\echo '--- matches while unpaid (expect 0):'
select count(*) from request_matches('33333333-0000-0000-0000-000000000001');
\echo '--- sourcing cars directly (expect 0):'
select count(*) from cars where listing_type='sourcing';
update profiles set role='admin' where id = auth.uid();
\echo '--- self-promotion (expect customer):'
select role from profiles where id = auth.uid();
do $$ begin
  perform record_sourcing_payment('33333333-0000-0000-0000-000000000001');
  raise exception 'SHOULD HAVE FAILED';
exception when others then
  if sqlerrm = 'SHOULD HAVE FAILED' then raise; end if;
  raise notice 'customer cannot record payment: OK (%)', sqlerrm;
end $$;
reset role;

-- ===== admin records payment; admin sees all scores
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a'); set role authenticated;
\echo '--- admin records payment (expect ~30 days):'
select date_part('day', access_until - now())::int as days, amount_paid_pence from record_sourcing_payment('33333333-0000-0000-0000-000000000001');
\echo '--- admin: every car with its score:'
select score, car->>'make' make, car->>'variant' variant, car->>'listing_type' type, (car->>'price_pence')::int/100 as price from request_matches('33333333-0000-0000-0000-000000000001', 0);
\echo '--- car_matching_requests for car 3 (expect Cust One):'
select full_name, email, score from car_matching_requests('11111111-0000-0000-0000-000000000003');
reset role;

-- ===== customer 1 sees only >= 80
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1'); set role authenticated;
\echo '--- customer 1 matches (only >=80, includes private sourcing car, not hidden one):'
select score, car->>'variant' variant, car->>'listing_type' type from request_matches('33333333-0000-0000-0000-000000000001', 0);
-- guidance
insert into guidance_requests (sourcing_request_id, car_id, car_summary, message, fee_pence, status)
values ('33333333-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000003','2021 VW Golf','help', 1, 'completed');
\echo '--- guidance after insert (expect new, fee null):'
select status, fee_pence from guidance_requests;
reset role;

-- ===== customer 2 can't see customer 1's stuff
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2'); set role authenticated;
\echo '--- customer 2: requests, matches on c1 request, guidance (expect 0,0,0):'
select (select count(*) from sourcing_requests), (select count(*) from request_matches('33333333-0000-0000-0000-000000000001')), (select count(*) from guidance_requests);
reset role;

-- ===== admin quotes; customer accepts; customer can't complete
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a'); set role authenticated;
update guidance_requests set status='quoted', fee_pence=29900;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1'); set role authenticated;
update guidance_requests set fee_pence=100, status='accepted';
\echo '--- customer accepted (expect accepted, fee 29900):'
select status, fee_pence from guidance_requests;
do $$ begin
  update guidance_requests set status='completed';
  raise exception 'SHOULD HAVE FAILED';
exception when others then
  if sqlerrm = 'SHOULD HAVE FAILED' then raise; end if;
  raise notice 'customer cannot complete: OK (%)', sqlerrm;
end $$;
reset role;

-- ===== hire bookings
select pg_temp.as_user(null); set role anon;
insert into hire_bookings (car_id, name, email, start_date, end_date) values
 ('22222222-0000-0000-0000-000000000001','A','a@x.test', current_date+10, current_date+14),
 ('22222222-0000-0000-0000-000000000001','B','b@x.test', current_date+12, current_date+16);
do $$ begin
  insert into hire_bookings (car_id, name, email, start_date, end_date, status) values ('22222222-0000-0000-0000-000000000001','C','c@x.test', current_date+1, current_date+2, 'confirmed');
  raise exception 'SHOULD HAVE FAILED';
exception when others then
  if sqlerrm = 'SHOULD HAVE FAILED' then raise; end if;
  raise notice 'anon cannot self-confirm: OK';
end $$;
do $$ declare n int; begin
  select count(*) into n from hire_bookings;
  if n > 0 then raise exception 'anon can read hire_bookings!'; end if;
  raise notice 'anon cannot read hire_bookings: OK (0 rows)';
exception when insufficient_privilege then
  raise notice 'anon cannot read hire_bookings: OK (no access)';
end $$;
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a'); set role authenticated;
update hire_bookings set status='confirmed' where name='A';
do $$ begin
  update hire_bookings set status='confirmed' where name='B';
  raise exception 'SHOULD HAVE FAILED';
exception when others then
  if sqlerrm = 'SHOULD HAVE FAILED' then raise; end if;
  raise notice 'overlapping confirm blocked: OK (%)', sqlerrm;
end $$;
reset role;
select pg_temp.as_user(null); set role anon;
\echo '--- public booked dates (expect one range):'
select end_date - start_date as nights from hire_booked_dates('22222222-0000-0000-0000-000000000001');
reset role;

-- ===== email sync
update auth.users set email='new@x.test' where id='00000000-0000-0000-0000-0000000000c1';
\echo '--- profile email synced (expect new@x.test):'
select email from profiles where id='00000000-0000-0000-0000-0000000000c1';
-- enquiry from anon
select pg_temp.as_user(null); set role anon;
insert into enquiries (car_id, name, email, message) values ('11111111-0000-0000-0000-000000000001','Z','z@x.test','hi');
do $$ declare n int; begin
  select count(*) into n from enquiries;
  if n > 0 then raise exception 'anon can read enquiries!'; end if;
  raise notice 'anon cannot read enquiries: OK (0 rows)';
exception when insufficient_privilege then
  raise notice 'anon cannot read enquiries: OK (no access)';
end $$;
reset role;
\echo ALL DONE
