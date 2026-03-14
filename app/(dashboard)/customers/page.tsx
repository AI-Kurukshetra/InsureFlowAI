import { CustomersPageClient } from "@/components/customers/customers-page-client";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getCustomers } from "@/lib/supabase/queries";

export default async function CustomersPage() {
  const [session, customers] = await Promise.all([requirePageSessionContext(), getCustomers()]);

  return <CustomersPageClient canCreate={session.role === "agent"} customers={customers} />;
}
