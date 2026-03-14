"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { currency, formatDate } from "@/lib/utils";

type CoverageOption = {
  id: string;
  coverageType: "liability" | "collision" | "comprehensive" | "full";
};

type PolicyDetail = {
  id: string;
  policyNumber: string;
  insuredName: string;
  insuredEmail: string;
  status: string;
  operationalStatus: "draft" | "active" | "expired" | "cancelled";
  statusLabel: string;
  effectiveDate: string;
  expirationDate: string;
  premiumAmount: number;
  riskScore: number;
  createdAt: string;
  renewalOfPolicyId?: string;
  canRenew: boolean;
  vehicle: {
    vin: string;
    make: string;
    model: string;
    vehicleYear: number;
    vehicleType: "sedan" | "suv" | "truck" | "luxury" | "sports";
  };
  driver: {
    fullName: string;
    licenseNumber: string;
    driverAge: number;
    accidentHistory: number;
    driverHistory: "excellent" | "standard" | "high_risk";
  };
  address: {
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
  };
  coverage: {
    id: string;
    coverageType: "liability" | "collision" | "comprehensive" | "full";
    bodilyInjuryLimit: number;
    propertyDamageLimit: number;
    deductible: number;
  };
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    amountDue: number;
    dueDate: string;
    status: string;
    createdAt: string;
  }>;
  endorsements: Array<{
    id: string;
    endorsementType: string;
    changeSummary: string;
    premiumDelta: number;
    createdAt: string;
  }>;
  renewals: Array<{
    id: string;
    policyNumber: string;
    effectiveDate: string;
    expirationDate: string;
    createdAt: string;
  }>;
};

type PolicyHistoryEntry = {
  id: string;
  type: "created" | "endorsement" | "renewal_in" | "renewal_out";
  title: string;
  description: string;
  createdAt: string;
};

function extractErrorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object") {
    const error = (payload as { error?: { message?: string } }).error;
    if (error?.message) {
      return error.message;
    }
  }

  return fallback;
}

function normalizeInvoiceStatus(status: string) {
  return status === "issued" ? "pending" : status.replaceAll("_", " ");
}

