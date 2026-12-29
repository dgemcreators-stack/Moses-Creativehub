-- Run after supabase.sql
alter table public.projects add column if not exists case_study jsonb not null default '{}'::jsonb;
create table if not exists public.site_settings (id text primary key, content jsonb not null default '{}'::jsonb);
alter table public.site_settings enable row level security;
create policy "public site settings" on public.site_settings for select using (true);
create policy "admin settings" on public.site_settings for all to authenticated using(public.is_studio_admin()) with check(public.is_studio_admin());
grant select on public.site_settings to anon,authenticated;
grant insert,update,delete on public.site_settings to authenticated;
create table if not exists public.client_projects (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null, status text not null default 'Enquiry Received', milestones jsonb not null default '[]'::jsonb,
 updates text not null default '', created_at timestamptz default now()
);
alter table public.client_projects enable row level security;
create policy "client own projects" on public.client_projects for select to authenticated using(user_id=auth.uid());
create policy "admin client projects" on public.client_projects for all to authenticated using(public.is_studio_admin()) with check(public.is_studio_admin());
grant select,insert,update,delete on public.client_projects to authenticated;
create table if not exists public.client_feedback (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.client_projects(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, message text not null, created_at timestamptz default now()
);
alter table public.client_feedback enable row level security;
create policy "client feedback read" on public.client_feedback for select to authenticated using(user_id=auth.uid());
create policy "client feedback insert" on public.client_feedback for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.client_projects p where p.id=project_id and p.user_id=auth.uid()));
create policy "admin feedback" on public.client_feedback for all to authenticated using(public.is_studio_admin()) with check(public.is_studio_admin());
grant select,insert,update,delete on public.client_feedback to authenticated;
