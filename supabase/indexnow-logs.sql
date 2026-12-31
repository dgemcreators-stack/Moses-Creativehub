-- Run once in Supabase SQL Editor.
create table if not exists public.indexnow_logs (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 success boolean not null,
 http_status integer,
 url_count integer not null,
 project_id text
);
alter table public.indexnow_logs enable row level security;
grant select, insert on public.indexnow_logs to authenticated;
drop policy if exists "studio admin read indexnow" on public.indexnow_logs;
create policy "studio admin read indexnow" on public.indexnow_logs for select to authenticated using (public.is_studio_admin());
drop policy if exists "studio admin insert indexnow" on public.indexnow_logs;
create policy "studio admin insert indexnow" on public.indexnow_logs for insert to authenticated with check (public.is_studio_admin());
