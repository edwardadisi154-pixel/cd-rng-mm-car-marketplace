-- 360° spin photos for each car. Safe to run more than once.
alter table public.cars add column if not exists spin_photos text[] not null default '{}';