export function PolicyDetailsClient({
  canManage,
  coverages,
  detail,
  history
}: {
  canManage: boolean;
  coverages: CoverageOption[];
  detail: PolicyDetail;
  history: PolicyHistoryEntry[];
}) {
  const router = useRouter();
  const [showEndorsement, setShowEndorsement] = useState(false);
  const [showRenewal, setShowRenewal] = useState(false);
  const [submitting, setSubmitting] = useState<"endorse" | "renew" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [coverageType, setCoverageType] = useState(detail.coverage.coverageType);
  const [vehicleVin, setVehicleVin] = useState(detail.vehicle.vin);
  const [vehicleMake, setVehicleMake] = useState(detail.vehicle.make);
  const [vehicleModel, setVehicleModel] = useState(detail.vehicle.model);
  const [vehicleYear, setVehicleYear] = useState(String(detail.vehicle.vehicleYear));
  const [vehicleType, setVehicleType] = useState(detail.vehicle.vehicleType);
  const [driverFullName, setDriverFullName] = useState(detail.driver.fullName);
  const [licenseNumber, setLicenseNumber] = useState(detail.driver.licenseNumber);
  const [driverAge, setDriverAge] = useState(String(detail.driver.driverAge));
  const [accidentHistory, setAccidentHistory] = useState(String(detail.driver.accidentHistory));
  const [driverHistory, setDriverHistory] = useState(detail.driver.driverHistory);
  const [addressLine1, setAddressLine1] = useState(detail.address.addressLine1);
  const [city, setCity] = useState(detail.address.city);
  const [state, setState] = useState(detail.address.state);
  const [postalCode, setPostalCode] = useState(detail.address.postalCode);
  const [changeSummary, setChangeSummary] = useState("Updated coverage, vehicle, driver, or address details.");
  const [renewalEffectiveDate, setRenewalEffectiveDate] = useState(detail.expirationDate);
  const [renewalExpirationDate, setRenewalExpirationDate] = useState(detail.expirationDate);

  useEffect(() => {
    setCoverageType(detail.coverage.coverageType);
    setVehicleVin(detail.vehicle.vin);
    setVehicleMake(detail.vehicle.make);
    setVehicleModel(detail.vehicle.model);
    setVehicleYear(String(detail.vehicle.vehicleYear));
    setVehicleType(detail.vehicle.vehicleType);
    setDriverFullName(detail.driver.fullName);
    setLicenseNumber(detail.driver.licenseNumber);
    setDriverAge(String(detail.driver.driverAge));
    setAccidentHistory(String(detail.driver.accidentHistory));
    setDriverHistory(detail.driver.driverHistory);
    setAddressLine1(detail.address.addressLine1);
    setCity(detail.address.city);
    setState(detail.address.state);
    setPostalCode(detail.address.postalCode);
    const nextEffectiveDate = new Date(detail.expirationDate);
    nextEffectiveDate.setDate(nextEffectiveDate.getDate() + 1);
    const nextExpirationDate = new Date(nextEffectiveDate);
    nextExpirationDate.setFullYear(nextExpirationDate.getFullYear() + 1);
    setRenewalEffectiveDate(nextEffectiveDate.toISOString().slice(0, 10));
    setRenewalExpirationDate(nextExpirationDate.toISOString().slice(0, 10));
  }, [detail]);

  async function handleEndorsement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting("endorse");
    setError(null);
    setSuccess(null);

    try {
      const coverage = coverages.find((item) => item.coverageType === coverageType);
      if (!coverage) {
        throw new Error("Select a valid coverage option.");
      }

      const coverageChanged = coverageType !== detail.coverage.coverageType;
      const vehicleChanged =
        vehicleVin !== detail.vehicle.vin ||
        vehicleMake !== detail.vehicle.make ||
        vehicleModel !== detail.vehicle.model ||
        Number(vehicleYear) !== detail.vehicle.vehicleYear ||
        vehicleType !== detail.vehicle.vehicleType;
      const driverChanged =
        driverFullName !== detail.driver.fullName ||
        licenseNumber !== detail.driver.licenseNumber ||
        Number(driverAge) !== detail.driver.driverAge ||
        Number(accidentHistory) !== detail.driver.accidentHistory ||
        driverHistory !== detail.driver.driverHistory;
      const addressChanged =
        addressLine1 !== detail.address.addressLine1 ||
        city !== detail.address.city ||
        state !== detail.address.state ||
        postalCode !== detail.address.postalCode;

      if (!coverageChanged && !vehicleChanged && !driverChanged && !addressChanged) {
        throw new Error("No policy changes were detected.");
      }

      const response = await fetch(`/api/policies/${detail.id}/endorse`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          coverageId: coverageChanged ? coverage.id : undefined,
          coverageType: coverageChanged ? coverageType : undefined,
          vehicle: vehicleChanged
            ? {
                vin: vehicleVin,
                make: vehicleMake,
                model: vehicleModel,
                vehicleYear: Number(vehicleYear),
                vehicleType
              }
            : undefined,
          driver: driverChanged
            ? {
                fullName: driverFullName,
                licenseNumber,
                driverAge: Number(driverAge),
                accidentHistory: Number(accidentHistory),
                driverHistory
              }
            : undefined,
          address: addressChanged
            ? {
                addressLine1,
                city,
                state,
                postalCode
              }
            : undefined,
          changeSummary
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(extractErrorMessage(payload, "Failed to endorse policy."));
      }

      setSuccess("Policy endorsement completed and lifecycle history updated.");
      setShowEndorsement(false);
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to endorse policy.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleRenewal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting("renew");
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/policies/${detail.id}/renew`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          effectiveDate: renewalEffectiveDate,
          expirationDate: renewalExpirationDate
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(extractErrorMessage(payload, "Failed to renew policy."));
      }

      setSuccess("Renewal term created and billed successfully.");
      setShowRenewal(false);
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to renew policy.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <CardTitle className="text-2xl">{detail.policyNumber}</CardTitle>
            <CardDescription>
              {detail.insuredName} · {detail.insuredEmail}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={detail.operationalStatus === "active" ? "success" : detail.operationalStatus === "cancelled" ? "destructive" : "warning"}>
              {detail.statusLabel}
            </Badge>
            <Link className="inline-flex items-center justify-center rounded-md border px-3 py-2 text-sm font-medium transition hover:bg-secondary" href={`/policies/${detail.id}/documents`}>
              View / Upload Docs
            </Link>
            {canManage && detail.operationalStatus === "active" ? (
              <Button onClick={() => setShowEndorsement((value) => !value)} type="button" variant="outline">
                {showEndorsement ? "Hide Endorsement" : "Endorse Policy"}
              </Button>
            ) : null}
            {canManage && detail.operationalStatus === "active" && detail.canRenew ? (
              <Button onClick={() => setShowRenewal((value) => !value)} type="button">
                {showRenewal ? "Hide Renewal" : "Renew Policy"}
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border p-4">
            <p className="text-sm font-medium text-foreground">Policy Term</p>
            <p className="mt-2 text-sm text-muted-foreground">{formatDate(detail.effectiveDate)} to {formatDate(detail.expirationDate)}</p>
            <p className="mt-1 text-sm text-muted-foreground">Premium {currency(detail.premiumAmount)}</p>
          </div>
          <div className="rounded-2xl border p-4">
            <p className="text-sm font-medium text-foreground">Vehicle</p>
            <p className="mt-2 text-sm text-muted-foreground">{detail.vehicle.vehicleYear} {detail.vehicle.make} {detail.vehicle.model}</p>
            <p className="mt-1 text-sm text-muted-foreground">VIN {detail.vehicle.vin}</p>
          </div>
          <div className="rounded-2xl border p-4">
            <p className="text-sm font-medium text-foreground">Driver</p>
            <p className="mt-2 text-sm text-muted-foreground">{detail.driver.fullName}</p>
            <p className="mt-1 text-sm text-muted-foreground">{detail.driver.driverHistory.replaceAll("_", " ")} · {detail.driver.driverAge} years</p>
          </div>
          <div className="rounded-2xl border p-4">
            <p className="text-sm font-medium text-foreground">Rating</p>
            <p className="mt-2 text-sm text-muted-foreground">Coverage {detail.coverage.coverageType}</p>
            <p className="mt-1 text-sm text-muted-foreground">Risk score {detail.riskScore}</p>
          </div>
        </CardContent>
      </Card>

      {showEndorsement ? (
        <Card>
          <CardHeader>
            <CardTitle>Endorse Policy</CardTitle>
            <CardDescription>Update active policy details while preserving lifecycle history and generating any premium adjustment invoice.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4 md:grid-cols-2" onSubmit={handleEndorsement}>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Coverage</span>
                <select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setCoverageType(event.target.value as typeof coverageType)} value={coverageType}>
                  {coverages.map((coverage) => (
                    <option key={coverage.id} value={coverage.coverageType}>{coverage.coverageType}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Change Summary</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setChangeSummary(event.target.value)} value={changeSummary} />
              </label>
              <label className="space-y-2 text-sm"><span className="font-medium">VIN</span><input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setVehicleVin(event.target.value.toUpperCase())} value={vehicleVin} /></label>
              <label className="space-y-2 text-sm"><span className="font-medium">Make</span><input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setVehicleMake(event.target.value)} value={vehicleMake} /></label>
              <label className="space-y-2 text-sm"><span className="font-medium">Model</span><input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setVehicleModel(event.target.value)} value={vehicleModel} /></label>
              <label className="space-y-2 text-sm"><span className="font-medium">Vehicle Year</span><input className="w-full rounded-xl border bg-background px-3 py-2" max="2035" min="1990" onChange={(event) => setVehicleYear(event.target.value)} type="number" value={vehicleYear} /></label>
              <label className="space-y-2 text-sm md:col-span-2"><span className="font-medium">Vehicle Segment</span><select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setVehicleType(event.target.value as typeof vehicleType)} value={vehicleType}><option value="sedan">sedan</option><option value="suv">suv</option><option value="truck">truck</option><option value="luxury">luxury</option><option value="sports">sports</option></select></label>
              <label className="space-y-2 text-sm"><span className="font-medium">Driver Name</span><input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setDriverFullName(event.target.value)} value={driverFullName} /></label>
              <label className="space-y-2 text-sm"><span className="font-medium">License Number</span><input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setLicenseNumber(event.target.value.toUpperCase())} value={licenseNumber} /></label>
              <label className="space-y-2 text-sm"><span className="font-medium">Driver Age</span><input className="w-full rounded-xl border bg-background px-3 py-2" max="100" min="16" onChange={(event) => setDriverAge(event.target.value)} type="number" value={driverAge} /></label>
              <label className="space-y-2 text-sm"><span className="font-medium">Accident Count</span><input className="w-full rounded-xl border bg-background px-3 py-2" max="10" min="0" onChange={(event) => setAccidentHistory(event.target.value)} type="number" value={accidentHistory} /></label>
              <label className="space-y-2 text-sm md:col-span-2"><span className="font-medium">Driver Profile</span><select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setDriverHistory(event.target.value as typeof driverHistory)} value={driverHistory}><option value="excellent">excellent</option><option value="standard">standard</option><option value="high_risk">high_risk</option></select></label>
              <label className="space-y-2 text-sm md:col-span-2"><span className="font-medium">Address Line 1</span><input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setAddressLine1(event.target.value)} value={addressLine1} /></label>
              <label className="space-y-2 text-sm"><span className="font-medium">City</span><input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setCity(event.target.value)} value={city} /></label>
              <label className="space-y-2 text-sm"><span className="font-medium">State</span><input className="w-full rounded-xl border bg-background px-3 py-2" maxLength={2} onChange={(event) => setState(event.target.value.toUpperCase())} value={state} /></label>
              <label className="space-y-2 text-sm md:col-span-2"><span className="font-medium">Postal Code</span><input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setPostalCode(event.target.value)} value={postalCode} /></label>
              <div className="md:col-span-2 flex items-center gap-3">
                <Button disabled={submitting === "endorse"} type="submit">{submitting === "endorse" ? "Processing..." : "Submit Endorsement"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {showRenewal ? (
        <Card>
          <CardHeader>
            <CardTitle>Renew Policy</CardTitle>
            <CardDescription>Create the next policy term and generate the renewal invoice.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4 md:grid-cols-2" onSubmit={handleRenewal}>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Renewal Effective Date</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setRenewalEffectiveDate(event.target.value)} type="date" value={renewalEffectiveDate} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Renewal Expiration Date</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setRenewalExpirationDate(event.target.value)} type="date" value={renewalExpirationDate} />
              </label>
              <div className="md:col-span-2 flex items-center gap-3">
                <Button disabled={submitting === "renew"} type="submit">{submitting === "renew" ? "Renewing..." : "Create Renewal Term"}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {success || error ? (
        <div className="rounded-2xl border bg-card px-4 py-3 text-sm">
          {success ? <p className="text-emerald-600">{success}</p> : null}
          {error ? <p className="text-red-600">{error}</p> : null}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Billing History</CardTitle>
            <CardDescription>Original invoices, endorsement adjustments, and renewal term billing.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detail.invoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell>{invoice.invoiceNumber}</TableCell>
                    <TableCell>{normalizeInvoiceStatus(invoice.status)}</TableCell>
                    <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                    <TableCell>{currency(invoice.amountDue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Coverage and Address</CardTitle>
            <CardDescription>Active insured address and current coverage configuration.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <div>
              <p className="font-medium text-foreground">Address</p>
              <p>{detail.address.addressLine1}</p>
              <p>{detail.address.city}, {detail.address.state} {detail.address.postalCode}</p>
            </div>
            <div>
              <p className="font-medium text-foreground">Coverage</p>
              <p>{detail.coverage.coverageType}</p>
              <p>Bodily injury {currency(detail.coverage.bodilyInjuryLimit)}</p>
              <p>Property damage {currency(detail.coverage.propertyDamageLimit)}</p>
              <p>Deductible {currency(detail.coverage.deductible)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Policy Lifecycle History</CardTitle>
          <CardDescription>Created events, endorsements, and renewal activity for this policy record.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {history.map((entry) => (
            <div key={entry.id} className="rounded-2xl border p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium">{entry.title}</p>
                  <p className="text-sm text-muted-foreground">{entry.description}</p>
                </div>
                <span className="text-xs text-muted-foreground">{formatDate(entry.createdAt)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}


