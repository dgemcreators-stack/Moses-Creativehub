-- Run in Supabase SQL Editor. Read-only: inspect results before launch.
-- RLS must be enabled on all exposed application tables.
select schemaname, tablename, rowsecurity
from pg_tables where schemaname = 'public'
order by tablename;

-- Review policies for public access and client isolation.
select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies where schemaname in ('public','storage')
order by schemaname, tablename, policyname;

-- Check grants as well as RLS policies.
select table_schema, table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon','authenticated')
order by table_name, grantee, privilege_type;

-- Private client files must not be public.
select id, name, public from storage.buckets
where id in ('portfolio','client-files');

-- Expected: public portfolio images; private client-files.
-- Verify admins cannot be added by ordinary authenticated users.
-- Verify client_projects, client_concepts, client_feedback and
-- client_approvals are restricted to the owning client or an admin.
-- Verify enquiries are readable only by admins; public submissions
-- should go through the server-side verification endpoint.
-- Verify public projects and testimonials expose only published content.
-- Verify site_settings and media_assets cannot be modified by visitors.
-- Do not share service role keys or private client data.
