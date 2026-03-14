import "server-only";

import { DashboardMetric, SessionContext } from "@/types/domain";
import { currency } from "@/lib/utils";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getBilling, getClaims, getDashboardData, getPolicies } from "@/lib/supabase/queries";

type ChartSeries = {
  key: string;
  label: string;
  colorClass: string;
  format?: "currency" | "percent" | "number";
};

type ChartPoint = {
  label: string;
  [key: string]: string | number;
};

type LinkCard = {
  href: string;
  title: string;
  description: string;
  eyebrow?: string;
};

type TableColumn = {
  key: string;
  label: string;
  format?: "currency" | "date" | "percent" | "number";
};

type TableRow = Record<string, string | number | null>;

type ActivityTable = {
  title: string;
  description: string;
  columns: TableColumn[];
  rows: TableRow[];
  emptyState: string;
};

type ReportSection = {
  id: string;
  title: string;
  description: string;
  dateField?: string;
  columns: TableColumn[];
  rows: TableRow[];
};

type ChartCard = {
  title: string;
  description: string;
  series: ChartSeries[];
  points: ChartPoint[];
};

export type DashboardExperience = {
  title: string;
  description: string;
  metrics: DashboardMetric[];
  charts: ChartCard[];
  quickLinks: LinkCard[];
  reportLinks: LinkCard[];
  tables: ActivityTable[];
};

export type ReportsExperience = {
  title: string;
  description: string;
  sections: ReportSection[];
};

type PaymentRow = {
  invoice_id: string;
  amount: number;
  payment_status: string;
  created_at: string;
};

type AgentIdentity = {
  id: string;
  agency_name: string;
};

const EMPTY_ID = "00000000-0000-0000-0000-000000000000";

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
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

function monthKey(value: string) {
  const date = new Date(value);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-US", { month: "short" });
}

function baseTone(value: number): DashboardMetric["tone"] {
  if (value > 0) {
    return "positive";
  }

  return "neutral";
}

function buildTrend(points: { date: string; count?: number; amount?: number }[], key: "count" | "amount") {
  const months = buildRecentMonths();
  const map = new Map(months.map((month) => [month, { label: monthLabel(month), value: 0 }]));

  for (const point of points) {
    const month = monthKey(point.date);
    const bucket = map.get(month);
    if (bucket) {
      bucket.value += Number(point[key] ?? 0);
    }
  }

  return months.map((month) => map.get(month)!);
}

async function getCompletedPaymentsRaw() {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("payments")
    .select("invoice_id, amount, payment_status, created_at")
    .eq("payment_status", "completed");

  if (error) {
    throw new Error(`Failed to load payments: ${error.message}`);
  }

  return (data ?? []) as PaymentRow[];
}

async function getAgentIdentity(userId: string) {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from("agents")
    .select("id, agency_name")
    .eq("user_id", userId)
    .maybeSingle<AgentIdentity>();

  if (error) {
    throw new Error(`Failed to load agent context: ${error.message}`);
  }

  return data;
}

function defaultQuickLinks(roleLabel: string): LinkCard[] {
  return [
    { href: "/dashboard", title: `${roleLabel} Dashboard`, description: "Return to the role-specific operating overview." }
  ];
}

