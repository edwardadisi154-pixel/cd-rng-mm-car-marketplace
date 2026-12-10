-- Each car's own 3D model (.glb). Safe to run more than once.
alter table public.cars add column if not exists model_url text;
