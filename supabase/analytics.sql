-- Run once in Supabase SQL Editor before enabling analytics.
create table if not exists public.site_analytics (
 id bigint generated always as identity primary key,
 created_at timestamptz not null default now(),
 session_id uuid not null,
 path text not null,
 source text not null
);
create index if not exists site_analytics_created_idx on public.site_analytics(created_at);
alter table public.site_analytics enable row level security;
revoke all on public.site_analytics from public, anon, authenticated;
grant select, insert, delete on public.site_analytics to service_role;
