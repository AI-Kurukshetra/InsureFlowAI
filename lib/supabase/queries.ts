import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ClaimsTrendPoint, DashboardMetric, InvoiceStatus } from "@/types/domain";

type ClaimListRow = {
  claim_id: string;
  policy_id: string;
  incident_date: string;
  damage_estimate: number;
  fraud_score: number;
  status: string;
};

type DashboardClaimRow = ClaimListRow & {
  claim_type: string;
  description: string;
};

type PolicyListRow = {
  id: string;
  policy_number: string;
  policyholder_id: string;
  vehicle_id: string;
  premium_amount: number;
  status: string;
  effective_date: string;
  expiration_date: string;
  risk_score: number;
};

type VehicleRow = {
  id: string;
  make: string;
  model: string;
  model_year: number;
};

type PolicyholderRow = {
  id: string;
  customer_id: string;
};

type CustomerNameRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  customer_number: string;
  date_of_birth: string | null;
};

type PolicyPageRow = {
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

type AgentRow = {
  id: string;
  user_id: string;
  agency_name: string;
  commission_rate: number;
};

type UserProfileRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
};

type CustomerPageRow = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  customerNumber: string;
  dateOfBirth: string | null;
  address: string;
};

type InvoiceRow = {
  id: string;
  policy_id: string;
  invoice_number: string;
  amount_due: number;
  due_date: string;
  status: InvoiceStatus;
};

function assertNoError(
  error: { message?: string | null; details?: string | null; hint?: string | null; code?: string | null } | null,
  context: string
) {
  if (error) {    const message = [error.message, error.details, error.hint, error.code].filter(Boolean).join(" | ");
    throw new Error(`${context}: ${message || JSON.stringify(error)}`);
  }
}