async function getAdminDashboardExperience(): Promise<DashboardExperience> {
  const [policies, claims, billing, dashboardData, payments] = await Promise.all([
    getPolicies(),
    getClaims(),
    getBilling(),
    getDashboardData(),
    getCompletedPaymentsRaw()
  ]);

  const activePolicies = policies.filter((policy) => !["cancelled", "expired"].includes(policy.status));
  const policyTrend = buildTrend(activePolicies.map((policy) => ({ date: policy.effectiveDate, count: 1 })), "count");
  const claimTrend = buildTrend(claims.map((claim) => ({ date: claim.incident_date, count: 1 })), "count");
  const revenueTrend = buildTrend(payments.map((payment) => ({ date: payment.created_at, amount: Number(payment.amount) })), "amount");
  const totalPremium = sum(activePolicies.map((policy) => policy.premiumAmount));
  const totalPayments = sum(payments.map((payment) => Number(payment.amount)));

  return {
    title: "Admin Command Center",
    description: "Operational and business oversight for policies, claims, premium collections, and fraud escalation.",
    metrics: [
      { label: "Total Active Policies", value: String(activePolicies.length), change: "carrier portfolio", tone: baseTone(activePolicies.length) },
      { label: "Total Claims Submitted", value: String(claims.length), change: "all visible claims", tone: claims.length > 0 ? "warning" : "neutral" },
      { label: "Total Premium Revenue", value: currency(totalPremium), change: "written premium", tone: baseTone(totalPremium) },
      { label: "Total Payments Received", value: currency(totalPayments), change: "cash collected", tone: baseTone(totalPayments) },
      { label: "Fraud Flagged Claims", value: String(dashboardData.suspiciousClaims.length), change: "score > 70", tone: dashboardData.suspiciousClaims.length > 0 ? "warning" : "neutral" }
    ],
    charts: [
      {
        title: "Policies Created Over Time",
        description: "Monthly policy issuance volume across the tenant portfolio.",
        series: [{ key: "value", label: "Policies", colorClass: "bg-sky-500" }],
        points: policyTrend
      },
      {
        title: "Claims Volume Trend",
        description: "Monthly claim intake for the authenticated carrier tenant.",
        series: [{ key: "value", label: "Claims", colorClass: "bg-amber-500" }],
        points: claimTrend
      },
      {
        title: "Revenue Collected Over Time",
        description: "Completed payments posted over the last six months.",
        series: [{ key: "value", label: "Payments", colorClass: "bg-emerald-500", format: "currency" }],
        points: revenueTrend
      }
    ],
    quickLinks: [
      { href: "/policies", title: "Policy Portfolio", description: "Inspect active policies, vehicles, and issuance status.", eyebrow: "Operations" },
      { href: "/claims", title: "Claims Management", description: "Track claim intake, fraud alerts, and status changes.", eyebrow: "Claims" },
      { href: "/agents", title: "Agent Network", description: "Monitor producer performance and agency activity.", eyebrow: "Distribution" },
      { href: "/billing", title: "Billing Center", description: "Review invoices, balances, and payment collections.", eyebrow: "Finance" },
      { href: "/reports", title: "Business Intelligence", description: "Open policy, claims, and revenue reports.", eyebrow: "Analytics" }
    ],
    reportLinks: [
      { href: "/reports?report=policy-performance", title: "Policy Performance Report", description: "Review premium, risk, and status across the active book." },
      { href: "/reports?report=claims-activity", title: "Claims Activity Report", description: "Inspect submitted claims and loss severity trends." },
      { href: "/reports?report=revenue-collection", title: "Revenue Collection Report", description: "Export invoice and payment collection posture." }
    ],
    tables: [
      {
        title: "Fraud Review Queue",
        description: "Claims flagged by the fraud scoring model for additional review.",
        columns: [
          { key: "claimId", label: "Claim" },
          { key: "policyId", label: "Policy" },
          { key: "incidentDate", label: "Incident Date", format: "date" },
          { key: "fraudScore", label: "Fraud Score", format: "number" },
          { key: "damageEstimate", label: "Damage", format: "currency" }
        ],
        rows: dashboardData.suspiciousClaims.map((claim) => ({
          claimId: claim.claim_id.slice(0, 8),
          policyId: claim.policy_id,
          incidentDate: claim.incident_date,
          fraudScore: claim.fraud_score,
          damageEstimate: claim.damage_estimate
        })),
        emptyState: "No fraud-flagged claims are currently visible."
      }
    ]
  };
}

