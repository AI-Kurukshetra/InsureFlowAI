import { calculatePremium, calculateRiskScore, RatingInput, validatePolicyDates } from "@/lib/rating/engine";
import { generateAdjustmentInvoice, generateInvoice } from "@/lib/billing/service";
import { getPolicies } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { canRenewPolicy, getOperationalPolicyState, getPolicyStatusLabel, isPolicyActive, isPolicyExpired } from "@/lib/policies/lifecycle";
import { Coverage, Driver, Policy, SessionContext, Vehicle } from "@/types/domain";

type NewVehicleInput = {
  vin: string;
  make: string;
  model: string;
  vehicleYear: number;
  vehicleType: Vehicle["type"];
};

type NewDriverInput = {
  fullName: string;
  licenseNumber: string;
  driverAge: number;
  accidentHistory: number;
  driverHistory: Driver["driverHistory"];
};

type AddressInput = {
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
};

type EndorsementInput = {
  coverageType?: Policy["coverageType"];
  coverageId?: string;
  vehicle?: NewVehicleInput;
  driver?: NewDriverInput;
  address?: AddressInput;
  changeSummary?: string;
};

type RenewalInput = {
  effectiveDate?: string;
  expirationDate?: string;
};

type PolicyContext = {
  policy: {
    id: string;
    policy_number: string;
    tenant_id: string;
    policyholder_id: string;
    vehicle_id: string;
    primary_driver_id: string;
    coverage_id: string;
    agent_id: string | null;
    premium_amount: number;
    status: Policy["status"];
    effective_date: string;
    expiration_date: string;
    risk_score: number;
    created_at: string;
    renewal_of_policy_id: string | null;
  };
  policyholder: {
    id: string;
    customer_id: string;
    address_line_1: string;
    city: string;
    state: string;
    postal_code: string;
  };
  customer: {
    id: string;
    full_name: string;
    email: string;
  };
  vehicle: {
    id: string;
    vin: string;
    make: string;
    model: string;
    model_year: number;
    vehicle_type: Vehicle["type"];
  };
  driver: {
    id: string;
    full_name: string;
    license_number: string;
    driver_age: number;
    accident_history: number;
    driver_history: Driver["driverHistory"];
  };
  coverage: {
    id: string;
    coverage_type: Coverage["type"];
    bodily_injury_limit: number;
    property_damage_limit: number;
    deductible: number;
  };
};

type PolicyHistoryEntry = {
  id: string;
  type: "created" | "endorsement" | "renewal_in" | "renewal_out";
  title: string;
  description: string;
  createdAt: string;
};

function inferLocation(city: string, state: string): RatingInput["location"] {
  const urbanCities = new Set(["Austin", "Dallas", "Phoenix", "Houston", "Denver", "San Antonio", "Chicago", "Columbus", "Atlanta", "Minneapolis", "Indianapolis", "Philadelphia"]);

  if (urbanCities.has(city)) {
    return "urban";
  }

  if (["TX", "FL", "NC", "IL", "PA", "GA"].includes(state)) {
    return "suburban";
  }

  return "rural";
}

