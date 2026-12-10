-- A turntable video for each car. Safe to run more than once.
alter table public.cars add column if not exists spin_video_url text;