async function getCustomerDashboardExperience(): Promise<DashboardExperience> {
  const [policies, claims, billing] = await Promise.all([getPolicies(), getClaims(), getBilling()]);
  const activePolicies = policies.filter((policy) => !["cancelled", "expired"].includes(policy.status));
  const outstandingInvoices = billing.filter((invoice) => invoice.outstandingBalance > 0);
  const recentClaims = [...claims].slice(0, 5);
  const policyTrend = buildTrend(activePolicies.map((policy) => ({ date: policy.effectiveDate, count: 1 })), "count");
  const billingTrend = buildTrend(
    billing.filter((invoice) => invoice.paidAmount > 0).map((invoice) => ({ date: invoice.dueDate, amount: invoice.paidAmount })),
    "amount"
  );

  return {
    title: "Policyholder Account Overview",
    description: "Track active protection, premium due, and recent claims using your account-specific carrier data.",
    metrics: [
      { label: "Active Policies", value: String(activePolicies.length), change: "in force", tone: baseTone(activePolicies.length) },
      { label: "Outstanding Invoices", value: String(outstandingInvoices.length), change: currency(sum(outstandingInvoices.map((invoice) => invoice.outstandingBalance))), tone: outstandingInvoices.length > 0 ? "warning" : "positive" },
      { label: "Recent Claims", value: String(recentClaims.length), change: "current account activity", tone: recentClaims.length > 0 ? "warning" : "neutral" },
      { label: "Payments Received", value: currency(sum(billing.map((invoice) => invoice.paidAmount))), change: "billing history", tone: baseTone(sum(billing.map((invoice) => invoice.paidAmount))) }
    ],
    charts: [
      {
        title: "Policy Timeline",
        description: "Policy start dates visible on your account.",
        series: [{ key: "value", label: "Policies", colorClass: "bg-sky-500" }],
        points: policyTrend
      },
      {
        title: "Billing History",
        description: "Paid premium reflected against your visible invoices.",
        series: [{ key: "value", label: "Payments", colorClass: "bg-emerald-500", format: "currency" }],
        points: billingTrend
      }
    ],
    quickLinks: [
      { href: "/policies", title: "View Policy Details", description: "Inspect policy term, vehicle, and coverage status.", eyebrow: "Coverage" },
      { href: "/claims", title: "Submit Claim", description: "Open a new claim once all invoices are paid in full.", eyebrow: "Claims" },
      { href: "/billing", title: "Billing Center", description: "Pay invoices and review your billing history.", eyebrow: "Billing" }
    ],
    reportLinks: [
      { href: "/reports?report=policy-coverage-summary", title: "Policy Coverage Summary", description: "Export your active policy and vehicle summary." },
      { href: "/reports?report=billing-history", title: "Billing History Report", description: "Download invoice and payment activity." }
    ],
    tables: [
      {
        title: "Recent Claims",
        description: "Most recent claims associated with your visible policies.",
        columns: [
          { key: "claimId", label: "Claim" },
          { key: "policyId", label: "Policy" },
          { key: "incidentDate", label: "Incident Date", format: "date" },
          { key: "status", label: "Status" },
          { key: "damageEstimate", label: "Damage", format: "currency" }
        ],
        rows: recentClaims.map((claim) => ({
          claimId: claim.claim_id.slice(0, 8),
          policyId: claim.policy_id,
          incidentDate: claim.incident_date,
          status: claim.status,
          damageEstimate: claim.damage_estimate
        })),
        emptyState: "No claims are visible on this account."
      },
      {
        title: "Outstanding Billing Items",
        description: "Invoices that must be cleared before claim submission is available.",
        columns: [
          { key: "invoiceNumber", label: "Invoice" },
          { key: "dueDate", label: "Due Date", format: "date" },
          { key: "status", label: "Status" },
          { key: "outstandingBalance", label: "Outstanding", format: "currency" }
        ],
        rows: outstandingInvoices.map((invoice) => ({
          invoiceNumber: invoice.invoiceNumber,
          dueDate: invoice.dueDate,
          status: invoice.status === "issued" ? "pending" : invoice.status,
          outstandingBalance: invoice.outstandingBalance
        })),
        emptyState: "All visible invoices have been paid in full."
      }
    ]
  };
}

