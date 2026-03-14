# Vercel Deployment

## Environment Variables
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_APP_URL`

## Supabase Setup
1. Create a Supabase project.
2. Run `supabase/migrations/001_init.sql` in the SQL editor.
3. Run `supabase/seed/seed.sql` for demo data.
4. Enable MFA in Supabase Auth and map authenticated users into `public.user_profiles`.
5. Create the private storage bucket `insureflow-documents` if the migration was not run with storage privileges.

## Vercel Setup
1. Import the repository into Vercel.
2. Configure the environment variables for Preview and Production.
3. Set the framework preset to Next.js.
4. Deploy. Vercel will run `next build`.

## Production Hardening
- Replace demo session logic in `lib/auth/session.ts` with live Supabase session resolution.
- Swap mock data services for direct Supabase queries in each service module.
- Add background processing for notifications, fraud review queues, and settlement events.
- Add observability, error reporting, and rate limiting for public claim and payment endpoints.
