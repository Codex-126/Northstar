alter table public.assignments add column if not exists completion_percentage integer not null default 0 check (completion_percentage between 0 and 100);