async function getAdjusterDashboardExperience(): Promise<DashboardExperience> {
  const [claims, policies] = await Promise.all([getClaims(), getPolicies()]);
  const reviewQueue = claims.filter((claim) => ["submitted", "suspicious", "documents_pending", "under_review"].includes(claim.status));
  const approvedClaims = claims.filter((claim) => ["approved", "settled"].includes(claim.status));
  const rejectedClaims = claims.filter((claim) => claim.status === "rejected");
  const claimsTrend = buildTrend(claims.map((claim) => ({ date: claim.incident_date, count: 1 })), "count");

  return {
    title: "Claims Operations Desk",
    description: "Prioritize the claims queue, watch fraud risk, and drive files to disposition with a focused adjuster view.",
    metrics: [
      { label: "Claims Awaiting Review", value: String(reviewQueue.length), change: "queue depth", tone: reviewQueue.length > 0 ? "warning" : "positive" },
      { label: "Claims Approved", value: String(approvedClaims.length), change: "approved and paid", tone: baseTone(approvedClaims.length) },
      { label: "Claims Rejected", value: String(rejectedClaims.length), change: "closed without payment", tone: rejectedClaims.length > 0 ? "warning" : "neutral" },
      { label: "Policies Referenced", value: String(new Set(claims.map((claim) => claim.policy_id)).size), change: "claim-linked coverage", tone: baseTone(claims.length) }
    ],
    charts: [
      {
        title: "Claims Processed Over Time",
        description: "All claims visible to the adjuster queue by incident month.",
        series: [{ key: "value", label: "Claims", colorClass: "bg-sky-500" }],
        points: claimsTrend
      },
      {
        title: "Approval vs Rejection Ratio",
        description: "Current claim disposition mix for the adjuster queue.",
        series: [
          { key: "approved", label: "Approved", colorClass: "bg-emerald-500" },
          { key: "rejected", label: "Rejected", colorClass: "bg-rose-500" }
        ],
        points: [{ label: "Disposition", approved: approvedClaims.length, rejected: rejectedClaims.length }]
      }
    ],
    quickLinks: [
      { href: "/claims", title: "Claims Queue", description: "Open the claim inventory requiring review and status decisions.", eyebrow: "Queue" },
      { href: "/claims", title: "Review Claims", description: "Update statuses, approve, reject, or mark paid claims.", eyebrow: "Processing" },
      { href: "/policies", title: "View Policies", description: "Validate policy term and linked evidence while reviewing claims.", eyebrow: "Coverage" },
      { href: "/reports", title: "Claims Reports", description: "Export processing, status, and fraud-risk reports.", eyebrow: "Analytics" }
    ],
    reportLinks: [
      { href: "/reports?report=claims-processing", title: "Claims Processing Report", description: "Export the review queue with severity and status detail." },
      { href: "/reports?report=claims-status", title: "Claims Status Report", description: "Summarize current claim status distribution." },
      { href: "/reports?report=fraud-risk", title: "Fraud Risk Report", description: "Focus on high-score claims requiring escalation." }
    ],
    tables: [
      {
        title: "Claims Queue",
        description: "Claims currently waiting on adjuster review.",
        columns: [
          { key: "claimId", label: "Claim" },
          { key: "policyId", label: "Policy" },
          { key: "incidentDate", label: "Incident Date", format: "date" },
          { key: "status", label: "Status" },
          { key: "fraudScore", label: "Fraud Score", format: "number" }
        ],
        rows: reviewQueue.slice(0, 8).map((claim) => ({
          claimId: claim.claim_id.slice(0, 8),
          policyId: claim.policy_id,
          incidentDate: claim.incident_date,
          status: claim.status,
          fraudScore: claim.fraud_score
        })),
        emptyState: "No claims are currently waiting for adjuster action."
      },
      {
        title: "Recent Policy References",
        description: "Policies most recently touched by claim operations.",
        columns: [
          { key: "policyNumber", label: "Policy" },
          { key: "policyholder", label: "Policyholder" },
          { key: "status", label: "Status" },
          { key: "effectiveDate", label: "Effective", format: "date" }
        ],
        rows: policies.slice(0, 6).map((policy) => ({
          policyNumber: policy.policyNumber,
          policyholder: policy.insuredName,
          status: policy.status,
          effectiveDate: policy.effectiveDate
        })),
        emptyState: "No policies are currently visible to this role."
      }
    ]
  };
}
async function getAgentDashboardExperience(session: SessionContext): Promise<DashboardExperience> {
  const supabase = createServerSupabaseClient();
  const agent = await getAgentIdentity(session.userId);

  if (!agent) {
    return {
      title: "Agent Production Desk",
      description: "No producer profile is linked to the authenticated user.",
      metrics: [],
      charts: [],
      quickLinks: defaultQuickLinks("Agent"),
      reportLinks: [],
      tables: []
    };
  }

  const { data: policiesData, error: policiesError } = await supabase
    .from("policies")
    .select("id, policy_number, policyholder_id, premium_amount, status, effective_date, agent_id")
    .eq("agent_id", agent.id)
    .order("effective_date", { ascending: false });

  if (policiesError) {
    throw new Error(`Failed to load agent policies: ${policiesError.message}`);
  }

  const policies = (policiesData ?? []) as Array<{
    id: string;
    policy_number: string;
    policyholder_id: string;
    premium_amount: number;
    status: string;
    effective_date: string;
  }>;
  const policyholderIds = [...new Set(policies.map((policy) => policy.policyholder_id))];
  const policyIds = policies.map((policy) => policy.id);

  const [{ data: policyholders, error: policyholdersError }, { data: claimsData, error: claimsError }] = await Promise.all([
    supabase.from("policyholders").select("id, customer_id").in("id", policyholderIds.length ? policyholderIds : [EMPTY_ID]),
    supabase.from("claims").select("id, policy_id, incident_date, damage_estimate, status").in("policy_id", policyIds.length ? policyIds : [EMPTY_ID])
  ]);

  if (policyholdersError) {
    throw new Error(`Failed to load policyholders: ${policyholdersError.message}`);
  }

  if (claimsError) {
    throw new Error(`Failed to load claims for agent portfolio: ${claimsError.message}`);
  }

  const customerIds = [...new Set((policyholders ?? []).map((item) => item.customer_id))];
  const { data: customersData, error: customersError } = await supabase
    .from("customers")
    .select("id, full_name, email")
    .in("id", customerIds.length ? customerIds : [EMPTY_ID]);

  if (customersError) {
    throw new Error(`Failed to load agent customers: ${customersError.message}`);
  }

  const policyholderToCustomer = new Map((policyholders ?? []).map((item) => [item.id, item.customer_id]));
  const customerMap = new Map((customersData ?? []).map((customer) => [customer.id, customer]));
  const policyTrend = buildTrend(policies.map((policy) => ({ date: policy.effective_date, count: 1 })), "count");
  const premiumTrend = buildTrend(policies.map((policy) => ({ date: policy.effective_date, amount: Number(policy.premium_amount) })), "amount");
  const claims = claimsData ?? [];

  return {
    title: "Agent Production Desk",
    description: `${agent.agency_name} policy portfolio, policyholder activity, and claims visibility for the current producer account.`,
    metrics: [
      { label: "Policies Sold", value: String(policies.length), change: "producer portfolio", tone: baseTone(policies.length) },
      { label: "Active Customers", value: String(customerIds.length), change: "linked policyholders", tone: baseTone(customerIds.length) },
      { label: "Premium Volume", value: currency(sum(policies.map((policy) => Number(policy.premium_amount)))), change: "written premium", tone: "positive" },
      { label: "Claims Filed", value: String(claims.length), change: "policies in portfolio", tone: claims.length > 0 ? "warning" : "neutral" }
    ],
    charts: [
      {
        title: "Policies Sold Per Month",
        description: "Monthly policy issuance tied to this agent record.",
        series: [{ key: "value", label: "Policies", colorClass: "bg-sky-500" }],
        points: policyTrend
      },
      {
        title: "Premium Volume Trend",
        description: "Monthly premium produced by this agent portfolio.",
        series: [{ key: "value", label: "Premium", colorClass: "bg-emerald-500", format: "currency" }],
        points: premiumTrend
      }
    ],
    quickLinks: [
      { href: "/customers", title: "Create Customer", description: "Onboard a policyholder and trigger the invite flow.", eyebrow: "Onboarding" },
      { href: "/policies", title: "Create Policy", description: "Issue new business and review invoice generation.", eyebrow: "Production" },
      { href: "/customers", title: "View Customer Portfolio", description: "Review policyholder records tied to your book of business.", eyebrow: "Portfolio" },
      { href: "/claims", title: "View Claims", description: "Track claim activity across your visible policies.", eyebrow: "Claims" },
      { href: "/reports", title: "Agent Reports", description: "Export portfolio, customer activity, and performance reports.", eyebrow: "Analytics" }
    ],
    reportLinks: [
      { href: "/reports?report=agent-policy-portfolio", title: "Agent Policy Portfolio Report", description: "Export policies linked to this producer account." },
      { href: "/reports?report=customer-activity", title: "Customer Activity Report", description: "Review policyholder counts and claim activity." },
      { href: "/reports?report=agent-performance", title: "Agent Performance Report", description: "Analyze monthly policy and premium production." }
    ],
    tables: [
      {
        title: "Recent Policies",
        description: "Latest issued policies within the current producer portfolio.",
        columns: [
          { key: "policyNumber", label: "Policy" },
          { key: "policyholder", label: "Policyholder" },
          { key: "status", label: "Status" },
          { key: "effectiveDate", label: "Effective", format: "date" },
          { key: "premiumAmount", label: "Premium", format: "currency" }
        ],
        rows: policies.slice(0, 6).map((policy) => ({
          policyNumber: policy.policy_number,
          policyholder: customerMap.get(policyholderToCustomer.get(policy.policyholder_id) ?? "")?.full_name ?? "Unknown policyholder",
          status: policy.status,
          effectiveDate: policy.effective_date,
          premiumAmount: Number(policy.premium_amount)
        })),
        emptyState: "No policies are currently assigned to this producer."
      },
      {
        title: "Claims Filed Against Agent Policies",
        description: "Claim activity associated with the visible producer portfolio.",
        columns: [
          { key: "claimId", label: "Claim" },
          { key: "policyId", label: "Policy" },
          { key: "incidentDate", label: "Incident Date", format: "date" },
          { key: "status", label: "Status" },
          { key: "damageEstimate", label: "Damage", format: "currency" }
        ],
        rows: claims.slice(0, 6).map((claim) => ({
          claimId: claim.id.slice(0, 8),
          policyId: claim.policy_id,
          incidentDate: claim.incident_date,
          status: claim.status,
          damageEstimate: Number(claim.damage_estimate)
        })),
        emptyState: "No claims have been filed against this portfolio."
      }
    ]
  };
}

