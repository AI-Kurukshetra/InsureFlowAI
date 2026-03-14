"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PolicyFormOptions } from "@/lib/supabase/form-options";
import { getOperationalPolicyState, getPolicyStatusLabel } from "@/lib/policies/lifecycle";
import { currency, formatDate } from "@/lib/utils";

type PolicyRow = {
  id: string;
  policyNumber: string;
  insuredName: string;
  vehicleLabel: string;
  premiumAmount: number;
  status: string;
  effectiveDate: string;
  expirationDate: string;
  riskScore: number;
  hasInvoice: boolean;
};

function formatIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addYearsToIsoDate(value: string, years: number) {
  const nextDate = new Date(value);
  nextDate.setFullYear(nextDate.getFullYear() + years);
  return formatIsoDate(nextDate);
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

export function PoliciesPageClient({
  canCreate,
  canGenerateInvoice,
  formOptions,
  policies
}: {
  canCreate: boolean;
  canGenerateInvoice: boolean;
  formOptions: PolicyFormOptions;
  policies: PolicyRow[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [invoicePolicyId, setInvoicePolicyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const initialCustomerId = formOptions.customers[0]?.customerId ?? "";
  const initialPolicyholderId = formOptions.customers[0]?.policyholderId ?? "";
  const initialVehicleId = formOptions.vehicles.find((vehicle) => vehicle.policyholderId === initialPolicyholderId)?.id ?? "";
  const initialDriverId = formOptions.drivers.find((driver) => driver.policyholderId === initialPolicyholderId)?.id ?? "";
  const initialCoverageType = formOptions.coverages[0]?.coverageType ?? "collision";
  const initialEffectiveDate = formatIsoDate(new Date());
  const initialExpirationDate = addYearsToIsoDate(initialEffectiveDate, 1);

  const [customerId, setCustomerId] = useState(initialCustomerId);
  const [vehicleId, setVehicleId] = useState(initialVehicleId);
  const [driverId, setDriverId] = useState(initialDriverId);
  const [coverageType, setCoverageType] = useState(initialCoverageType);
  const [effectiveDate, setEffectiveDate] = useState(initialEffectiveDate);
  const [expirationDate, setExpirationDate] = useState(initialExpirationDate);
  const [premiumAmount, setPremiumAmount] = useState("1200");
  const [vin, setVin] = useState("");
  const [make, setMake] = useState("Toyota");
  const [model, setModel] = useState("Camry");
  const [vehicleYear, setVehicleYear] = useState("2020");
  const [vehicleType, setVehicleType] = useState<"sedan" | "suv" | "truck" | "luxury" | "sports">("sedan");
  const [driverFullName, setDriverFullName] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [driverAge, setDriverAge] = useState("30");
  const [accidentHistory, setAccidentHistory] = useState("0");
  const [driverHistory, setDriverHistory] = useState<"excellent" | "standard" | "high_risk">("standard");

  const selectedCustomer = formOptions.customers.find((customer) => customer.customerId === customerId) ?? null;
  const availableVehicles = selectedCustomer ? formOptions.vehicles.filter((vehicle) => vehicle.policyholderId === selectedCustomer.policyholderId) : [];
  const availableDrivers = selectedCustomer ? formOptions.drivers.filter((driver) => driver.policyholderId === selectedCustomer.policyholderId) : [];
  const needsVehicleDetails = availableVehicles.length === 0;
  const needsDriverDetails = availableDrivers.length === 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const customer = formOptions.customers.find((item) => item.customerId === customerId);
      const coverage = formOptions.coverages.find((item) => item.coverageType === coverageType);
      const vehicle = formOptions.vehicles.find((item) => item.id === vehicleId);
      const driver = formOptions.drivers.find((item) => item.id === driverId);

      if (!customer || !coverage) {
        throw new Error("Select a valid policyholder and coverage option.");
      }

      const payload = {
        policyholderId: customer.policyholderId,
        vehicleId: needsVehicleDetails ? undefined : vehicle?.id,
        primaryDriverId: needsDriverDetails ? undefined : driver?.id,
        coverageId: coverage.id,
        coverageType,
        effectiveDate,
        expirationDate,
        driverAge: needsDriverDetails ? Number(driverAge) : driver?.driverAge,
        vehicleType: needsVehicleDetails ? vehicleType : vehicle?.vehicleType,
        vehicleYear: needsVehicleDetails ? Number(vehicleYear) : vehicle?.vehicleYear,
        location: customer.location,
        accidentHistory: needsDriverDetails ? Number(accidentHistory) : driver?.accidentHistory,
        driverHistory: needsDriverDetails ? driverHistory : driver?.driverHistory,
        baseRate: Number(premiumAmount),
        vehicle: needsVehicleDetails
          ? {
              vin,
              make,
              model,
              vehicleYear: Number(vehicleYear),
              vehicleType
            }
          : undefined,
        driver: needsDriverDetails
          ? {
              fullName: driverFullName,
              licenseNumber,
              driverAge: Number(driverAge),
              accidentHistory: Number(accidentHistory),
              driverHistory
            }
          : undefined
      };

      if (!payload.vehicleId && !payload.vehicle) {
        throw new Error("Vehicle details are required.");
      }

      if (!payload.primaryDriverId && !payload.driver) {
        throw new Error("Driver details are required.");
      }

      const response = await fetch("/api/policies", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const responsePayload = await response.json();

      if (!response.ok) {
        throw new Error(extractErrorMessage(responsePayload, "Failed to issue policy."));
      }

      const policyNumber = (responsePayload as { data?: { policyNumber?: string } }).data?.policyNumber;
      setSuccess(policyNumber ? `Policy ${policyNumber} issued and billed successfully.` : "Policy issued and billed successfully.");
      setShowForm(false);
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to issue policy.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGenerateInvoice(policyId: string, policyNumber: string) {
    setInvoicePolicyId(policyId);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/billing/invoice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ policyId })
      });

      const responsePayload = await response.json();

      if (!response.ok) {
        throw new Error(extractErrorMessage(responsePayload, "Failed to generate invoice."));
      }

      setSuccess(`Billing item created for policy ${policyNumber}.`);
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to generate invoice.");
    } finally {
      setInvoicePolicyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Policy Portfolio</CardTitle>
          {canCreate ? (
            <Button onClick={() => setShowForm((value) => !value)} type="button">
              {showForm ? "Hide Form" : "Create Policy"}
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          {showForm ? (
            <form className="grid gap-4 rounded-2xl border bg-secondary/20 p-4 md:grid-cols-2" onSubmit={handleSubmit}>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Policyholder</span>
                <select
                  className="w-full rounded-xl border bg-background px-3 py-2"
                  onChange={(event) => {
                    const nextCustomerId = event.target.value;
                    const nextCustomer = formOptions.customers.find((customer) => customer.customerId === nextCustomerId);
                    const nextVehicleId = formOptions.vehicles.find((vehicle) => vehicle.policyholderId === nextCustomer?.policyholderId)?.id ?? "";
                    const nextDriverId = formOptions.drivers.find((driver) => driver.policyholderId === nextCustomer?.policyholderId)?.id ?? "";
                    setCustomerId(nextCustomerId);
                    setVehicleId(nextVehicleId);
                    setDriverId(nextDriverId);
                    setDriverFullName("");
                    setLicenseNumber("");
                    setVin("");
                  }}
                  required
                  value={customerId}
                >
                  {formOptions.customers.map((customer) => (
                    <option key={customer.customerId} value={customer.customerId}>
                      {customer.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Vehicle</span>
                <select className="w-full rounded-xl border bg-background px-3 py-2" disabled={needsVehicleDetails} onChange={(event) => setVehicleId(event.target.value)} required={!needsVehicleDetails} value={vehicleId}>
                  {availableVehicles.length > 0 ? (
                    availableVehicles.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.label}
                      </option>
                    ))
                  ) : (
                    <option value="">Create vehicle below</option>
                  )}
                </select>
              </label>
              {needsVehicleDetails ? (
                <>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">VIN</span>
                    <input className="w-full rounded-xl border bg-background px-3 py-2" minLength={11} onChange={(event) => setVin(event.target.value.toUpperCase())} required value={vin} />
                  </label>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">Make</span>
                    <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setMake(event.target.value)} required value={make} />
                  </label>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">Model</span>
                    <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setModel(event.target.value)} required value={model} />
                  </label>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">Vehicle Year</span>
                    <input className="w-full rounded-xl border bg-background px-3 py-2" max="2035" min="1990" onChange={(event) => setVehicleYear(event.target.value)} required type="number" value={vehicleYear} />
                  </label>
                  <label className="space-y-2 text-sm md:col-span-2">
                    <span className="font-medium">Vehicle Segment</span>
                    <select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setVehicleType(event.target.value as typeof vehicleType)} required value={vehicleType}>
                      <option value="sedan">sedan</option>
                      <option value="suv">suv</option>
                      <option value="truck">truck</option>
                      <option value="luxury">luxury</option>
                      <option value="sports">sports</option>
                    </select>
                  </label>
                </>
              ) : null}
              <label className="space-y-2 text-sm">
                <span className="font-medium">Effective Date</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setEffectiveDate(event.target.value)} required type="date" value={effectiveDate} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Expiration Date</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setExpirationDate(event.target.value)} required type="date" value={expirationDate} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Coverage</span>
                <select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setCoverageType(event.target.value as typeof coverageType)} required value={coverageType}>
                  {formOptions.coverages.map((coverage) => (
                    <option key={coverage.id} value={coverage.coverageType}>
                      {coverage.coverageType}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Premium Amount</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" min="1" onChange={(event) => setPremiumAmount(event.target.value)} required step="0.01" type="number" value={premiumAmount} />
              </label>
              {needsDriverDetails ? (
                <>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">Driver Name</span>
                    <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setDriverFullName(event.target.value)} required value={driverFullName} />
                  </label>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">License Number</span>
                    <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setLicenseNumber(event.target.value.toUpperCase())} required value={licenseNumber} />
                  </label>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">Driver Age</span>
                    <input className="w-full rounded-xl border bg-background px-3 py-2" max="100" min="16" onChange={(event) => setDriverAge(event.target.value)} required type="number" value={driverAge} />
                  </label>
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">Accident Count</span>
                    <input className="w-full rounded-xl border bg-background px-3 py-2" max="10" min="0" onChange={(event) => setAccidentHistory(event.target.value)} required type="number" value={accidentHistory} />
                  </label>
                  <label className="space-y-2 text-sm md:col-span-2">
                    <span className="font-medium">Driver Profile</span>
                    <select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setDriverHistory(event.target.value as typeof driverHistory)} required value={driverHistory}>
                      <option value="excellent">excellent</option>
                      <option value="standard">standard</option>
                      <option value="high_risk">high_risk</option>
                    </select>
                  </label>
                </>
              ) : null}
              <div className="md:col-span-2 flex items-center gap-3">
                <Button disabled={submitting} type="submit">
                  {submitting ? "Issuing..." : "Issue Policy"}
                </Button>
                {success ? <p className="text-sm text-emerald-600">{success}</p> : null}
                {error ? <p className="text-sm text-red-600">{error}</p> : null}
              </div>
            </form>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Policy</TableHead>
                <TableHead>Policyholder</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Billing</TableHead>
                <TableHead>Premium</TableHead>
                <TableHead>Term</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {policies.map((policy) => {
                const operationalStatus = getOperationalPolicyState(policy.status, policy.expirationDate);
                return (
                  <TableRow key={policy.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{policy.policyNumber}</p>
                        <p className="text-xs text-muted-foreground">Risk score {policy.riskScore}</p>
                      </div>
                    </TableCell>
                    <TableCell>{policy.insuredName}</TableCell>
                    <TableCell>{policy.vehicleLabel}</TableCell>
                    <TableCell>
                      <Badge variant={operationalStatus === "active" ? "success" : operationalStatus === "cancelled" ? "destructive" : "warning"}>
                        {getPolicyStatusLabel(policy.status, policy.expirationDate)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={policy.hasInvoice ? "success" : "warning"}>{policy.hasInvoice ? "Ready" : "Pending"}</Badge>
                    </TableCell>
                    <TableCell>{currency(policy.premiumAmount)}</TableCell>
                    <TableCell>
                      {formatDate(policy.effectiveDate)} to {formatDate(policy.expirationDate)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        <Link className="inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-sm font-medium transition hover:bg-secondary" href={`/policies/${policy.id}`}>
                          View Policy
                        </Link>
                        <Link className="inline-flex items-center justify-center rounded-md border px-3 py-1.5 text-sm font-medium transition hover:bg-secondary" href={`/policies/${policy.id}/documents`}>
                          View / Upload Docs
                        </Link>
                        {canGenerateInvoice && !policy.hasInvoice ? (
                          <Button disabled={invoicePolicyId === policy.id} onClick={() => handleGenerateInvoice(policy.id, policy.policyNumber)} size="sm" type="button" variant="outline">
                            {invoicePolicyId === policy.id ? "Creating..." : "Generate Invoice"}
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

