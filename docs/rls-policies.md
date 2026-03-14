# Supabase RLS Policies

## Isolation Model
- `public.current_tenant_id()` resolves the tenant for `auth.uid()` from `public.user_profiles`.
- `public.current_user_role()` and `public.is_super_admin()` provide role-aware checks.
- `public.same_tenant(target_tenant)` centralizes tenant matching.
- Customer self-service uses `public.customer_owns_policy()` and `public.customer_owns_claim()`.

## Policy Pattern
- Staff roles use `USING (same_tenant(tenant_id) and role in (...))`.
- Writes use matching `WITH CHECK` clauses to prevent cross-tenant inserts and updates.
- Customer read access is narrowed to owned policy and claim data.
- Storage policies require object paths prefixed by tenant UUID: `tenant-id/...`.

## Covered Resources
- Tenant business tables in `public.*`.
- Storage bucket `insureflow-documents` via `storage.objects` policies.
- Admin-only visibility for `tenants` and high-sensitivity `audit_logs`.

## File
- Policy source: `supabase/migrations/001_init.sql`