export async function getDashboardExperience(session: SessionContext): Promise<DashboardExperience> {
  switch (session.role) {
    case "super_admin":
    case "carrier_admin":
      return getAdminDashboardExperience();
    case "agent":
      return getAgentDashboardExperience(session);
    case "customer":
      return getCustomerDashboardExperience();
    case "claims_adjuster":
      return getAdjusterDashboardExperience();
    default:
      return {
        title: "Account Overview",
        description: "No role-specific dashboard is configured for the current user.",
        metrics: [],
        charts: [],
        quickLinks: [],
        reportLinks: [],
        tables: []
      };
  }
}

async function getAdminReports(): Promise<ReportsExperience> {
  const [policies, claims, billing] = await Promise.all([getPolicies(), getClaims(), getBilling()]);

  return {
    title: "Business Intelligence",
    description: "Operational, claims, and premium collection reports for the current carrier tenant.",
    sections: [
      {
        id: "policy-performance",
        title: "Policy Performance Report",
        description: "Premium, status, and risk detail across the visible policy portfolio.",
        dateField: "effectiveDate",
        columns: [
          { key: "policyNumber", label: "Policy" },
          { key: "insuredName", label: "Policyholder" },
          { key: "status", label: "Status" },
          { key: "effectiveDate", label: "Effective", format: "date" },
          { key: "premiumAmount", label: "Premium", format: "currency" },
          { key: "riskScore", label: "Risk Score", format: "number" }
        ],
        rows: policies.map((policy) => ({
          policyNumber: policy.policyNumber,
          insuredName: policy.insuredName,
          status: policy.status,
          effectiveDate: policy.effectiveDate,
          premiumAmount: policy.premiumAmount,
          riskScore: policy.riskScore
        }))
      },
      {
        id: "claims-activity",
        title: "Claims Activity Report",
        description: "Claim severity, status, and fraud scoring across submitted losses.",
        dateField: "incidentDate",
        columns: [
          { key: "claimId", label: "Claim" },
          { key: "policyId", label: "Policy" },
          { key: "incidentDate", label: "Incident Date", format: "date" },
          { key: "status", label: "Status" },
          { key: "damageEstimate", label: "Damage", format: "currency" },
          { key: "fraudScore", label: "Fraud Score", format: "number" }
        ],
        rows: claims.map((claim) => ({
          claimId: claim.claim_id,
          policyId: claim.policy_id,
          incidentDate: claim.incident_date,
          status: claim.status,
          damageEstimate: claim.damage_estimate,
          fraudScore: claim.fraud_score
        }))
      },
      {
        id: "revenue-collection",
        title: "Revenue Collection Report",
        description: "Invoice status, paid premium, and outstanding balance positions.",
        dateField: "dueDate",
        columns: [
          { key: "invoiceNumber", label: "Invoice" },
          { key: "policyId", label: "Policy" },
          { key: "status", label: "Status" },
          { key: "dueDate", label: "Due Date", format: "date" },
          { key: "amountDue", label: "Amount Due", format: "currency" },
          { key: "paidAmount", label: "Paid", format: "currency" },
          { key: "outstandingBalance", label: "Outstanding", format: "currency" }
        ],
        rows: billing.map((invoice) => ({
          invoiceNumber: invoice.invoiceNumber,
          policyId: invoice.policyId,
          status: invoice.status,
          dueDate: invoice.dueDate,
          amountDue: invoice.amountDue,
          paidAmount: invoice.paidAmount,
          outstandingBalance: invoice.outstandingBalance
        }))
      }
    ]
  };
}
async function getAgentReports(session: SessionContext): Promise<ReportsExperience> {
  const supabase = createServerSupabaseClient();
  const agent = await getAgentIdentity(session.userId);

  if (!agent) {
    return {
      title: "Agent Reports",
      description: "No reporting data is available until this user is linked to an agent profile.",
      sections: []
    };
  }

  const { data: policiesData, error: policiesError } = await supabase
    .from("policies")
    .select("id, policy_number, policyholder_id, premium_amount, status, effective_date")
    .eq("agent_id", agent.id)
    .order("effective_date", { ascending: false });

  if (policiesError) {
    throw new Error(`Failed to load agent report data: ${policiesError.message}`);
  }

  const policies = policiesData ?? [];
  const policyholderIds = [...new Set(policies.map((policy) => policy.policyholder_id))];
  const policyIds = policies.map((policy) => policy.id);

  const [{ data: policyholders, error: policyholdersError }, { data: claimsData, error: claimsError }] = await Promise.all([
    supabase.from("policyholders").select("id, customer_id").in("id", policyholderIds.length ? policyholderIds : [EMPTY_ID]),
    supabase.from("claims").select("id, policy_id, incident_date, status, damage_estimate").in("policy_id", policyIds.length ? policyIds : [EMPTY_ID])
  ]);

  if (policyholdersError) {
    throw new Error(`Failed to load agent policyholders: ${policyholdersError.message}`);
  }

  if (claimsError) {
    throw new Error(`Failed to load agent claims: ${claimsError.message}`);
  }

  const customerIds = [...new Set((policyholders ?? []).map((item) => item.customer_id))];
  const { data: customersData, error: customersError } = await supabase
    .from("customers")
    .select("id, full_name, email")
    .in("id", customerIds.length ? customerIds : [EMPTY_ID]);

  if (customersError) {
    throw new Error(`Failed to load agent customers: ${customersError.message}`);
  }

  const policyholderToCustomer = new Map((policyholders ?? []).map((item) => [item.id, item.customer_id]));
  const customerMap = new Map((customersData ?? []).map((customer) => [customer.id, customer]));
  const policyCountByCustomer = new Map<string, number>();
  const claimCountByCustomer = new Map<string, number>();

  for (const policy of policies) {
    const customerId = policyholderToCustomer.get(policy.policyholder_id);
    if (customerId) {
      policyCountByCustomer.set(customerId, (policyCountByCustomer.get(customerId) ?? 0) + 1);
    }
  }

  for (const claim of claimsData ?? []) {
    const policy = policies.find((item) => item.id === claim.policy_id);
    const customerId = policy ? policyholderToCustomer.get(policy.policyholder_id) : undefined;
    if (customerId) {
      claimCountByCustomer.set(customerId, (claimCountByCustomer.get(customerId) ?? 0) + 1);
    }
  }

  const premiumTrend = buildTrend(policies.map((policy) => ({ date: policy.effective_date, amount: Number(policy.premium_amount) })), "amount");
  const countTrend = buildTrend(policies.map((policy) => ({ date: policy.effective_date, count: 1 })), "count");

  return {
    title: "Agent Reports",
    description: "Production, customer activity, and portfolio reporting for the current agent account.",
    sections: [
      {
        id: "agent-policy-portfolio",
        title: "Agent Policy Portfolio Report",
        description: "Policy-level detail for the visible producer portfolio.",
        dateField: "effectiveDate",
        columns: [
          { key: "policyNumber", label: "Policy" },
          { key: "policyholder", label: "Policyholder" },
          { key: "status", label: "Status" },
          { key: "effectiveDate", label: "Effective", format: "date" },
          { key: "premiumAmount", label: "Premium", format: "currency" }
        ],
        rows: policies.map((policy) => ({
          policyNumber: policy.policy_number,
          policyholder: customerMap.get(policyholderToCustomer.get(policy.policyholder_id) ?? "")?.full_name ?? "Unknown policyholder",
          status: policy.status,
          effectiveDate: policy.effective_date,
          premiumAmount: Number(policy.premium_amount)
        }))
      },
      {
        id: "customer-activity",
        title: "Customer Activity Report",
        description: "Policyholder-level policy and claim activity across the visible book of business.",
        columns: [
          { key: "fullName", label: "Policyholder" },
          { key: "email", label: "Email" },
          { key: "policies", label: "Policies", format: "number" },
          { key: "claims", label: "Claims", format: "number" }
        ],
        rows: [...customerMap.values()].map((customer) => ({
          fullName: customer.full_name,
          email: customer.email,
          policies: policyCountByCustomer.get(customer.id) ?? 0,
          claims: claimCountByCustomer.get(customer.id) ?? 0
        }))
      },
      {
        id: "agent-performance",
        title: "Agent Performance Report",
        description: "Monthly policy count and premium volume for the current agent.",
        columns: [
          { key: "month", label: "Month" },
          { key: "policies", label: "Policies", format: "number" },
          { key: "premium", label: "Premium", format: "currency" }
        ],
        rows: countTrend.map((point, index) => ({
          month: point.label,
          policies: point.value,
          premium: premiumTrend[index]?.value ?? 0
        }))
      }
    ]
  };
}

