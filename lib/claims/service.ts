import { scoreFraud } from "@/lib/ai/fraud";
import { summarizeClaim } from "@/lib/ai/claim-summary";
import { isPolicyActive } from "@/lib/policies/lifecycle";
import { getClaims } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Claim, ClaimStatus, SessionContext } from "@/types/domain";

function daysBetween(start: string, end: string) {
  const startDate = new Date(start).valueOf();
  const endDate = new Date(end).valueOf();
  return Math.max(0, Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)));
}

function claimCovered(policyCoverage: string, claimType: Claim["claimType"]) {
  if (policyCoverage === "full") {
    return true;
  }

  const coverageMap: Record<string, Claim["claimType"][]> = {
    liability: ["injury"],
    collision: ["collision", "glass"],
    comprehensive: ["theft", "weather", "glass"],
    full: ["collision", "injury", "theft", "glass", "weather"]
  };

  return coverageMap[policyCoverage]?.includes(claimType) ?? false;
}

export async function listClaims() {
  return getClaims();
}

export async function submitClaim(
  session: SessionContext,
  input: Pick<Claim, "policyId" | "incidentDate" | "claimType" | "description" | "damageEstimate"> & {
    previousClaims: number;
    driverHistory: "excellent" | "standard" | "high_risk";
    claimFrequency: number;
  }
) {
  const supabase = createServerSupabaseClient();
  const { data: policy, error: policyError } = await supabase
    .from("policies")
    .select("id, policyholder_id, coverage_id, effective_date, expiration_date, status")
    .eq("id", input.policyId)
    .single();

  if (policyError || !policy) {
    throw new Error("Policy not found for the authenticated tenant.");
  }

  if (!isPolicyActive(policy.status, policy.expiration_date)) {
    throw new Error("Claims can only be submitted against active policies.");
  }

  const { data: invoices, error: invoicesError } = await supabase
    .from("invoices")
    .select("id, status")
    .eq("policy_id", input.policyId);

  if (invoicesError) {
    throw new Error(`Failed to verify billing status: ${invoicesError.message}`);
  }

  if ((invoices ?? []).some((invoice) => invoice.status !== "paid")) {
    throw new Error("Claims cannot be submitted while outstanding invoices remain unpaid.");
  }

  const incidentAt = new Date(input.incidentDate);

  if (incidentAt < new Date(policy.effective_date)) {
    throw new Error("Claim incident date is before policy effective date.");
  }

  if (incidentAt > new Date(policy.expiration_date)) {
    throw new Error("Claim incident date is after policy expiration.");
  }

  const { data: duplicateClaims, error: duplicateError } = await supabase
    .from("claims")
    .select("id")
    .eq("policy_id", input.policyId)
    .eq("incident_date", input.incidentDate)
    .eq("damage_estimate", input.damageEstimate)
    .limit(1);

  if (duplicateError) {
    throw new Error(`Failed to validate duplicate claims: ${duplicateError.message}`);
  }

  if ((duplicateClaims ?? []).length > 0) {
    throw new Error("Potential duplicate claim detected.");
  }

  const [{ data: coverage, error: coverageError }, { data: policyholder, error: policyholderError }] = await Promise.all([
    supabase.from("coverages").select("coverage_type").eq("id", policy.coverage_id).single(),
    supabase.from("policyholders").select("customer_id").eq("id", policy.policyholder_id).single()
  ]);

  if (coverageError || !coverage) {
    throw new Error(`Failed to load coverage: ${coverageError?.message ?? "unknown error"}`);
  }

  if (policyholderError || !policyholder) {
    throw new Error(`Failed to load policyholder: ${policyholderError?.message ?? "unknown error"}`);
  }

  if (!claimCovered(coverage.coverage_type, input.claimType)) {
    throw new Error("Claim type does not match policy coverage.");
  }

  const fraud = scoreFraud({
    claimAmount: input.damageEstimate,
    claimFrequency: input.claimFrequency,
    policyAgeDays: daysBetween(policy.effective_date, input.incidentDate),
    driverHistory: input.driverHistory,
    previousClaims: input.previousClaims
  });

  const summary = summarizeClaim(input.description);
  const claimId = crypto.randomUUID();
  const claimStatus = fraud.suspicious ? "suspicious" : "submitted";
  const { error: insertError } = await supabase.from("claims").insert({
    id: claimId,
    tenant_id: session.tenantId,
    customer_id: policyholder.customer_id,
    policy_id: input.policyId,
    incident_date: input.incidentDate,
    claim_type: input.claimType,
    description: input.description,
    damage_estimate: input.damageEstimate,
    fraud_score: fraud.fraudScore,
    status: claimStatus
  });

  if (insertError) {
    throw new Error(`Failed to submit claim: ${insertError.message ?? "unknown error"}`);
  }

  return {
    claim: {
      id: claimId,
      tenantId: session.tenantId,
      customerId: policyholder.customer_id,
      policyId: input.policyId,
      incidentDate: input.incidentDate,
      claimType: input.claimType,
      description: input.description,
      damageEstimate: Number(input.damageEstimate),
      fraudScore: fraud.fraudScore,
      status: claimStatus
    },
    fraud,
    summary
  };
}

export async function updateClaimStatus(session: SessionContext, claimId: string, status: ClaimStatus) {
  const supabase = createServerSupabaseClient();
  const { data: existingClaim, error: existingClaimError } = await supabase
    .from("claims")
    .select("id, tenant_id, status")
    .eq("id", claimId)
    .single();

  if (existingClaimError || !existingClaim) {
    throw new Error("Claim not found.");
  }

  const { data: updatedClaim, error: updateError } = await supabase
    .from("claims")
    .update({ status })
    .eq("id", claimId)
    .select("id, policy_id, incident_date, damage_estimate, fraud_score, status")
    .single();

  if (updateError || !updatedClaim) {
    throw new Error(`Failed to update claim: ${updateError?.message ?? "unknown error"}`);
  }

  const { error: eventError } = await supabase.from("claim_events").insert({
    tenant_id: session.tenantId,
    claim_id: claimId,
    actor_user_id: session.userId,
    event_type: `status_${status}`,
    notes: `Claim status updated to ${status}`
  });

  if (eventError) {
    throw new Error(`Failed to record claim event: ${eventError.message}`);
  }

  return {
    id: updatedClaim.id,
    policyId: updatedClaim.policy_id,
    incidentDate: updatedClaim.incident_date,
    damageEstimate: Number(updatedClaim.damage_estimate),
    fraudScore: updatedClaim.fraud_score,
    status: updatedClaim.status
  };
}

