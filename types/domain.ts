export type UserRole =
  | "super_admin"
  | "carrier_admin"
  | "underwriter"
  | "claims_adjuster"
  | "agent"
  | "customer";

export type PolicyStatus =
  | "quote"
  | "bound"
  | "issued"
  | "endorsed"
  | "renewed"
  | "cancelled"
  | "expired";

export type ClaimStatus =
  | "submitted"
  | "documents_pending"
  | "under_review"
  | "suspicious"
  | "approved"
  | "rejected"
  | "settled";

export type InvoiceStatus = "draft" | "issued" | "partial" | "paid" | "failed" | "overdue";
export type PaymentMethod = "credit_card" | "bank_transfer";

export interface SessionContext {
  userId: string;
  tenantId: string;
  organizationId?: string;
  role: UserRole;
  mfaVerified: boolean;
  email: string;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended";
}

export interface Policyholder {
  id: string;
  tenantId: string;
  customerId: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
}

export interface Vehicle {
  id: string;
  tenantId: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  type: "sedan" | "suv" | "truck" | "luxury" | "sports";
}

export interface Driver {
  id: string;
  tenantId: string;
  fullName: string;
  age: number;
  licenseNumber: string;
  accidentHistory: number;
  driverHistory: "excellent" | "standard" | "high_risk";
}

export interface Coverage {
  id: string;
  tenantId: string;
  type: "liability" | "collision" | "comprehensive" | "full";
  bodilyInjuryLimit: number;
  propertyDamageLimit: number;
  deductible: number;
}

export interface Policy {
  id: string;
  policyNumber: string;
  tenantId: string;
  policyholderId: string;
  vehicleId: string;
  primaryDriverId: string;
  coverageId: string;
  coverageType: Coverage["type"];
  premiumAmount: number;
  status: PolicyStatus;
  effectiveDate: string;
  expirationDate: string;
  riskScore: number;
  renewalOfPolicyId?: string;
}

export interface Claim {
  id: string;
  policyId: string;
  tenantId: string;
  customerId: string;
  incidentDate: string;
  claimType: "collision" | "injury" | "theft" | "glass" | "weather";
  description: string;
  damageEstimate: number;
  fraudScore: number;
  status: ClaimStatus;
}

export interface Invoice {
  id: string;
  policyId: string;
  tenantId: string;
  invoiceNumber: string;
  amountDue: number;
  dueDate: string;
  status: InvoiceStatus;
}

export interface Payment {
  id: string;
  invoiceId: string;
  tenantId: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  status: "pending" | "completed" | "failed";
}

export interface DashboardMetric {
  label: string;
  value: string;
  change: string;
  tone: "neutral" | "positive" | "warning";
}

export interface ClaimsTrendPoint {
  month: string;
  claims: number;
  policies: number;
  revenue: number;
}



