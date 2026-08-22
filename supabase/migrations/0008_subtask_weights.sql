alter table public.subtasks add column if not exists weight integer not null default 1 check (weight > 0);