async function getCustomerReports(): Promise<ReportsExperience> {
  const [policies, billing] = await Promise.all([getPolicies(), getBilling()]);

  return {
    title: "Account Reports",
    description: "Coverage and billing exports for the authenticated policyholder.",
    sections: [
      {
        id: "policy-coverage-summary",
        title: "Policy Coverage Summary",
        description: "Policy status, vehicle, and term detail for visible policies.",
        dateField: "effectiveDate",
        columns: [
          { key: "policyNumber", label: "Policy" },
          { key: "vehicleLabel", label: "Vehicle" },
          { key: "status", label: "Status" },
          { key: "effectiveDate", label: "Effective", format: "date" },
          { key: "expirationDate", label: "Expiration", format: "date" },
          { key: "premiumAmount", label: "Premium", format: "currency" }
        ],
        rows: policies.map((policy) => ({
          policyNumber: policy.policyNumber,
          vehicleLabel: policy.vehicleLabel,
          status: policy.status,
          effectiveDate: policy.effectiveDate,
          expirationDate: policy.expirationDate,
          premiumAmount: policy.premiumAmount
        }))
      },
      {
        id: "billing-history",
        title: "Billing History Report",
        description: "Invoice, payment, and outstanding balance history for your account.",
        dateField: "dueDate",
        columns: [
          { key: "invoiceNumber", label: "Invoice" },
          { key: "status", label: "Status" },
          { key: "dueDate", label: "Due Date", format: "date" },
          { key: "amountDue", label: "Amount Due", format: "currency" },
          { key: "paidAmount", label: "Paid", format: "currency" },
          { key: "outstandingBalance", label: "Outstanding", format: "currency" }
        ],
        rows: billing.map((invoice) => ({
          invoiceNumber: invoice.invoiceNumber,
          status: invoice.status === "issued" ? "pending" : invoice.status,
          dueDate: invoice.dueDate,
          amountDue: invoice.amountDue,
          paidAmount: invoice.paidAmount,
          outstandingBalance: invoice.outstandingBalance
        }))
      }
    ]
  };
}

