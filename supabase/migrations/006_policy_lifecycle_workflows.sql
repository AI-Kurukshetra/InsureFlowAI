alter table public.policies
  add column if not exists renewal_of_policy_id uuid references public.policies(id) on delete set null;

create index if not exists idx_policies_renewal_of_policy_id on public.policies(renewal_of_policy_id);

create table if not exists public.policy_endorsements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policy_id uuid not null references public.policies(id) on delete cascade,
  endorsement_type text not null,
  change_summary text not null,
  previous_values jsonb not null default '{}'::jsonb,
  new_values jsonb not null default '{}'::jsonb,
  premium_delta numeric(12,2) not null default 0,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_policy_endorsements_policy_id on public.policy_endorsements(policy_id);
create index if not exists idx_policy_endorsements_tenant_id on public.policy_endorsements(tenant_id);

alter table public.policy_endorsements enable row level security;

drop policy if exists "policy endorsements select" on public.policy_endorsements;
create policy "policy endorsements select" on public.policy_endorsements for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'claims_adjuster', 'agent')
  or public.customer_owns_policy(policy_id)
);

drop policy if exists "policy endorsements write" on public.policy_endorsements;
create policy "policy endorsements write" on public.policy_endorsements for insert with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
);

drop policy if exists "policies update" on public.policies;
create policy "policies update" on public.policies for update using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
);

drop policy if exists "invoices write" on public.invoices;
create policy "invoices write" on public.invoices for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
);

