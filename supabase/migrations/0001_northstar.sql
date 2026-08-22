create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'America/New_York',
  created_at timestamptz not null default now()
);

create table public.semesters (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, starts_on date not null, ends_on date not null, is_active boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.courses (
  id uuid primary key default gen_random_uuid(), semester_id uuid not null references public.semesters(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, name text not null, code text not null,
  professor text, color text not null default '#1d5c4c', notes text, linked_calendar_id text, linked_recurring_event_id text,
  created_at timestamptz not null default now()
);
create table public.assignments (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, name text not null, type text not null,
  description text, assigned_at timestamptz, due_at timestamptz not null, estimated_minutes integer not null default 60 check (estimated_minutes > 0),
  priority text not null default 'normal', status text not null default 'not_started' check (status in ('not_started','in_progress','submitted','graded','canceled')),
  source text not null default 'manual', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.subtasks (
  id uuid primary key default gen_random_uuid(), assignment_id uuid not null references public.assignments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, title text not null, estimated_minutes integer not null check (estimated_minutes > 0),
  position integer not null, completed_at timestamptz
);
create table public.calendar_connections (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade,
  google_account_id text not null, encrypted_refresh_token text not null, scopes text[] not null, sync_token text, last_synced_at timestamptz, created_at timestamptz not null default now()
);
create table public.calendar_event_refs (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  google_calendar_id text not null, google_event_id text not null, recurring_event_id text, course_id uuid references public.courses(id) on delete set null,
  etag text, status text not null default 'confirmed', starts_at timestamptz, ends_at timestamptz, last_seen_at timestamptz not null default now(),
  unique (user_id, google_calendar_id, google_event_id)
);
create table public.syllabus_files (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, storage_path text not null unique, filename text not null, content_type text not null,
  status text not null default 'uploaded', created_at timestamptz not null default now()
);
create index assignments_user_due_idx on public.assignments(user_id, due_at);
create index calendar_refs_user_recurrence_idx on public.calendar_event_refs(user_id, recurring_event_id);

alter table public.profiles enable row level security;
alter table public.semesters enable row level security;
alter table public.courses enable row level security;
alter table public.assignments enable row level security;
alter table public.subtasks enable row level security;
alter table public.calendar_connections enable row level security;
alter table public.calendar_event_refs enable row level security;
alter table public.syllabus_files enable row level security;

create policy "own profile" on public.profiles for all using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "own semesters" on public.semesters for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own courses" on public.courses for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own assignments" on public.assignments for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own subtasks" on public.subtasks for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own calendar connection" on public.calendar_connections for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own calendar refs" on public.calendar_event_refs for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own syllabus files" on public.syllabus_files for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
