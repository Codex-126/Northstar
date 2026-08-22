create table public.assignment_work_logs (id uuid primary key default gen_random_uuid(), assignment_id uuid not null references public.assignments(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, note text not null, minutes integer not null check (minutes > 0), created_at timestamptz not null default now());
alter table public.assignment_work_logs enable row level security;
create policy "own work logs" on public.assignment_work_logs for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
