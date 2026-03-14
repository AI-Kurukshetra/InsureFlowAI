drop policy if exists "invoices write" on public.invoices;

create policy "invoices write" on public.invoices for all using (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
) with check (
  public.same_tenant(tenant_id) and public.current_user_role() in ('super_admin', 'carrier_admin', 'agent')
);