async function getAdjusterReports(): Promise<ReportsExperience> {
  const claims = await getClaims();
  const statusCounts = new Map<string, number>();

  for (const claim of claims) {
    statusCounts.set(claim.status, (statusCounts.get(claim.status) ?? 0) + 1);
  }

  return {
    title: "Claims Intelligence",
    description: "Operational reporting for the claims processing and fraud review queue.",
    sections: [
      {
        id: "claims-processing",
        title: "Claims Processing Report",
        description: "Claim severity and operational status across the visible claim inventory.",
        dateField: "incidentDate",
        columns: [
          { key: "claimId", label: "Claim" },
          { key: "policyId", label: "Policy" },
          { key: "incidentDate", label: "Incident Date", format: "date" },
          { key: "status", label: "Status" },
          { key: "damageEstimate", label: "Damage", format: "currency" }
        ],
        rows: claims.map((claim) => ({
          claimId: claim.claim_id,
          policyId: claim.policy_id,
          incidentDate: claim.incident_date,
          status: claim.status,
          damageEstimate: claim.damage_estimate
        }))
      },
      {
        id: "claims-status",
        title: "Claims Status Report",
        description: "Current status distribution for the visible claim inventory.",
        columns: [
          { key: "status", label: "Status" },
          { key: "count", label: "Count", format: "number" }
        ],
        rows: [...statusCounts.entries()].map(([status, count]) => ({ status, count }))
      },
      {
        id: "fraud-risk",
        title: "Fraud Risk Report",
        description: "Claims with elevated fraud scores that should remain in the escalation queue.",
        dateField: "incidentDate",
        columns: [
          { key: "claimId", label: "Claim" },
          { key: "policyId", label: "Policy" },
          { key: "incidentDate", label: "Incident Date", format: "date" },
          { key: "fraudScore", label: "Fraud Score", format: "number" },
          { key: "damageEstimate", label: "Damage", format: "currency" }
        ],
        rows: claims
          .filter((claim) => claim.fraud_score > 70)
          .map((claim) => ({
            claimId: claim.claim_id,
            policyId: claim.policy_id,
            incidentDate: claim.incident_date,
            fraudScore: claim.fraud_score,
            damageEstimate: claim.damage_estimate
          }))
      }
    ]
  };
}

export async function getReportsExperience(session: SessionContext): Promise<ReportsExperience> {
  switch (session.role) {
    case "super_admin":
    case "carrier_admin":
      return getAdminReports();
    case "agent":
      return getAgentReports(session);
    case "customer":
      return getCustomerReports();
    case "claims_adjuster":
      return getAdjusterReports();
    default:
      return {
        title: "Reports",
        description: "No report views are configured for the current role.",
        sections: []
      };
  }
}

