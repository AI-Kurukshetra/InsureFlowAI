import { ClaimsPageClient } from "@/components/claims/claims-page-client";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getClaimFormOptions } from "@/lib/supabase/form-options";
import { getClaims } from "@/lib/supabase/queries";

export default async function ClaimsPage() {
  const [session, claims, policyOptions] = await Promise.all([
    requirePageSessionContext(),
    getClaims(),
    getClaimFormOptions()
  ]);

  return (
    <ClaimsPageClient
      canReview={session.role === "claims_adjuster"}
      canSubmit={session.role === "customer"}
      canViewDocuments={["customer", "agent", "claims_adjuster", "super_admin", "carrier_admin"].includes(session.role)}
      claims={claims}
      policyOptions={policyOptions}
    />
  );
}
