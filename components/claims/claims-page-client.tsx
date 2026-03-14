"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ClaimFormOptions } from "@/lib/supabase/form-options";
import { currency, formatDate } from "@/lib/utils";

type ClaimRow = {
  claim_id: string;
  policy_id: string;
  incident_date: string;
  damage_estimate: number;
  fraud_score: number;
  status: string;
};

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function inferClaimType(description: string): "collision" | "injury" | "theft" | "glass" | "weather" {
  const value = description.toLowerCase();

  if (value.includes("hail") || value.includes("storm") || value.includes("weather")) {
    return "weather";
  }

  if (value.includes("windshield") || value.includes("glass")) {
    return "glass";
  }

  if (value.includes("theft") || value.includes("stolen")) {
    return "theft";
  }

  if (value.includes("injury") || value.includes("hurt")) {
    return "injury";
  }

  return "collision";
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object") {
    const error = (payload as { error?: { message?: string } }).error;
    if (error?.message) {
      return error.message;
    }
  }

  return fallback;
}

function formatClaimStatus(status: string) {
  return status === "settled" ? "paid" : status.replaceAll("_", " ");
}

export function ClaimsPageClient({
  canReview,
  canSubmit,
  canViewDocuments,
  claims,
  policyOptions
}: {
  canReview: boolean;
  canSubmit: boolean;
  canViewDocuments: boolean;
  claims: ClaimRow[];
  policyOptions: ClaimFormOptions;
}) {
  const router = useRouter();
  const eligiblePolicies = useMemo(() => policyOptions.filter((policy) => policy.isActive && !policy.hasOutstandingInvoices), [policyOptions]);
  const [showForm, setShowForm] = useState(false);
  const [policyId, setPolicyId] = useState(eligiblePolicies[0]?.id ?? "");
  const [incidentDate, setIncidentDate] = useState(todayIsoDate());
  const [description, setDescription] = useState("Rear-end collision at a traffic signal with moderate rear bumper damage.");
  const [damageEstimate, setDamageEstimate] = useState("4500");
  const [submitting, setSubmitting] = useState(false);
  const [updatingClaimId, setUpdatingClaimId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const selectedPolicy = eligiblePolicies.find((policy) => policy.id === policyId);

      if (!selectedPolicy) {
        throw new Error("Select a policy that is current on billing.");
      }

      const response = await fetch("/api/claims", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          policyId,
          incidentDate,
          claimType: inferClaimType(description),
          description,
          damageEstimate: Number(damageEstimate),
          previousClaims: selectedPolicy.previousClaims,
          driverHistory: selectedPolicy.driverHistory,
          claimFrequency: selectedPolicy.previousClaims
        })
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(extractErrorMessage(payload, "Failed to submit claim."));
      }

      const claimId = (payload as { data?: { claim?: { id?: string } } }).data?.claim?.id;
      setSuccess(claimId ? `Claim ${claimId.slice(0, 8)} submitted successfully.` : "Claim submitted successfully.");
      setShowForm(false);
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to submit claim.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusUpdate(claimId: string, status: "under_review" | "approved" | "rejected" | "paid") {
    setUpdatingClaimId(claimId);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/claims/${claimId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(extractErrorMessage(payload, "Failed to update claim."));
      }

      setSuccess(`Claim ${claimId.slice(0, 8)} updated to ${status}.`);
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to update claim.");
    } finally {
      setUpdatingClaimId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Claims Management</CardTitle>
            <CardDescription>Submit new claims, review fraud scores, and progress open files through operational status changes.</CardDescription>
          </div>
          {canSubmit && eligiblePolicies.length > 0 ? (
            <Button onClick={() => setShowForm((value) => !value)} type="button">
              {showForm ? "Hide Form" : "Submit Claim"}
            </Button>
          ) : null}
        </CardHeader>
        {showForm ? (
          <CardContent>
            <form className="grid gap-4 rounded-2xl border bg-secondary/20 p-4 md:grid-cols-2" onSubmit={handleSubmit}>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Policy</span>
                <select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setPolicyId(event.target.value)} required value={policyId}>
                  {eligiblePolicies.map((policy) => (
                    <option key={policy.id} value={policy.id}>
                      {policy.policyNumber}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Incident Date</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setIncidentDate(event.target.value)} required type="date" value={incidentDate} />
              </label>
              <label className="space-y-2 text-sm md:col-span-2">
                <span className="font-medium">Loss Description</span>
                <textarea className="min-h-28 w-full rounded-xl border bg-background px-3 py-2" minLength={20} onChange={(event) => setDescription(event.target.value)} required value={description} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Estimated Damage</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" min="1" onChange={(event) => setDamageEstimate(event.target.value)} required step="0.01" type="number" value={damageEstimate} />
              </label>
              <div className="md:col-span-2 flex items-center gap-3">
                <Button disabled={submitting} type="submit">
                  {submitting ? "Submitting..." : "Submit Claim"}
                </Button>
                {success ? <p className="text-sm text-emerald-600">{success}</p> : null}
                {error ? <p className="text-sm text-red-600">{error}</p> : null}
              </div>
            </form>
          </CardContent>
        ) : null}
        {canSubmit && eligiblePolicies.length === 0 ? (
          <CardContent>
            <div className="rounded-2xl border p-4 text-sm text-muted-foreground">
              Claim submission is available only for active policies with all invoices paid in full.
            </div>
          </CardContent>
        ) : null}
      </Card>
      {success || error ? (
        <div className="rounded-2xl border bg-card px-4 py-3 text-sm">
          {success ? <p className="text-emerald-600">{success}</p> : null}
          {error ? <p className="text-red-600">{error}</p> : null}
        </div>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-2">
        {claims.map((claim) => (
          <Card key={claim.claim_id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle>Claim {claim.claim_id.slice(0, 8)}</CardTitle>
                  <CardDescription>{formatDate(claim.incident_date)}</CardDescription>
                </div>
                <Badge variant={claim.fraud_score > 70 ? "warning" : "info"}>Fraud {claim.fraud_score}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Policy {claim.policy_id}</p>
              <div className="flex items-center justify-between rounded-2xl bg-secondary/40 px-4 py-3">
                <span>Status: {formatClaimStatus(claim.status)}</span>
                <span>{currency(claim.damage_estimate)}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {canViewDocuments ? (
                  <Link className="inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-sm font-medium transition hover:bg-secondary" href={`/claims/${claim.claim_id}/documents`}>
                    View / Upload Evidence
                  </Link>
                ) : null}
                {canReview ? (
                  <>
                    <Button disabled={updatingClaimId === claim.claim_id || claim.status === "under_review"} onClick={() => handleStatusUpdate(claim.claim_id, "under_review")} size="sm" type="button" variant="outline">
                      Review
                    </Button>
                    <Button disabled={updatingClaimId === claim.claim_id || claim.status === "approved"} onClick={() => handleStatusUpdate(claim.claim_id, "approved")} size="sm" type="button">
                      Approve
                    </Button>
                    <Button disabled={updatingClaimId === claim.claim_id || claim.status === "rejected"} onClick={() => handleStatusUpdate(claim.claim_id, "rejected")} size="sm" type="button" variant="secondary">
                      Reject
                    </Button>
                    <Button disabled={updatingClaimId === claim.claim_id || claim.status === "settled"} onClick={() => handleStatusUpdate(claim.claim_id, "paid")} size="sm" type="button" variant="outline">
                      Mark Paid
                    </Button>
                  </>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}