function buildPolicyNumber(prefix = "IFA-PA") {
  return `${prefix}-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
}

function addYearsToIsoDate(value: string, years: number) {
  const nextDate = new Date(value);
  nextDate.setFullYear(nextDate.getFullYear() + years);
  return nextDate.toISOString().slice(0, 10);
}

function nextRenewalEffectiveDate(expirationDate: string) {
  const nextDate = new Date(expirationDate);
  nextDate.setDate(nextDate.getDate() + 1);
  return nextDate.toISOString().slice(0, 10);
}

function buildRatingInput(input: {
  coverageType: Coverage["type"];
  vehicle: Pick<PolicyContext["vehicle"], "model_year" | "vehicle_type">;
  driver: Pick<PolicyContext["driver"], "driver_age" | "accident_history" | "driver_history">;
  address: Pick<PolicyContext["policyholder"], "city" | "state">;
  baseRate?: number;
}): RatingInput {
  return {
    coverageType: input.coverageType,
    driverAge: input.driver.driver_age,
    vehicleType: input.vehicle.vehicle_type,
    vehicleYear: input.vehicle.model_year,
    location: inferLocation(input.address.city, input.address.state),
    accidentHistory: input.driver.accident_history,
    driverHistory: input.driver.driver_history,
    baseRate: input.baseRate
  };
}

async function resolveAgentId(session: SessionContext) {
  if (session.role !== "agent") {
    return null;
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase.from("agents").select("id").eq("user_id", session.userId).maybeSingle();

  if (error) {
    throw new Error(`Failed to resolve agent context: ${error.message}`);
  }

  return data?.id ?? null;
}

async function resolveCoverageByType(tenantId: string, coverageType: Coverage["type"]) {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("coverages")
    .select("id, coverage_type, bodily_injury_limit, property_damage_limit, deductible")
    .eq("tenant_id", tenantId)
    .eq("coverage_type", coverageType)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load coverage: ${error.message}`);
  }

  if (!data) {
    throw new Error("Requested coverage could not be found for this tenant.");
  }

  return data as PolicyContext["coverage"];
}

async function loadPolicyContext(policyId: string): Promise<PolicyContext> {
  const supabase = createServerSupabaseClient();
  const { data: policy, error: policyError } = await supabase
    .from("policies")
    .select("id, policy_number, tenant_id, policyholder_id, vehicle_id, primary_driver_id, coverage_id, agent_id, premium_amount, status, effective_date, expiration_date, risk_score, created_at, renewal_of_policy_id")
    .eq("id", policyId)
    .single();

  if (policyError || !policy) {
    throw new Error("Policy not found for the authenticated tenant.");
  }

  const [{ data: policyholder, error: policyholderError }, { data: vehicle, error: vehicleError }, { data: driver, error: driverError }, { data: coverage, error: coverageError }] = await Promise.all([
    supabase.from("policyholders").select("id, customer_id, address_line_1, city, state, postal_code").eq("id", policy.policyholder_id).single(),
    supabase.from("vehicles").select("id, vin, make, model, model_year, vehicle_type").eq("id", policy.vehicle_id).single(),
    supabase.from("drivers").select("id, full_name, license_number, driver_age, accident_history, driver_history").eq("id", policy.primary_driver_id).single(),
    supabase.from("coverages").select("id, coverage_type, bodily_injury_limit, property_damage_limit, deductible").eq("id", policy.coverage_id).single()
  ]);

  if (policyholderError || !policyholder) {
    throw new Error(`Failed to load policyholder: ${policyholderError?.message ?? "unknown error"}`);
  }

  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .select("id, full_name, email")
    .eq("id", policyholder.customer_id)
    .single();

  if (customerError || !customer) {
    throw new Error(`Failed to load customer: ${customerError?.message ?? "unknown error"}`);
  }

  if (vehicleError || !vehicle) {
    throw new Error(`Failed to load vehicle: ${vehicleError?.message ?? "unknown error"}`);
  }

  if (driverError || !driver) {
    throw new Error(`Failed to load driver: ${driverError?.message ?? "unknown error"}`);
  }

  if (coverageError || !coverage) {
    throw new Error(`Failed to load coverage: ${coverageError?.message ?? "unknown error"}`);
  }

  return {
    policy: policy as PolicyContext["policy"],
    policyholder: policyholder as PolicyContext["policyholder"],
    customer: customer as PolicyContext["customer"],
    vehicle: vehicle as PolicyContext["vehicle"],
    driver: driver as PolicyContext["driver"],
    coverage: coverage as PolicyContext["coverage"]
  };
}

