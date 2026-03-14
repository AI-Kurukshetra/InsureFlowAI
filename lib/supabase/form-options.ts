import "server-only";

import { isPolicyActive } from "@/lib/policies/lifecycle";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Coverage, Driver, Vehicle, InvoiceStatus } from "@/types/domain";

type CustomerRecord = {
  id: string;
  full_name: string;
  customer_number: string;
};

type PolicyholderRecord = {
  id: string;
  customer_id: string;
  city: string;
  state: string;
};

type VehicleRecord = {
  id: string;
  policyholder_id: string;
  make: string;
  model: string;
  model_year: number;
  vehicle_type: Vehicle["type"];
};

type DriverRecord = {
  id: string;
  policyholder_id: string;
  full_name: string;
  driver_age: number;
  accident_history: number;
  driver_history: Driver["driverHistory"];
};

type CoverageRecord = {
  id: string;
  coverage_type: Coverage["type"];
};

type PolicyRecord = {
  id: string;
  policy_number: string;
  primary_driver_id: string;
  status: string;
  expiration_date: string;
};

type ClaimRecord = {
  policy_id: string;
};

type InvoiceRecord = {
  policy_id: string;
  status: InvoiceStatus;
};

export type PolicyFormOptions = {
  customers: Array<{
    customerId: string;
    policyholderId: string;
    label: string;
    location: "urban" | "suburban" | "rural";
  }>;
  vehicles: Array<{
    id: string;
    policyholderId: string;
    label: string;
    vehicleType: Vehicle["type"];
    vehicleYear: number;
  }>;
  drivers: Array<{
    id: string;
    policyholderId: string;
    label: string;
    driverAge: number;
    accidentHistory: number;
    driverHistory: Driver["driverHistory"];
  }>;
  coverages: Array<{
    id: string;
    coverageType: Coverage["type"];
  }>;
};

export type ClaimFormOptions = Array<{
  id: string;
  policyNumber: string;
  driverHistory: Driver["driverHistory"];
  previousClaims: number;
  hasOutstandingInvoices: boolean;
  isActive: boolean;
}>;

function assertNoError(error: { message?: string | null } | null, context: string) {
  if (error) {
    throw new Error(`${context}: ${error.message ?? "unknown error"}`);
  }
}

function inferLocation(city: string, state: string): "urban" | "suburban" | "rural" {
  const urbanCities = new Set([
    "Austin",
    "Dallas",
    "Phoenix",
    "Houston",
    "Denver",
    "San Antonio",
    "Chicago",
    "Columbus",
    "Atlanta",
    "Minneapolis",
    "Indianapolis",
    "Philadelphia"
  ]);

  if (urbanCities.has(city)) {
    return "urban";
  }

  if (["TX", "FL", "NC", "IL", "PA", "GA"].includes(state)) {
    return "suburban";
  }

  return "rural";
}

export async function getPolicyFormOptions(): Promise<PolicyFormOptions> {
  const supabase = createServerSupabaseClient();
  const [
    { data: customers, error: customersError },
    { data: policyholders, error: policyholdersError },
    { data: vehicles, error: vehiclesError },
    { data: drivers, error: driversError },
    { data: coverages, error: coveragesError }
  ] = await Promise.all([
    supabase.from("customers").select("id, full_name, customer_number").order("full_name"),
    supabase.from("policyholders").select("id, customer_id, city, state"),
    supabase.from("vehicles").select("id, policyholder_id, make, model, model_year, vehicle_type"),
    supabase.from("drivers").select("id, policyholder_id, full_name, driver_age, accident_history, driver_history"),
    supabase.from("coverages").select("id, coverage_type").order("coverage_type")
  ]);

  assertNoError(customersError, "Failed to load policyholders for policy form");
  assertNoError(policyholdersError, "Failed to load policyholder addresses for policy form");
  assertNoError(vehiclesError, "Failed to load vehicles for policy form");
  assertNoError(driversError, "Failed to load drivers for policy form");
  assertNoError(coveragesError, "Failed to load coverages for policy form");

  const policyholderMap = new Map((policyholders ?? []).map((policyholder: PolicyholderRecord) => [policyholder.customer_id, policyholder]));

  return {
    customers: (customers ?? [])
      .map((customer: CustomerRecord) => {
        const policyholder = policyholderMap.get(customer.id);

        if (!policyholder) {
          return null;
        }

        return {
          customerId: customer.id,
          policyholderId: policyholder.id,
          label: `${customer.full_name} (${customer.customer_number})`,
          location: inferLocation(policyholder.city, policyholder.state)
        };
      })
      .filter((value): value is PolicyFormOptions["customers"][number] => Boolean(value)),
    vehicles: (vehicles ?? []).map((vehicle: VehicleRecord) => ({
      id: vehicle.id,
      policyholderId: vehicle.policyholder_id,
      label: `${vehicle.model_year} ${vehicle.make} ${vehicle.model}`,
      vehicleType: vehicle.vehicle_type,
      vehicleYear: vehicle.model_year
    })),
    drivers: (drivers ?? []).map((driver: DriverRecord) => ({
      id: driver.id,
      policyholderId: driver.policyholder_id,
      label: `${driver.full_name} (${driver.driver_history.replace("_", " ")})`,
      driverAge: driver.driver_age,
      accidentHistory: driver.accident_history,
      driverHistory: driver.driver_history
    })),
    coverages: (coverages ?? []).map((coverage: CoverageRecord) => ({
      id: coverage.id,
      coverageType: coverage.coverage_type
    }))
  };
}

export async function getClaimFormOptions(): Promise<ClaimFormOptions> {
  const supabase = createServerSupabaseClient();
  const [
    { data: policies, error: policiesError },
    { data: drivers, error: driversError },
    { data: claims, error: claimsError },
    { data: invoices, error: invoicesError }
  ] = await Promise.all([
    supabase.from("policies").select("id, policy_number, primary_driver_id, status, expiration_date").order("effective_date", { ascending: false }),
    supabase.from("drivers").select("id, driver_history"),
    supabase.from("claims").select("policy_id"),
    supabase.from("invoices").select("policy_id, status")
  ]);

  assertNoError(policiesError, "Failed to load policies for claim form");
  assertNoError(driversError, "Failed to load drivers for claim form");
  assertNoError(claimsError, "Failed to load claim history for claim form");
  assertNoError(invoicesError, "Failed to load invoice status for claim form");

  const driverMap = new Map((drivers ?? []).map((driver: Pick<DriverRecord, "id" | "driver_history">) => [driver.id, driver.driver_history]));
  const claimCounts = new Map<string, number>();
  const invoiceStatusMap = new Map<string, InvoiceStatus[]>();

  for (const claim of claims ?? []) {
    claimCounts.set(claim.policy_id, (claimCounts.get(claim.policy_id) ?? 0) + 1);
  }

  for (const invoice of invoices ?? []) {
    const current = invoiceStatusMap.get(invoice.policy_id) ?? [];
    current.push(invoice.status);
    invoiceStatusMap.set(invoice.policy_id, current);
  }

  return (policies ?? []).map((policy: PolicyRecord) => ({
    id: policy.id,
    policyNumber: policy.policy_number,
    driverHistory: driverMap.get(policy.primary_driver_id) ?? "standard",
    previousClaims: claimCounts.get(policy.id) ?? 0,
    hasOutstandingInvoices: (invoiceStatusMap.get(policy.id) ?? []).some((status) => status !== "paid"),
    isActive: isPolicyActive(policy.status, policy.expiration_date)
  }));
}

