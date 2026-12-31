-- Run once in Supabase SQL Editor as the project owner.
-- The secure media-delete API checks references before deleting files.
-- Grant the server role read access to all tables used by that check.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.media_assets TO service_role;
GRANT SELECT ON TABLE public.projects TO service_role;
GRANT SELECT ON TABLE public.site_settings TO service_role;
GRANT SELECT ON TABLE public.testimonials TO service_role;

-- Keep normal administrator media access.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.media_assets TO authenticated;
