-- Fix recursive RLS evaluation for customer ownership helpers.
-- These functions are referenced from policies/claims/invoices/payments/documents policies,
-- so they must bypass the same table RLS checks they participate in.

create or replace function public.customer_owns_policy(target_policy uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.policies p
    join public.policyholders ph on ph.id = p.policyholder_id
    join public.customers c on c.id = ph.customer_id
    where p.id = target_policy
      and c.user_id = auth.uid()
      and public.same_tenant(p.tenant_id)
  )
$$;

create or replace function public.customer_owns_claim(target_claim uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.claims c
    join public.customers cu on cu.id = c.customer_id
    where c.id = target_claim
      and cu.user_id = auth.uid()
      and public.same_tenant(c.tenant_id)
  )
$$;
