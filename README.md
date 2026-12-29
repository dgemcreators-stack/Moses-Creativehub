# Moses Creativehub

Next.js 15 / React 19 creative studio website starter.

## Run locally
1. Use Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and configure Supabase and Cloudflare Turnstile values.
4. Run `supabase.sql` in the Supabase SQL editor.
5. Create an administrator in Supabase Auth and add that user's UUID to `public.admins`.
6. Run `npm run dev` and open http://localhost:3000.

## Current implementation
- Homepage, portfolio listing and project detail, services, about, contact and enquiry pages.
- Supabase-backed project listing and basic admin project creation/publish/unpublish/delete.
- Enquiry API endpoint with Turnstile verification.
- Admin sign-in shell and client portal placeholder.

## Not yet implemented
This is an initial starter, not the entire production specification. Full project editing and multi-image case studies, complete CMS/media library, WhatsApp, full client portal workflow, testimonials management, comprehensive SEO settings and production hardening remain outstanding.

## Environment
See `.env.example`. Never expose the Supabase service role key to browser code.
