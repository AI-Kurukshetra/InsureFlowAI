create extension if not exists "pgcrypto";

create type public.user_role as enum (
  'super_admin',
  'carrier_admin',
  'underwriter',
  'claims_adjuster',
  'agent',
  'customer'
);

create type public.policy_status as enum (
  'quote',
  'bound',
  'issued',
  'endorsed',
  'renewed',
  'cancelled',
  'expired'
);

create type public.claim_status as enum (
  'submitted',
  'documents_pending',
  'under_review',
  'suspicious',
  'approved',
  'rejected',
  'settled'
);

create type public.invoice_status as enum (
  'draft',
  'issued',
  'partial',
  'paid',
  'failed',
  'overdue'
);

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  type text not null default 'carrier',
  created_at timestamptz not null default now()
);
create index if not exists idx_organizations_tenant_id on public.organizations(tenant_id);

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid references public.tenants(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete set null,
  role public.user_role not null,
  full_name text not null,
  email text not null,
  phone text,
  mfa_enrolled boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_user_profiles_tenant_role on public.user_profiles(tenant_id, role);

create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  license_number text not null,
  agency_name text not null,
  commission_rate numeric(5,2) not null default 8.50,
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);
create index if not exists idx_agents_tenant_id on public.agents(tenant_id);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid references public.user_profiles(id) on delete set null,
  customer_number text not null,
  full_name text not null,
  email text not null,
  phone text,
  date_of_birth date,
  created_at timestamptz not null default now(),
  unique (tenant_id, customer_number)
);
create index if not exists idx_customers_tenant_id on public.customers(tenant_id);
create index if not exists idx_customers_user_id on public.customers(user_id);

create table if not exists public.policyholders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  address_line_1 text not null,
  city text not null,
  state text not null,
  postal_code text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_policyholders_tenant_id on public.policyholders(tenant_id);

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policyholder_id uuid not null references public.policyholders(id) on delete cascade,
  vin text not null,
  make text not null,
  model text not null,
  model_year int not null,
  vehicle_type text not null,
  created_at timestamptz not null default now(),
  unique (tenant_id, vin)
);
create index if not exists idx_vehicles_tenant_id on public.vehicles(tenant_id);

create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policyholder_id uuid not null references public.policyholders(id) on delete cascade,
  full_name text not null,
  license_number text not null,
  driver_age int not null,
  accident_history int not null default 0,
  driver_history text not null default 'standard',
  created_at timestamptz not null default now(),
  unique (tenant_id, license_number)
);
create index if not exists idx_drivers_tenant_id on public.drivers(tenant_id);

create table if not exists public.coverages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  coverage_type text not null,
  bodily_injury_limit numeric(12,2) not null,
  property_damage_limit numeric(12,2) not null,
  deductible numeric(12,2) not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_coverages_tenant_id on public.coverages(tenant_id);

create table if not exists public.rating_factors (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  factor_key text not null,
  factor_value numeric(10,4) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (tenant_id, factor_key)
);
create index if not exists idx_rating_factors_tenant_id on public.rating_factors(tenant_id);

create table if not exists public.policies (
  id uuid primary key default gen_random_uuid(),
  policy_number text not null,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policyholder_id uuid not null references public.policyholders(id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  primary_driver_id uuid not null references public.drivers(id) on delete restrict,
  coverage_id uuid not null references public.coverages(id) on delete restrict,
  agent_id uuid references public.agents(id) on delete set null,
  premium_amount numeric(12,2) not null,
  status public.policy_status not null default 'quote',
  effective_date date not null,
  expiration_date date not null,
  risk_score int not null default 0,
  created_at timestamptz not null default now(),
  unique (tenant_id, policy_number),
  constraint policies_term_check check (expiration_date > effective_date)
);
create index if not exists idx_policies_tenant_status on public.policies(tenant_id, status);
create index if not exists idx_policies_policyholder on public.policies(policyholder_id);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policy_id uuid not null references public.policies(id) on delete restrict,
  customer_id uuid not null references public.customers(id) on delete restrict,
  assigned_adjuster_id uuid references public.user_profiles(id) on delete set null,
  incident_date date not null,
  claim_type text not null,
  description text not null,
  damage_estimate numeric(12,2) not null,
  fraud_score int not null default 0,
  status public.claim_status not null default 'submitted',
  created_at timestamptz not null default now()
);
create index if not exists idx_claims_tenant_status on public.claims(tenant_id, status);
create index if not exists idx_claims_policy_id on public.claims(policy_id);

