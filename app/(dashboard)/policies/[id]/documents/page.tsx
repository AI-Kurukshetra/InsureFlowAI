import { notFound } from "next/navigation";
import { DocumentsPanel } from "@/components/documents/documents-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getPolicies } from "@/lib/supabase/queries";
import { currency, formatDate } from "@/lib/utils";

export default async function PolicyDocumentsPage({ params }: { params: { id: string } }) {
  const [session, policies] = await Promise.all([requirePageSessionContext(), getPolicies()]);
  const policy = policies.find((item) => item.id === params.id);

  if (!policy) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Policy Documents</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm text-muted-foreground md:grid-cols-4">
          <div>
            <p className="font-medium text-foreground">Policy</p>
            <p>{policy.policyNumber}</p>
          </div>
          <div>
            <p className="font-medium text-foreground">Policyholder</p>
            <p>{policy.insuredName}</p>
          </div>
          <div>
            <p className="font-medium text-foreground">Vehicle</p>
            <p>{policy.vehicleLabel}</p>
          </div>
          <div>
            <p className="font-medium text-foreground">Term</p>
            <p>{formatDate(policy.effectiveDate)} to {formatDate(policy.expirationDate)}</p>
            <p>{currency(policy.premiumAmount)}</p>
          </div>
        </CardContent>
      </Card>

      <DocumentsPanel
        canUpload={session.role === "agent"}
        description="Manage policy contracts, signed applications, licenses, and inspection material for this policy record."
        documentTypes={["policy_contract", "application_packet", "driver_license", "vehicle_photo"]}
        emptyState="No policy documents have been uploaded for this record."
        hideSelector
        options={[{ id: policy.id, label: policy.policyNumber }]}
        scope="policy"
        title="Policy Documents"
      />
    </div>
  );
}

