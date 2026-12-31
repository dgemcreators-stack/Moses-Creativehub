-- Run once in Supabase SQL Editor as the project owner.
-- The media deletion API uses the service_role key after verifying the signed-in administrator.
-- These grants allow that trusted server endpoint to read and delete media library rows.
grant select, insert, update, delete on table public.media_assets to service_role;

-- Keep authenticated admin access available for the media library UI.
grant select, insert, update, delete on table public.media_assets to authenticated;