create table if not exists public.claim_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  claim_id uuid not null references public.claims(id) on delete cascade,
  actor_user_id uuid references public.user_profiles(id) on delete set null,
  event_type text not null,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_claim_events_claim_id on public.claim_events(claim_id);
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policy_id uuid not null references public.policies(id) on delete restrict,
  invoice_number text not null,
  amount_due numeric(12,2) not null,
  due_date date not null,
  status public.invoice_status not null default 'draft',
  created_at timestamptz not null default now(),
  unique (tenant_id, invoice_number)
);
create index if not exists idx_invoices_tenant_status on public.invoices(tenant_id, status);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  amount numeric(12,2) not null,
  payment_method text not null,
  payment_reference text not null,
  payment_status text not null default 'pending',
  created_at timestamptz not null default now(),
  unique (tenant_id, payment_reference)
);
create index if not exists idx_payments_invoice_id on public.payments(invoice_id);

create table if not exists public.commissions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  policy_id uuid not null references public.policies(id) on delete cascade,
  amount numeric(12,2) not null,
  commission_month date not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_commissions_tenant_agent on public.commissions(tenant_id, agent_id);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policy_id uuid references public.policies(id) on delete cascade,
  claim_id uuid references public.claims(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  storage_bucket text not null default 'insureflow-documents',
  storage_path text not null,
  document_type text not null,
  created_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_documents_tenant_id on public.documents(tenant_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid references public.user_profiles(id) on delete cascade,
  channel text not null,
  subject text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_tenant_user on public.notifications(tenant_id, user_id);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  actor_user_id uuid references public.user_profiles(id) on delete set null,
  action text not null,
  entity_name text not null,
  entity_id uuid,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_logs_tenant_created_at on public.audit_logs(tenant_id, created_at desc);

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
as $$
  select role from public.user_profiles where id = auth.uid()
$$;

create or replace function public.current_tenant_id()
returns uuid
language sql
stable
as $$
  select tenant_id from public.user_profiles where id = auth.uid()
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
as $$
  select coalesce(public.current_user_role() = 'super_admin', false)
$$;

create or replace function public.same_tenant(target_tenant uuid)
returns boolean
language sql
stable
as $$
  select public.is_super_admin() or public.current_tenant_id() = target_tenant
$$;

create or replace function public.customer_owns_policy(target_policy uuid)
returns boolean
language sql
stable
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

alter table public.tenants enable row level security;
alter table public.organizations enable row level security;
alter table public.user_profiles enable row level security;
alter table public.agents enable row level security;
alter table public.customers enable row level security;
alter table public.policyholders enable row level security;
alter table public.vehicles enable row level security;
alter table public.drivers enable row level security;
alter table public.coverages enable row level security;
alter table public.rating_factors enable row level security;
alter table public.policies enable row level security;
alter table public.claims enable row level security;
alter table public.claim_events enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.commissions enable row level security;
alter table public.documents enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
create policy "tenant read access" on public.organizations for select using (public.same_tenant(tenant_id));
create policy "tenant write access" on public.organizations for all using (public.same_tenant(tenant_id)) with check (public.same_tenant(tenant_id));

create policy "profile self or tenant admin read" on public.user_profiles for select using (
  public.is_super_admin() or id = auth.uid() or public.same_tenant(tenant_id)
);
create policy "profile self update" on public.user_profiles for update using (
  public.is_super_admin() or id = auth.uid() or public.current_user_role() in ('carrier_admin') and public.same_tenant(tenant_id)
) with check (
  public.is_super_admin() or id = auth.uid() or public.current_user_role() in ('carrier_admin') and public.same_tenant(tenant_id)
);
create policy "profile insert tenant admins" on public.user_profiles for insert with check (
  public.is_super_admin() or public.current_user_role() = 'carrier_admin' and public.same_tenant(tenant_id)
);

create policy "tenant agents read" on public.agents for select using (public.same_tenant(tenant_id));
create policy "tenant agents write" on public.agents for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
);

create policy "tenant customers read" on public.customers for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'claims_adjuster', 'agent')
  or user_id = auth.uid()
);
create policy "tenant customers write" on public.customers for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
);

create policy "tenant policyholder read" on public.policyholders for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'claims_adjuster', 'agent')
  or exists (
    select 1 from public.customers c
    where c.id = customer_id and c.user_id = auth.uid()
  )
);
create policy "tenant policyholder write" on public.policyholders for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
);

create policy "tenant vehicles read" on public.vehicles for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent', 'claims_adjuster')
  or exists (
    select 1 from public.policyholders ph join public.customers c on c.id = ph.customer_id
    where ph.id = policyholder_id and c.user_id = auth.uid()
  )
);
create policy "tenant vehicles write" on public.vehicles for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
);