function monthKey(value: string) {
  const date = new Date(value);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function buildRecentMonths() {
  const months: string[] = [];
  const now = new Date();

  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    months.push(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`);
  }

  return months;
}

export async function getDashboardData(): Promise<{
  metrics: DashboardMetric[];
  suspiciousClaims: DashboardClaimRow[];
  trend: ClaimsTrendPoint[];
}> {
  const supabase = createServerSupabaseClient();

  const [
    totalPoliciesResult,
    activeClaimsResult,
    suspiciousCountResult,
    suspiciousClaimsResult,
    paymentsResult,
    trendClaimsResult,
    trendPoliciesResult
  ] = await Promise.all([
    supabase.from("policies").select("id", { count: "exact", head: true }),
    supabase.from("claims").select("id", { count: "exact", head: true }).in("status", ["submitted", "documents_pending", "under_review", "suspicious"]),
    supabase.from("claims").select("id", { count: "exact", head: true }).gt("fraud_score", 70),
    supabase
      .from("claims")
      .select("id, policy_id, incident_date, damage_estimate, fraud_score, status, claim_type, description")
      .gt("fraud_score", 70)
      .order("incident_date", { ascending: false })
      .limit(5),
    supabase.from("payments").select("amount, created_at").eq("payment_status", "completed"),
    supabase.from("claims").select("incident_date"),
    supabase.from("policies").select("effective_date")
  ]);

  assertNoError(totalPoliciesResult.error, "Failed to load policy count");
  assertNoError(activeClaimsResult.error, "Failed to load active claim count");
  assertNoError(suspiciousCountResult.error, "Failed to load suspicious claim count");
  assertNoError(suspiciousClaimsResult.error, "Failed to load suspicious claims");
  assertNoError(paymentsResult.error, "Failed to load payment totals");
  assertNoError(trendClaimsResult.error, "Failed to load claim trend");
  assertNoError(trendPoliciesResult.error, "Failed to load policy trend");

  const totalRevenue = (paymentsResult.data ?? []).reduce((sum, payment) => sum + Number(payment.amount), 0);
  const recentMonths = buildRecentMonths();
  const trendMap = new Map<string, ClaimsTrendPoint>();

  for (const key of recentMonths) {
    const [year, month] = key.split("-").map(Number);
    trendMap.set(key, {
      month: new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-US", { month: "short" }),
      claims: 0,
      policies: 0,
      revenue: 0
    });
  }

  for (const claim of trendClaimsResult.data ?? []) {
    const key = monthKey(claim.incident_date);
    const bucket = trendMap.get(key);
    if (bucket) {
      bucket.claims += 1;
    }
  }

  for (const policy of trendPoliciesResult.data ?? []) {
    const key = monthKey(policy.effective_date);
    const bucket = trendMap.get(key);
    if (bucket) {
      bucket.policies += 1;
    }
  }

  for (const payment of paymentsResult.data ?? []) {
    const key = monthKey(payment.created_at);
    const bucket = trendMap.get(key);
    if (bucket) {
      bucket.revenue += Number(payment.amount);
    }
  }

  return {
    metrics: [
      {
        label: "Total Policies",
        value: String(totalPoliciesResult.count ?? 0),
        change: "live",
        tone: "positive"
      },
      {
        label: "Active Claims",
        value: String(activeClaimsResult.count ?? 0),
        change: "live",
        tone: "warning"
      },
      {
        label: "Revenue",
        value: `$${Math.round(totalRevenue).toLocaleString("en-US")}`,
        change: "paid",
        tone: "positive"
      },
      {
        label: "Fraud Alerts",
        value: String(suspiciousCountResult.count ?? 0),
        change: "score > 70",
        tone: "warning"
      }
    ],
    suspiciousClaims: (suspiciousClaimsResult.data ?? []).map((claim) => ({
      claim_id: claim.id,
      policy_id: claim.policy_id,
      incident_date: claim.incident_date,
      damage_estimate: Number(claim.damage_estimate),
      fraud_score: claim.fraud_score,
      status: claim.status,
      claim_type: claim.claim_type,
      description: claim.description
    })),
    trend: recentMonths
      .map((key) => trendMap.get(key))
      .filter((value): value is ClaimsTrendPoint => Boolean(value))
  };
}

export async function getClaims(): Promise<ClaimListRow[]> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("claims")
    .select("id, policy_id, incident_date, damage_estimate, fraud_score, status")
    .order("incident_date", { ascending: false });

  assertNoError(error, "Failed to load claims");

  return (data ?? []).map((claim) => ({
    claim_id: claim.id,
    policy_id: claim.policy_id,
    incident_date: claim.incident_date,
    damage_estimate: Number(claim.damage_estimate),
    fraud_score: claim.fraud_score,
    status: claim.status
  }));
}

export async function getPolicies(): Promise<PolicyPageRow[]> {
  const supabase = createServerSupabaseClient();
  const { data: policies, error: policiesError } = await supabase
    .from("policies")
    .select("id, policy_number, policyholder_id, vehicle_id, premium_amount, status, effective_date, expiration_date, risk_score")
    .order("effective_date", { ascending: false });

  assertNoError(policiesError, "Failed to load policies");

  const policyholderIds = [...new Set((policies ?? []).map((policy) => policy.policyholder_id))];
  const vehicleIds = [...new Set((policies ?? []).map((policy) => policy.vehicle_id))];
  const emptyId = "00000000-0000-0000-0000-000000000000";

  const [{ data: policyholders, error: policyholdersError }, { data: vehicles, error: vehiclesError }, { data: invoices, error: invoicesError }] = await Promise.all([
    supabase.from("policyholders").select("id, customer_id").in("id", policyholderIds.length ? policyholderIds : [emptyId]),
    supabase.from("vehicles").select("id, make, model, model_year").in("id", vehicleIds.length ? vehicleIds : [emptyId]),
    supabase.from("invoices").select("policy_id").in("policy_id", (policies ?? []).length ? (policies ?? []).map((policy) => policy.id) : [emptyId])
  ]);

  assertNoError(policyholdersError, "Failed to load policyholders");
  assertNoError(vehiclesError, "Failed to load vehicles");
  assertNoError(invoicesError, "Failed to load invoices for policies");

  const customerIds = [...new Set((policyholders ?? []).map((policyholder) => policyholder.customer_id))];
  const { data: customers, error: customersError } = await supabase
    .from("customers")
    .select("id, full_name, email, phone, customer_number, date_of_birth")
    .in("id", customerIds.length ? customerIds : [emptyId]);

  assertNoError(customersError, "Failed to load customers");

  const policyholderMap = new Map((policyholders ?? []).map((policyholder: PolicyholderRow) => [policyholder.id, policyholder.customer_id]));
  const customerMap = new Map((customers ?? []).map((customer: CustomerNameRow) => [customer.id, customer.full_name]));
  const vehicleMap = new Map((vehicles ?? []).map((vehicle: VehicleRow) => [vehicle.id, `${vehicle.model_year} ${vehicle.make} ${vehicle.model}`]));
  const invoicedPolicyIds = new Set((invoices ?? []).map((invoice) => invoice.policy_id));

  return (policies ?? []).map((policy: PolicyListRow) => ({
    id: policy.id,
    policyNumber: policy.policy_number,
    insuredName: customerMap.get(policyholderMap.get(policy.policyholder_id) ?? "") ?? "Unknown insured",
    vehicleLabel: vehicleMap.get(policy.vehicle_id) ?? "Unknown vehicle",
    premiumAmount: Number(policy.premium_amount),
    status: policy.status,
    effectiveDate: policy.effective_date,
    expirationDate: policy.expiration_date,
    riskScore: policy.risk_score,
    hasInvoice: invoicedPolicyIds.has(policy.id)
  }));
}

export async function getAgents() {
  const supabase = createServerSupabaseClient();
  const { data: agents, error: agentsError } = await supabase
    .from("agents")
    .select("id, user_id, agency_name, commission_rate")
    .order("agency_name");

  assertNoError(agentsError, "Failed to load agents");

  const userIds = [...new Set((agents ?? []).map((agent) => agent.user_id))];
  const agentIds = [...new Set((agents ?? []).map((agent) => agent.id))];
  const emptyId = "00000000-0000-0000-0000-000000000000";

  const [{ data: profiles, error: profilesError }, { data: commissions, error: commissionsError }] = await Promise.all([
    supabase.from("user_profiles").select("id, full_name, email, phone").in("id", userIds.length ? userIds : [emptyId]),
    supabase.from("commissions").select("agent_id, amount").in("agent_id", agentIds.length ? agentIds : [emptyId])
  ]);

  assertNoError(profilesError, "Failed to load agent profiles");
  assertNoError(commissionsError, "Failed to load commissions");

  const profileMap = new Map((profiles ?? []).map((profile: UserProfileRow) => [profile.id, profile]));
  const commissionTotals = new Map<string, number>();

  for (const commission of commissions ?? []) {
    commissionTotals.set(commission.agent_id, (commissionTotals.get(commission.agent_id) ?? 0) + Number(commission.amount));
  }

  return (agents ?? []).map((agent: AgentRow) => {
    const profile = profileMap.get(agent.user_id);
    return {
      id: agent.id,
      fullName: profile?.full_name ?? "Unknown agent",
      email: profile?.email ?? "Unknown email",
      phone: profile?.phone ?? "N/A",
      agencyName: agent.agency_name,
      commissionRate: Number(agent.commission_rate),
      totalCommission: commissionTotals.get(agent.id) ?? 0
    };
  });
}

export async function getCustomers(): Promise<CustomerPageRow[]> {
  const supabase = createServerSupabaseClient();
  const [{ data: customers, error: customersError }, { data: policyholders, error: policyholdersError }] = await Promise.all([
    supabase.from("customers").select("id, full_name, email, phone, customer_number, date_of_birth").order("full_name"),
    supabase.from("policyholders").select("customer_id, address_line_1, city, state, postal_code")
  ]);

  assertNoError(customersError, "Failed to load customers");
  assertNoError(policyholdersError, "Failed to load policyholder addresses");

  const addressMap = new Map(
    (policyholders ?? []).map((policyholder) => [
      policyholder.customer_id,
      `${policyholder.address_line_1}, ${policyholder.city}, ${policyholder.state} ${policyholder.postal_code}`
    ])
  );

  return (customers ?? []).map((customer: CustomerNameRow) => ({
    id: customer.id,
    fullName: customer.full_name,
    email: customer.email,
    phone: customer.phone ?? "N/A",
    customerNumber: customer.customer_number,
    dateOfBirth: customer.date_of_birth,
    address: addressMap.get(customer.id) ?? "Address unavailable"
  }));
}

export async function getBilling() {
  const supabase = createServerSupabaseClient();
  const [{ data: invoices, error: invoicesError }, { data: payments, error: paymentsError }] = await Promise.all([
    supabase.from("invoices").select("id, policy_id, invoice_number, amount_due, due_date, status").order("due_date", { ascending: false }),
    supabase.from("payments").select("invoice_id, amount, payment_status")
  ]);

  assertNoError(invoicesError, "Failed to load invoices");
  assertNoError(paymentsError, "Failed to load payments");

  const paymentTotals = new Map<string, number>();

  for (const payment of payments ?? []) {
    if (payment.payment_status === "completed") {
      paymentTotals.set(payment.invoice_id, (paymentTotals.get(payment.invoice_id) ?? 0) + Number(payment.amount));
    }
  }

  return (invoices ?? []).map((invoice: InvoiceRow) => {
    const paidAmount = paymentTotals.get(invoice.id) ?? 0;

    return {
      id: invoice.id,
      policyId: invoice.policy_id,
      invoiceNumber: invoice.invoice_number,
      amountDue: Number(invoice.amount_due),
      dueDate: invoice.due_date,
      status: invoice.status,
      paidAmount,
      outstandingBalance: Math.max(0, Number(invoice.amount_due) - paidAmount)
    };
  });
}


