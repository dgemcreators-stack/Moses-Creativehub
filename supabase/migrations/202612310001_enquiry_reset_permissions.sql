-- Required by the authenticated admin enquiry reset endpoint.
-- Run in the Supabase SQL Editor. No enquiry records are deleted by this migration.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, DELETE ON TABLE public.enquiries TO service_role;