create policy "tenant drivers read" on public.drivers for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent', 'claims_adjuster')
  or exists (
    select 1 from public.policyholders ph join public.customers c on c.id = ph.customer_id
    where ph.id = policyholder_id and c.user_id = auth.uid()
  )
);
create policy "tenant drivers write" on public.drivers for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
);

create policy "tenant coverage read" on public.coverages for select using (public.same_tenant(tenant_id));
create policy "tenant coverage write" on public.coverages for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter')
);

create policy "tenant rating factor read" on public.rating_factors for select using (public.same_tenant(tenant_id));
create policy "tenant rating factor write" on public.rating_factors for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter')
);
create policy "policies select" on public.policies for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'claims_adjuster', 'agent')
  or public.customer_owns_policy(id)
);
create policy "policies insert" on public.policies for insert with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'agent')
);
create policy "policies update" on public.policies for update using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter')
);

create policy "claims select" on public.claims for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster', 'agent')
  or public.customer_owns_claim(id)
);
create policy "claims insert" on public.claims for insert with check (
  public.same_tenant(tenant_id)
  and (
    public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster', 'agent')
    or (
      public.current_user_role() = 'customer'
      and exists (
        select 1
        from public.customers c
        join public.policyholders ph on ph.customer_id = c.id
        join public.policies p on p.policyholder_id = ph.id
        where c.id = customer_id
          and c.user_id = auth.uid()
          and c.tenant_id = tenant_id
          and p.id = policy_id
          and p.tenant_id = tenant_id
      )
    )
  )
);create policy "claims update" on public.claims for update using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster')
);

create policy "claim events read" on public.claim_events for select using (public.same_tenant(tenant_id));
create policy "claim events write" on public.claim_events for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster')
);

create policy "invoices select" on public.invoices for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
  or exists (
    select 1 from public.policies p
    where p.id = policy_id and public.customer_owns_policy(p.id)
  )
);
create policy "invoices write" on public.invoices for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
);

create policy "payments select" on public.payments for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
  or exists (
    select 1 from public.invoices i
    join public.policies p on p.id = i.policy_id
    where i.id = invoice_id and public.customer_owns_policy(p.id)
  )
);
create policy "payments insert" on public.payments for insert with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'customer')
);

create policy "commissions read" on public.commissions for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
  or exists (
    select 1 from public.agents a where a.id = agent_id and a.user_id = auth.uid()
  )
);
create policy "commissions write" on public.commissions for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
);

create policy "documents select" on public.documents for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster', 'underwriter', 'agent')
  or exists (
    select 1 from public.policies p where p.id = policy_id and public.customer_owns_policy(p.id)
  )
  or exists (
    select 1 from public.claims c where c.id = claim_id and public.customer_owns_claim(c.id)
  )
);
create policy "documents write" on public.documents for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster', 'underwriter', 'agent', 'customer')
) with check (
  public.same_tenant(tenant_id)
);

create policy "notifications select" on public.notifications for select using (
  public.same_tenant(tenant_id) and (public.current_user_role() in ('super_admin', 'carrier_admin') or user_id = auth.uid())
);
create policy "notifications write" on public.notifications for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
);

create policy "audit logs select" on public.audit_logs for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin')
  or public.is_super_admin()
);
create policy "audit logs insert" on public.audit_logs for insert with check (
  public.same_tenant(tenant_id) or public.is_super_admin()
);

create policy "tenants super admin read" on public.tenants for select using (public.is_super_admin());
create policy "tenants super admin write" on public.tenants for all using (public.is_super_admin()) with check (public.is_super_admin());

insert into storage.buckets (id, name, public)
values ('insureflow-documents', 'insureflow-documents', false)
on conflict (id) do nothing;

create policy "tenant storage read" on storage.objects for select using (
  bucket_id = 'insureflow-documents'
  and (
    public.is_super_admin()
    or split_part(name, '/', 1)::uuid = public.current_tenant_id()
  )
);

create policy "tenant storage write" on storage.objects for insert with check (
  bucket_id = 'insureflow-documents'
  and split_part(name, '/', 1)::uuid = public.current_tenant_id()
);

create policy "tenant storage delete" on storage.objects for delete using (
  bucket_id = 'insureflow-documents'
  and split_part(name, '/', 1)::uuid = public.current_tenant_id()
  and public.current_user_role() in ('super_admin', 'carrier_admin', 'claims_adjuster', 'underwriter')
);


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

create policy "policy endorsements select" on public.policy_endorsements for select using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'underwriter', 'claims_adjuster', 'agent')
  or public.customer_owns_policy(policy_id)
);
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

