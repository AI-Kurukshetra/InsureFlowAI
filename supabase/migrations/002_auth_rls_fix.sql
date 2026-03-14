-- Fix recursive RLS helper functions and align payments visibility with the current UI.

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.user_profiles where id = auth.uid()
$$;

create or replace function public.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id from public.user_profiles where id = auth.uid()
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'super_admin', false)
$$;

create or replace function public.same_tenant(target_tenant uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin() or public.current_tenant_id() = target_tenant
$$;

drop policy if exists "payments select" on public.payments;
create policy "payments select" on public.payments for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
  or exists (
    select 1 from public.invoices i
    join public.policies p on p.id = i.policy_id
    where i.id = invoice_id and public.customer_owns_policy(p.id)
  )
);
