# InsureFlow AI System Architecture

## Assumptions
- The MVP focuses only on personal auto insurance and excludes commercial lines, reinsurance, and telematics ingestion.
- Supabase Auth is the source of identity; `public.user_profiles` maps authenticated users to tenant and role.
- Carrier-specific configuration such as rating factors and document templates is tenant-scoped.
- For hackathon speed, API routes currently use deterministic in-repo mock data while the SQL schema and RLS are production-oriented for Supabase deployment.

## Architecture Overview
- Frontend: Next.js 14 App Router with server-rendered dashboard routes, TailwindCSS, and shadcn-style UI primitives.
- Backend: Next.js route handlers under `app/api/*` using zod validation, role gates, and modular service layers.
- Database: Supabase PostgreSQL with tenant-aware schema, foreign keys, indexes, audit trail, and strict RLS.
- Auth: Supabase Auth with MFA flagging in profile data and middleware/API enforcement hooks.
- Storage: Supabase Storage bucket `insureflow-documents` with tenant-prefixed object paths and storage RLS.
- Hosting: Vercel for the application tier, Supabase for data/auth/storage.

## Multi-Tenant Design
- Every business entity carries `tenant_id` except global super-admin metadata.
- Tenant isolation is enforced in three layers:
  1. Postgres RLS policies using `current_tenant_id()` and role helpers.
  2. Route handlers requiring allowed roles before any business operation.
  3. UI middleware preventing access when role or MFA cookies are absent.
- Customer access is constrained further through ownership helpers like `customer_owns_policy()` and `customer_owns_claim()`.

## Module Boundaries
- Auth and Tenant: `lib/auth/*`, `middleware.ts`, `app/api/auth/route.ts`
- Policy and Rating: `lib/policies/service.ts`, `lib/rating/engine.ts`, `app/api/policies/route.ts`
- Claims and AI: `lib/claims/service.ts`, `lib/ai/fraud.ts`, `lib/ai/claim-summary.ts`, `app/api/claims/route.ts`
- Billing: `lib/billing/service.ts`, `app/api/billing/route.ts`
- Agent and Customer operations: `app/api/agents/route.ts`, `app/api/customers/route.ts`
- Reporting and Admin: `app/api/reports/route.ts`, `app/api/admin/route.ts`, dashboard pages under `app/(dashboard)`

## Policy Lifecycle Handling
- Quote: create quote with validation on effective dates, duplicate active vehicle coverage, and allowed coverage types.
- Bind and Issue: modeled through `policy_status` enum and RBAC-limited updates.
- Endorse, Renew, Cancel: reserved statuses in schema to support future server actions and workflow transitions.
- Edge cases covered in service layer: duplicate policy attempts, invalid coverage, expired dates, and mismatched vehicle-level active coverage.

## Claims Workflow
- Claim submission validates policy ownership, incident timing, duplicate claims, and coverage compatibility.
- AI claim summary derives structured damage summary from narrative description.
- Fraud detection scores suspicious activity using amount, frequency, policy age, driver history, and prior claims.
- Claims adjusters and carrier admins can progress claims through review, approval, rejection, and settlement.

## Security Controls
- JWT-backed identity expected from Supabase Auth.
- MFA support represented through `mfa_enrolled`/`mfaVerified` context and middleware gate.
- RLS prevents cross-tenant reads and writes.
- API validation uses zod request schemas.
- Audit logging table captures privileged actions.
- Storage paths are tenant-prefixed to stop cross-carrier document access.
