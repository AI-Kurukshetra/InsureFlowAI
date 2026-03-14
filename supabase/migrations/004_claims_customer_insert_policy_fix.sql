drop policy if exists "claims insert" on public.claims;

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
);
