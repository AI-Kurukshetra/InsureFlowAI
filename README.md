# InsureFlow AI

InsureFlow AI is a multi-tenant personal auto insurance platform built with Next.js 14, Supabase, TypeScript, Tailwind CSS, and shadcn/ui. It includes a public marketing website, real Supabase authentication, role-based dashboards, policy administration, claims management, billing, document handling, and carrier-grade tenant isolation with Row Level Security.

## Current Product Scope

### Public website
- Modern marketing homepage at `/`
- `Login` button routes to `/login`
- `Get Demo` opens a working request form backed by `/api/demo-request`

### Product modules
- Policyholder onboarding and invite flow
- Policy creation with automatic invoice generation
- Policy endorsement and renewal workflows
- Claims submission with fraud scoring and eligibility checks
- Billing Center with invoice and payment tracking
- Policy and claim document upload via Supabase Storage
- Role-specific dashboards and reporting

### Supported roles
- `super_admin`
- `agent`
- `customer`
- `claims_adjuster`

## Stack
- Next.js 14 App Router
- React 18
- TypeScript
- Tailwind CSS
- shadcn/ui primitives
- Supabase Auth, Postgres, RLS, and Storage
- Vercel-ready deployment model

## Key Capabilities

### Policy administration
- Agent creates policyholders and policies
- Policies are created as active operational records
- Initial invoice is generated automatically when a policy is created
- Endorsements record change history and can generate billing adjustments
- Renewals create a new policy term and a renewal invoice

### Claims management
- Customers can submit claims only when:
  - the policy is active
  - all invoices for that policy are paid
- Fraud scoring and claim summarization run during claim intake
- Claims adjusters can move claims through review and disposition states

### Billing
- Invoice and payment views are backed by live Supabase data
- Customers can pay eligible invoices from the UI
- Agents and admins can generate invoices through the policy workflow

### Documents
- Policy documents can be uploaded and viewed from dedicated policy document pages
- Claim evidence can be uploaded and viewed from dedicated claim evidence pages
- Access is governed by role and tenant-scoped RLS

### Dashboards and reporting
- Admin dashboard: operational and portfolio-level metrics
- Agent dashboard: policy production and customer activity
- Customer dashboard: policy, billing, and recent claim visibility
- Claims adjuster dashboard: claims queue and processing activity

## Repository Guide
- [app](/D:/AI-Hackathon/BriteCore-Clone/app): App Router pages and API routes
- [components](/D:/AI-Hackathon/BriteCore-Clone/components): UI, forms, dashboards, documents, auth, and marketing components
- [lib](/D:/AI-Hackathon/BriteCore-Clone/lib): Supabase clients, domain services, auth/RBAC, queries, AI logic
- [supabase/migrations](/D:/AI-Hackathon/BriteCore-Clone/supabase/migrations): schema and RLS migrations
- [supabase/seed/seed.sql](/D:/AI-Hackathon/BriteCore-Clone/supabase/seed/seed.sql): synthetic carrier, policyholder, policy, claim, invoice, payment, and auth seed data
- [docs/system-architecture.md](/D:/AI-Hackathon/BriteCore-Clone/docs/system-architecture.md)
- [docs/database-schema.md](/D:/AI-Hackathon/BriteCore-Clone/docs/database-schema.md)
- [docs/rls-policies.md](/D:/AI-Hackathon/BriteCore-Clone/docs/rls-policies.md)
- [docs/deployment-vercel.md](/D:/AI-Hackathon/BriteCore-Clone/docs/deployment-vercel.md)

## Environment Variables
Create `.env.local` with at least:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

Notes:
- Normal application reads and writes use the anon key plus Supabase Auth so RLS is enforced.
- The service role client is still used for privileged flows such as invite/admin operations where required.

## Database Setup
Apply migrations in order:
- [001_init.sql](/D:/AI-Hackathon/BriteCore-Clone/supabase/migrations/001_init.sql)
- [002_auth_rls_fix.sql](/D:/AI-Hackathon/BriteCore-Clone/supabase/migrations/002_auth_rls_fix.sql)
- [003_customer_ownership_rls_fix.sql](/D:/AI-Hackathon/BriteCore-Clone/supabase/migrations/003_customer_ownership_rls_fix.sql)
- [004_claims_customer_insert_policy_fix.sql](/D:/AI-Hackathon/BriteCore-Clone/supabase/migrations/004_claims_customer_insert_policy_fix.sql)
- [005_agent_invoice_write.sql](/D:/AI-Hackathon/BriteCore-Clone/supabase/migrations/005_agent_invoice_write.sql)
- [006_policy_lifecycle_workflows.sql](/D:/AI-Hackathon/BriteCore-Clone/supabase/migrations/006_policy_lifecycle_workflows.sql)

Then apply the seed file:
- [seed.sql](/D:/AI-Hackathon/BriteCore-Clone/supabase/seed/seed.sql)

## Local Development
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env.local`.
3. Start the app:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

## Seeded Accounts
These accounts are included in the seed data for local testing:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `superadmin@insureflow.ai` | `DemoPass123!` |
| Agent | `olivia.chen@velocityinsurance.com` | `DemoPass123!` |
| Claims Adjuster | `isaac.cole@velocityinsurance.com` | `DemoPass123!` |
| Customer | `maya.chen@velocitycustomer.com` | `DemoPass123!` |

## Core User Flow
1. Agent creates a policyholder from `/customers`
2. Agent creates a policy from `/policies`
3. System generates the initial invoice automatically
4. Customer logs in, reviews billing, and records payment
5. Customer submits a claim from `/claims`
6. Claims adjuster reviews and updates claim status
7. Admin monitors metrics on `/dashboard` and `/reports`

## Important Implementation Notes
- This project now uses live Supabase data. The earlier mock-data path has been removed from the main user flows.
- RLS is a core part of the application design. If data appears missing, verify the active session, role mapping in `public.user_profiles`, and tenant relationships before assuming the query is broken.
- Invite and password setup flows run through `/auth/callback` and `/auth/set-password`.
- Supabase Auth email delivery must be configured if you want customer invites to arrive by email outside local fallback testing.

## Verification
Production build:

```bash
npm run build
```

This should complete successfully with the current implementation.
