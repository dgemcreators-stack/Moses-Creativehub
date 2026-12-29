# Moses Creativehub
Strategic creative studio website built with Next.js 15, React 19 and Supabase.

## Setup
1. Install Node.js 22 and run `npm install`.
2. Copy .env.example to .env.local and configure Supabase and Cloudflare Turnstile.
3. Run supabase.sql, then supabase-extensions.sql in the Supabase SQL editor on a fresh project.
4. Create an Auth user and add their UUID to public.admins as the database owner.
5. Run `npm run dev`. Visit /admin to manage content and /portal for client access.
6. Run `npm run build` before deployment. Configure environment variables in your hosting provider. Never expose service role or Turnstile secret keys to the browser.

## Implemented
- Responsive studio homepage, portfolio, case studies, services, about and contact.
- Multi-step enquiry with server-side Turnstile verification and Supabase storage.
- Admin project creation, publishing, deletion, case study editing and studio settings.
- Client project assignment, status updates and feedback with row-level security.
- Basic SEO metadata, crawler rules and GitHub Actions build workflow.

## Remaining before production
- Full media library, multi-image upload and gallery management.
- Complete editable service, testimonial, navigation and SEO management.
- Client concept approval, private deliverable downloads and milestones editor.
- Full enquiry file uploads, rate limiting and validation hardening.
- End-to-end testing, security review and deployment configuration.
- Configure official logo, real portfolio projects and contact details.

Client accounts are created by the administrator in Supabase Auth; assign projects using their Auth UUID in the admin dashboard. No client or project data is seeded. Portal and enquiry submission require configured services.
