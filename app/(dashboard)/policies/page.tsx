import { PoliciesPageClient } from "@/components/policies/policies-page-client";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getPolicyFormOptions } from "@/lib/supabase/form-options";
import { getPolicies } from "@/lib/supabase/queries";

export default async function PoliciesPage() {
  const [session, policies, formOptions] = await Promise.all([
    requirePageSessionContext(),
    getPolicies(),
    getPolicyFormOptions()
  ]);

  return <PoliciesPageClient canCreate={session.role === "agent"} canGenerateInvoice={["agent", "super_admin", "carrier_admin"].includes(session.role)} formOptions={formOptions} policies={policies} />;
}

