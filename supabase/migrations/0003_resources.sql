create table public.resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  assignment_id uuid references public.assignments(id) on delete set null,
  storage_path text not null unique,
  filename text not null,
  content_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);
alter table public.resources enable row level security;
create policy "own resources" on public.resources for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit)
values ('northstar-files', 'northstar-files', false, 20971520)
on conflict (id) do nothing;
create policy "users upload own Northstar files" on storage.objects for insert to authenticated with check (bucket_id = 'northstar-files' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "users view own Northstar files" on storage.objects for select to authenticated using (bucket_id = 'northstar-files' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "users delete own Northstar files" on storage.objects for delete to authenticated using (bucket_id = 'northstar-files' and (storage.foldername(name))[1] = (select auth.uid()::text));