async function createVehicleRecord(session: SessionContext, policyholderId: string, vehicle: NewVehicleInput) {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("vehicles")
    .insert({
      tenant_id: session.tenantId,
      policyholder_id: policyholderId,
      vin: vehicle.vin,
      make: vehicle.make,
      model: vehicle.model,
      model_year: vehicle.vehicleYear,
      vehicle_type: vehicle.vehicleType
    })
    .select("id, vin, make, model, model_year, vehicle_type")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create vehicle: ${error?.message ?? "unknown error"}`);
  }

  return data as PolicyContext["vehicle"];
}

async function createDriverRecord(session: SessionContext, policyholderId: string, driver: NewDriverInput) {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("drivers")
    .insert({
      tenant_id: session.tenantId,
      policyholder_id: policyholderId,
      full_name: driver.fullName,
      license_number: driver.licenseNumber,
      driver_age: driver.driverAge,
      accident_history: driver.accidentHistory,
      driver_history: driver.driverHistory
    })
    .select("id, full_name, license_number, driver_age, accident_history, driver_history")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create driver: ${error?.message ?? "unknown error"}`);
  }

  return data as PolicyContext["driver"];
}

async function updatePolicyholderAddress(policyholderId: string, address: AddressInput) {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("policyholders")
    .update({
      address_line_1: address.addressLine1,
      city: address.city,
      state: address.state,
      postal_code: address.postalCode
    })
    .eq("id", policyholderId)
    .select("id, customer_id, address_line_1, city, state, postal_code")
    .single();

  if (error || !data) {
    throw new Error(`Failed to update address: ${error?.message ?? "unknown error"}`);
  }

  return data as PolicyContext["policyholder"];
}

async function insertAuditLog(session: SessionContext, action: string, entityId: string, payload: Record<string, unknown>) {
  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from("audit_logs").insert({
    tenant_id: session.tenantId,
    actor_user_id: session.userId,
    action,
    entity_name: "policy",
    entity_id: entityId,
    payload
  });

  if (error) {
    throw new Error(`Failed to write audit log: ${error.message}`);
  }
}

function ensurePolicyCanChange(policy: PolicyContext["policy"]) {
  if (!isPolicyActive(policy.status, policy.expiration_date)) {
    throw new Error("Expired or inactive policies cannot be changed.");
  }

  if (isPolicyExpired(policy.status, policy.expiration_date)) {
    throw new Error("Expired policies cannot be changed.");
  }
}

export async function listPolicies() {
  return getPolicies();
}

