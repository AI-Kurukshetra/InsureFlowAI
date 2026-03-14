# Database Schema

## Core Tables
- `tenants`: carrier accounts for multi-tenant isolation.
- `organizations`: carrier business units scoped to tenant.
- `user_profiles`: role and MFA metadata linked to `auth.users`.
- `agents`, `customers`, `policyholders`: distribution and insured party records.
- `vehicles`, `drivers`, `coverages`, `rating_factors`: underwriting inputs.
- `policies`: personal auto policy contract and lifecycle state.
- `claims`, `claim_events`: FNOL through settlement workflow.
- `invoices`, `payments`, `commissions`: billing and producer compensation.
- `documents`, `notifications`, `audit_logs`: supporting operational records.

## Key Foreign Keys
- Every tenant-scoped table references `tenants(id)`.
- `policies` joins `policyholders`, `vehicles`, `drivers`, `coverages`, and optional `agents`.
- `claims` joins `policies`, `customers`, and optional adjuster profile.
- `invoices` join `policies`; `payments` join `invoices`; `commissions` join `agents` and `policies`.
- `documents` can attach to policy, claim, and customer contexts simultaneously.

## Indexing Strategy
- Tenant + status indexes for `policies`, `claims`, `invoices`.
- Unique tenant-bound keys for policy number, invoice number, VIN, customer number, and payment reference.
- Read-path indexes for `claim_events.claim_id`, `payments.invoice_id`, `audit_logs(tenant_id, created_at desc)`.

## Files
- Schema SQL: `supabase/migrations/001_init.sql`
- Seed SQL: `supabase/seed/seed.sql`
