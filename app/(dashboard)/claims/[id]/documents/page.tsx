import { notFound } from "next/navigation";
import { DocumentsPanel } from "@/components/documents/documents-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getClaims, getPolicies } from "@/lib/supabase/queries";
import { currency, formatDate } from "@/lib/utils";

export default async function ClaimDocumentsPage({ params }: { params: { id: string } }) {
  const [session, claims, policies] = await Promise.all([
    requirePageSessionContext(),
    getClaims(),
    getPolicies()
  ]);

  const claim = claims.find((item) => item.claim_id === params.id);

  if (!claim) {
    notFound();
  }

  const policy = policies.find((item) => item.id === claim.policy_id);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Claim Evidence</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm text-muted-foreground md:grid-cols-4">
          <div>
            <p className="font-medium text-foreground">Claim</p>
            <p>{claim.claim_id.slice(0, 8)}</p>
          </div>
          <div>
            <p className="font-medium text-foreground">Policy</p>
            <p>{policy?.policyNumber ?? claim.policy_id}</p>
          </div>
          <div>
            <p className="font-medium text-foreground">Incident Date</p>
            <p>{formatDate(claim.incident_date)}</p>
          </div>
          <div>
            <p className="font-medium text-foreground">Current Estimate</p>
            <p>{currency(claim.damage_estimate)}</p>
            <p>Status: {claim.status === "settled" ? "paid" : claim.status.replaceAll("_", " ")}</p>
          </div>
        </CardContent>
      </Card>

      <DocumentsPanel
        canUpload={session.role === "customer"}
        description="Review supporting evidence, adjuster materials, repair estimates, and incident records tied to this claim."
        documentTypes={["claim_evidence", "repair_estimate", "incident_photo", "police_report"]}
        emptyState="No evidence has been uploaded for this claim."
        hideSelector
        options={[{ id: claim.claim_id, label: claim.claim_id.slice(0, 8) }]}
        scope="claim"
        title="Claim Evidence"
      />
    </div>
  );
}

