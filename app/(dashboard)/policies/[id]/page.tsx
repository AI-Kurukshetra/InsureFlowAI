import { notFound } from "next/navigation";
import { PolicyDetailsClient } from "@/components/policies/policy-details-client";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getPolicyFormOptions } from "@/lib/supabase/form-options";
import { getPolicyDetail, getPolicyHistory } from "@/lib/policies/service";

export default async function PolicyDetailsPage({ params }: { params: { id: string } }) {
  const session = await requirePageSessionContext();

  try {
    const [detail, history, formOptions] = await Promise.all([
      getPolicyDetail(params.id),
      getPolicyHistory(params.id),
      getPolicyFormOptions()
    ]);

    return (
      <PolicyDetailsClient
        canManage={["agent", "super_admin", "carrier_admin"].includes(session.role)}
        coverages={formOptions.coverages}
        detail={detail}
        history={history}
      />
    );
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes("not found")) {
      notFound();
    }

    throw error;
  }
}