export async function createQuote(
  session: SessionContext,
  input: RatingInput & {
    policyholderId: string;
    vehicleId?: string;
    primaryDriverId?: string;
    coverageId: string;
    coverageType: Policy["coverageType"];
    effectiveDate: string;
    expirationDate: string;
    vehicle?: NewVehicleInput;
    driver?: NewDriverInput;
  }
) {
  validatePolicyDates(input.effectiveDate, input.expirationDate);

  if (!["liability", "collision", "comprehensive", "full"].includes(input.coverageType)) {
    throw new Error("Invalid coverage type selected.");
  }

  const supabase = createServerSupabaseClient();
  let vehicleId = input.vehicleId;
  let primaryDriverId = input.primaryDriverId;

  if (!vehicleId) {
    if (!input.vehicle) {
      throw new Error("Vehicle details are required for a new policyholder.");
    }

    const vehicle = await createVehicleRecord(session, input.policyholderId, input.vehicle);
    vehicleId = vehicle.id;
  }

  if (!primaryDriverId) {
    if (!input.driver) {
      throw new Error("Driver details are required for a new policyholder.");
    }

    const driver = await createDriverRecord(session, input.policyholderId, input.driver);
    primaryDriverId = driver.id;
  }

  const { data: duplicatePolicies, error: duplicateError } = await supabase
    .from("policies")
    .select("id")
    .eq("vehicle_id", vehicleId)
    .neq("status", "cancelled")
    .gte("expiration_date", input.effectiveDate)
    .limit(1);

  if (duplicateError) {
    throw new Error(`Failed to validate duplicate policies: ${duplicateError.message}`);
  }

  if ((duplicatePolicies ?? []).length > 0) {
    throw new Error("Duplicate active policy detected for vehicle.");
  }

  const premiumAmount = calculatePremium({ ...input, coverageType: input.coverageType });
  const riskScore = calculateRiskScore({ ...input, coverageType: input.coverageType });
  const policyNumber = buildPolicyNumber();
  const agentId = await resolveAgentId(session);

  const { data, error } = await supabase
    .from("policies")
    .insert({
      policy_number: policyNumber,
      tenant_id: session.tenantId,
      policyholder_id: input.policyholderId,
      vehicle_id: vehicleId,
      primary_driver_id: primaryDriverId,
      coverage_id: input.coverageId,
      agent_id: agentId,
      premium_amount: premiumAmount,
      status: "issued",
      effective_date: input.effectiveDate,
      expiration_date: input.expirationDate,
      risk_score: riskScore
    })
    .select("id, policy_number, tenant_id, policyholder_id, vehicle_id, primary_driver_id, coverage_id, premium_amount, status, effective_date, expiration_date, risk_score, renewal_of_policy_id")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create policy: ${error?.message ?? "unknown error"}`);
  }

  const invoice = await generateInvoice(session, {
    policyId: data.id,
    amountDue: Number(data.premium_amount),
    dueDate: data.effective_date
  });

  await insertAuditLog(session, "policy.created", data.id, {
    policyNumber: data.policy_number,
    premiumAmount: Number(data.premium_amount),
    effectiveDate: data.effective_date,
    expirationDate: data.expiration_date
  });

  return {
    id: data.id,
    policyNumber: data.policy_number,
    tenantId: data.tenant_id,
    policyholderId: data.policyholder_id,
    vehicleId: data.vehicle_id,
    primaryDriverId: data.primary_driver_id,
    coverageId: data.coverage_id,
    coverageType: input.coverageType,
    premiumAmount: Number(data.premium_amount),
    status: data.status,
    effectiveDate: data.effective_date,
    expirationDate: data.expiration_date,
    riskScore: data.risk_score,
    renewalOfPolicyId: data.renewal_of_policy_id ?? undefined,
    invoice
  };
}
export async function endorsePolicy(session: SessionContext, policyId: string, input: EndorsementInput) {
  const supabase = createServerSupabaseClient();
  const context = await loadPolicyContext(policyId);
  ensurePolicyCanChange(context.policy);

  if (!input.coverageType && !input.coverageId && !input.vehicle && !input.driver && !input.address) {
    throw new Error("Provide at least one policy change to endorse.");
  }

  const previousValues = {
    coverageType: context.coverage.coverage_type,
    premiumAmount: Number(context.policy.premium_amount),
    vehicle: {
      vin: context.vehicle.vin,
      make: context.vehicle.make,
      model: context.vehicle.model,
      vehicleYear: context.vehicle.model_year,
      vehicleType: context.vehicle.vehicle_type
    },
    driver: {
      fullName: context.driver.full_name,
      licenseNumber: context.driver.license_number,
      driverAge: context.driver.driver_age,
      accidentHistory: context.driver.accident_history,
      driverHistory: context.driver.driver_history
    },
    address: {
      addressLine1: context.policyholder.address_line_1,
      city: context.policyholder.city,
      state: context.policyholder.state,
      postalCode: context.policyholder.postal_code
    }
  };

  const coverage = input.coverageId
    ? await (async () => {
        const { data, error } = await supabase
          .from("coverages")
          .select("id, coverage_type, bodily_injury_limit, property_damage_limit, deductible")
          .eq("id", input.coverageId)
          .single();

        if (error || !data) {
          throw new Error(`Failed to load coverage: ${error?.message ?? "unknown error"}`);
        }

        return data as PolicyContext["coverage"];
      })()
    : input.coverageType
      ? await resolveCoverageByType(session.tenantId, input.coverageType)
      : context.coverage;

  const policyholder = input.address ? await updatePolicyholderAddress(context.policyholder.id, input.address) : context.policyholder;
  const vehicle = input.vehicle ? await createVehicleRecord(session, context.policyholder.id, input.vehicle) : context.vehicle;
  const driver = input.driver ? await createDriverRecord(session, context.policyholder.id, input.driver) : context.driver;

  const nextRatingInput = buildRatingInput({
    coverageType: coverage.coverage_type,
    vehicle,
    driver,
    address: policyholder
  });
  const nextPremium = calculatePremium(nextRatingInput);
  const nextRiskScore = calculateRiskScore(nextRatingInput);
  const premiumDelta = nextPremium - Number(context.policy.premium_amount);

  const { data: updatedPolicy, error: updateError } = await supabase
    .from("policies")
    .update({
      coverage_id: coverage.id,
      vehicle_id: vehicle.id,
      primary_driver_id: driver.id,
      premium_amount: nextPremium,
      status: "endorsed",
      risk_score: nextRiskScore
    })
    .eq("id", context.policy.id)
    .select("id, policy_number, premium_amount, status, effective_date, expiration_date, risk_score")
    .single();

  if (updateError || !updatedPolicy) {
    throw new Error(`Failed to endorse policy: ${updateError?.message ?? "unknown error"}`);
  }

  const newValues = {
    coverageType: coverage.coverage_type,
    premiumAmount: Number(updatedPolicy.premium_amount),
    vehicle: {
      vin: vehicle.vin,
      make: vehicle.make,
      model: vehicle.model,
      vehicleYear: vehicle.model_year,
      vehicleType: vehicle.vehicle_type
    },
    driver: {
      fullName: driver.full_name,
      licenseNumber: driver.license_number,
      driverAge: driver.driver_age,
      accidentHistory: driver.accident_history,
      driverHistory: driver.driver_history
    },
    address: {
      addressLine1: policyholder.address_line_1,
      city: policyholder.city,
      state: policyholder.state,
      postalCode: policyholder.postal_code
    }
  };

  const endorsementId = crypto.randomUUID();
  const changeSummary = input.changeSummary?.trim() || "Policy details updated through endorsement.";
  const { error: endorsementError } = await supabase.from("policy_endorsements").insert({
    id: endorsementId,
    tenant_id: session.tenantId,
    policy_id: context.policy.id,
    endorsement_type: input.vehicle ? "vehicle_update" : input.driver ? "driver_update" : input.address ? "address_update" : "coverage_update",
    change_summary: changeSummary,
    previous_values: previousValues,
    new_values: newValues,
    premium_delta: premiumDelta,
    created_by: session.userId
  });

  if (endorsementError) {
    throw new Error(`Failed to record endorsement history: ${endorsementError.message}`);
  }

  let adjustmentInvoice = null;
  if (premiumDelta !== 0) {
    adjustmentInvoice = await generateAdjustmentInvoice(session, {
      policyId: context.policy.id,
      amountDue: premiumDelta,
      dueDate: new Date().toISOString().slice(0, 10),
      reason: premiumDelta > 0 ? "endorsement-debit" : "endorsement-credit",
      status: premiumDelta > 0 ? "issued" : "paid"
    });
  }

  await insertAuditLog(session, "policy.endorsed", context.policy.id, {
    endorsementId,
    premiumDelta,
    changeSummary,
    previousValues,
    newValues
  });

  return {
    id: updatedPolicy.id,
    policyNumber: updatedPolicy.policy_number,
    premiumAmount: Number(updatedPolicy.premium_amount),
    status: updatedPolicy.status,
    effectiveDate: updatedPolicy.effective_date,
    expirationDate: updatedPolicy.expiration_date,
    riskScore: updatedPolicy.risk_score,
    endorsementId,
    premiumDelta,
    adjustmentInvoice
  };
}

export async function renewPolicy(session: SessionContext, policyId: string, input: RenewalInput) {
  const supabase = createServerSupabaseClient();
  const context = await loadPolicyContext(policyId);

  if (!canRenewPolicy(context.policy.status, context.policy.expiration_date)) {
    throw new Error("Policy is not yet eligible for renewal.");
  }

  const { data: existingRenewal, error: existingRenewalError } = await supabase
    .from("policies")
    .select("id, policy_number")
    .eq("renewal_of_policy_id", policyId)
    .limit(1)
    .maybeSingle();

  if (existingRenewalError) {
    throw new Error(`Failed to validate renewal eligibility: ${existingRenewalError.message}`);
  }

  if (existingRenewal) {
    throw new Error(`Policy ${existingRenewal.policy_number} already exists as the renewal term.`);
  }

  const effectiveDate = input.effectiveDate ?? nextRenewalEffectiveDate(context.policy.expiration_date);
  const expirationDate = input.expirationDate ?? addYearsToIsoDate(effectiveDate, 1);
  validatePolicyDates(effectiveDate, expirationDate);

  const ratingInput = buildRatingInput({
    coverageType: context.coverage.coverage_type,
    vehicle: context.vehicle,
    driver: context.driver,
    address: context.policyholder
  });
  const premiumAmount = calculatePremium(ratingInput);
  const riskScore = calculateRiskScore(ratingInput);
  const policyNumber = buildPolicyNumber("IFA-RN");
  const agentId = context.policy.agent_id ?? (await resolveAgentId(session));

  const { data: newPolicy, error: insertError } = await supabase
    .from("policies")
    .insert({
      policy_number: policyNumber,
      tenant_id: context.policy.tenant_id,
      policyholder_id: context.policy.policyholder_id,
      vehicle_id: context.policy.vehicle_id,
      primary_driver_id: context.policy.primary_driver_id,
      coverage_id: context.policy.coverage_id,
      agent_id: agentId,
      premium_amount: premiumAmount,
      status: "renewed",
      effective_date: effectiveDate,
      expiration_date: expirationDate,
      risk_score: riskScore,
      renewal_of_policy_id: context.policy.id
    })
    .select("id, policy_number, premium_amount, status, effective_date, expiration_date, risk_score, renewal_of_policy_id")
    .single();

  if (insertError || !newPolicy) {
    throw new Error(`Failed to renew policy: ${insertError?.message ?? "unknown error"}`);
  }

  const invoice = await generateInvoice(session, {
    policyId: newPolicy.id,
    amountDue: Number(newPolicy.premium_amount),
    dueDate: newPolicy.effective_date
  });

  await insertAuditLog(session, "policy.renewed", context.policy.id, {
    renewalPolicyId: newPolicy.id,
    priorPolicyNumber: context.policy.policy_number,
    renewalPolicyNumber: newPolicy.policy_number,
    effectiveDate: newPolicy.effective_date,
    expirationDate: newPolicy.expiration_date
  });

  return {
    id: newPolicy.id,
    policyNumber: newPolicy.policy_number,
    premiumAmount: Number(newPolicy.premium_amount),
    status: newPolicy.status,
    effectiveDate: newPolicy.effective_date,
    expirationDate: newPolicy.expiration_date,
    riskScore: newPolicy.risk_score,
    renewalOfPolicyId: newPolicy.renewal_of_policy_id ?? undefined,
    invoice
  };
}

export async function getPolicyDetail(policyId: string) {
  const supabase = createServerSupabaseClient();
  const context = await loadPolicyContext(policyId);
  const [{ data: invoices, error: invoicesError }, { data: endorsements, error: endorsementsError }, { data: renewedPolicies, error: renewedPoliciesError }] = await Promise.all([
    supabase.from("invoices").select("id, invoice_number, amount_due, due_date, status, created_at").eq("policy_id", policyId).order("created_at", { ascending: false }),
    supabase.from("policy_endorsements").select("id, endorsement_type, change_summary, premium_delta, created_at").eq("policy_id", policyId).order("created_at", { ascending: false }),
    supabase.from("policies").select("id, policy_number, effective_date, expiration_date, created_at").eq("renewal_of_policy_id", policyId).order("created_at", { ascending: false })
  ]);

  if (invoicesError) {
    throw new Error(`Failed to load invoices: ${invoicesError.message}`);
  }

  if (endorsementsError) {
    throw new Error(`Failed to load endorsements: ${endorsementsError.message}`);
  }

  if (renewedPoliciesError) {
    throw new Error(`Failed to load renewal history: ${renewedPoliciesError.message}`);
  }

  return {
    id: context.policy.id,
    policyNumber: context.policy.policy_number,
    insuredName: context.customer.full_name,
    insuredEmail: context.customer.email,
    policyholderId: context.policy.policyholder_id,
    status: context.policy.status,
    operationalStatus: getOperationalPolicyState(context.policy.status, context.policy.expiration_date),
    statusLabel: getPolicyStatusLabel(context.policy.status, context.policy.expiration_date),
    effectiveDate: context.policy.effective_date,
    expirationDate: context.policy.expiration_date,
    premiumAmount: Number(context.policy.premium_amount),
    riskScore: context.policy.risk_score,
    createdAt: context.policy.created_at,
    renewalOfPolicyId: context.policy.renewal_of_policy_id ?? undefined,
    canRenew: canRenewPolicy(context.policy.status, context.policy.expiration_date),
    vehicle: {
      id: context.vehicle.id,
      vin: context.vehicle.vin,
      make: context.vehicle.make,
      model: context.vehicle.model,
      vehicleYear: context.vehicle.model_year,
      vehicleType: context.vehicle.vehicle_type
    },
    driver: {
      id: context.driver.id,
      fullName: context.driver.full_name,
      licenseNumber: context.driver.license_number,
      driverAge: context.driver.driver_age,
      accidentHistory: context.driver.accident_history,
      driverHistory: context.driver.driver_history
    },
    address: {
      addressLine1: context.policyholder.address_line_1,
      city: context.policyholder.city,
      state: context.policyholder.state,
      postalCode: context.policyholder.postal_code
    },
    coverage: {
      id: context.coverage.id,
      coverageType: context.coverage.coverage_type,
      bodilyInjuryLimit: Number(context.coverage.bodily_injury_limit),
      propertyDamageLimit: Number(context.coverage.property_damage_limit),
      deductible: Number(context.coverage.deductible)
    },
    invoices: (invoices ?? []).map((invoice) => ({
      id: invoice.id,
      invoiceNumber: invoice.invoice_number,
      amountDue: Number(invoice.amount_due),
      dueDate: invoice.due_date,
      status: invoice.status,
      createdAt: invoice.created_at
    })),
    endorsements: (endorsements ?? []).map((endorsement) => ({
      id: endorsement.id,
      endorsementType: endorsement.endorsement_type,
      changeSummary: endorsement.change_summary,
      premiumDelta: Number(endorsement.premium_delta),
      createdAt: endorsement.created_at
    })),
    renewals: (renewedPolicies ?? []).map((policy) => ({
      id: policy.id,
      policyNumber: policy.policy_number,
      effectiveDate: policy.effective_date,
      expirationDate: policy.expiration_date,
      createdAt: policy.created_at
    }))
  };
}

export async function getPolicyHistory(policyId: string): Promise<PolicyHistoryEntry[]> {
  const detail = await getPolicyDetail(policyId);
  const entries: PolicyHistoryEntry[] = [
    {
      id: `${detail.id}-created`,
      type: "created",
      title: "Policy Created",
      description: `${detail.policyNumber} was issued for ${detail.insuredName}.`,
      createdAt: detail.createdAt
    },
    ...detail.endorsements.map((endorsement) => ({
      id: endorsement.id,
      type: "endorsement" as const,
      title: "Policy Endorsed",
      description: endorsement.changeSummary,
      createdAt: endorsement.createdAt
    })),
    ...detail.renewals.map((renewal) => ({
      id: renewal.id,
      type: "renewal_out" as const,
      title: "Policy Renewed",
      description: `Renewal term ${renewal.policyNumber} created for ${renewal.effectiveDate} to ${renewal.expirationDate}.`,
      createdAt: renewal.createdAt
    }))
  ];

  if (detail.renewalOfPolicyId) {
    entries.push({
      id: `${detail.id}-renewal-in`,
      type: "renewal_in",
      title: "Renewal Policy",
      description: `This policy was created as the renewal term for ${detail.renewalOfPolicyId}.`,
      createdAt: detail.createdAt
    });
  }

  return entries.sort((left, right) => new Date(right.createdAt).valueOf() - new Date(left.createdAt).valueOf());
}

