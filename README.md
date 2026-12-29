# Moses Creativehub

Next.js creative studio website with Supabase backend.

## Setup
1. Install Node.js 22 and run `npm install`.
2. Copy .env.example to .env.local. Configure Supabase URL, anon key, server-only service role key, and Cloudflare Turnstile keys.
3. On a fresh Supabase project run, in order: supabase.sql, supabase-extensions.sql, supabase-advanced.sql.
4. Create an Auth user in Supabase and insert their UUID into public.admins as database owner. Never expose the service role key.
5. Run `npm run dev`; open /admin to manage the studio. Create client Auth accounts in Supabase and assign projects in admin.
6. Run `npm run build` before deployment. Configure environment variables in the hosting provider.

## Features
- Responsive studio, portfolio, case studies, services, enquiry form and contact.
- Admin project editor, multiple gallery uploads, media library, settings and testimonial editor.
- Private client concepts with signed URLs, feedback and approval/revision decisions.
- Supabase row-level policies restrict client data; public portfolio storage is separate from private client files.
- Enquiries require server-side Turnstile verification and are saved in the database.

## Before production
Run the latest GitHub Actions build and test the deployed site with separate admin and client accounts. Verify cross-client access is denied, uploads and approvals persist, and enquiry verification works. Configure actual brand assets, contact details and projects. Review storage policies, rate limiting, backups and accessibility. Client signed URLs expire after five minutes. No real projects or testimonials are seeded.

The media library currently warns before deletion but does not automatically check project references. Content settings include studio text and service descriptions (JSON object keyed by service name). Full navigation and SEO editing, enquiry attachments, image optimisation and automated end-to-end security tests remain future work. Do not deploy until configuration and security checks are complete.
