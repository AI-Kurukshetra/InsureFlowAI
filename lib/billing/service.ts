import { InvoiceStatus, PaymentMethod, SessionContext } from "@/types/domain";
import { getBilling } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function buildInvoiceNumber(policyNumber: string, suffix?: string) {
  const base = policyNumber.includes("-PA-")
    ? policyNumber.replace("-PA-", "-INV-")
    : policyNumber.startsWith("IFA-QT-")
      ? policyNumber.replace("IFA-QT-", "IFA-INV-")
      : `${policyNumber}-INV`;

  return suffix ? `${base}-${suffix}` : base;
}

async function createInvoiceRecord(
  session: SessionContext,
  input: {
    policyId: string;
    amountDue?: number;
    dueDate?: string;
    status?: InvoiceStatus;
    suffix?: string;
    requireNoExisting?: boolean;
  }
) {
  const supabase = createServerSupabaseClient();
  const { data: policy, error: policyError } = await supabase
    .from("policies")
    .select("id, tenant_id, policy_number, premium_amount, effective_date")
    .eq("id", input.policyId)
    .single();

  if (policyError || !policy) {
    throw new Error("Policy not found.");
  }

  if (input.requireNoExisting) {
    const { data: existingInvoice, error: existingInvoiceError } = await supabase
      .from("invoices")
      .select("id, invoice_number")
      .eq("policy_id", input.policyId)
      .limit(1)
      .maybeSingle();

    if (existingInvoiceError) {
      throw new Error(`Failed to validate invoices: ${existingInvoiceError.message}`);
    }

    if (existingInvoice) {
      throw new Error(`Invoice ${existingInvoice.invoice_number} already exists for this policy.`);
    }
  }

  const invoiceId = crypto.randomUUID();
  const invoiceNumber = buildInvoiceNumber(policy.policy_number, input.suffix);
  const amountDue = input.amountDue ?? Number(policy.premium_amount);
  const dueDate = input.dueDate ?? policy.effective_date;
  const status = input.status ?? "issued";
  const { error: insertError } = await supabase.from("invoices").insert({
    id: invoiceId,
    tenant_id: session.tenantId,
    policy_id: policy.id,
    invoice_number: invoiceNumber,
    amount_due: amountDue,
    due_date: dueDate,
    status
  });

  if (insertError) {
    throw new Error(`Failed to generate invoice: ${insertError.message}`);
  }

  return {
    id: invoiceId,
    policyId: policy.id,
    invoiceNumber,
    amountDue,
    dueDate,
    status
  };
}

export async function listInvoices() {
  return getBilling();
}

export async function generateInvoice(
  session: SessionContext,
  input: { policyId: string; amountDue?: number; dueDate?: string; status?: InvoiceStatus }
) {
  return createInvoiceRecord(session, {
    ...input,
    requireNoExisting: true,
    status: input.status ?? "issued"
  });
}

export async function generateAdjustmentInvoice(
  session: SessionContext,
  input: { policyId: string; amountDue: number; dueDate: string; reason: string; status?: InvoiceStatus }
) {
  const suffix = `${input.reason.toUpperCase()}-${Date.now().toString().slice(-5)}`;
  return createInvoiceRecord(session, {
    policyId: input.policyId,
    amountDue: input.amountDue,
    dueDate: input.dueDate,
    suffix,
    status: input.status ?? "issued",
    requireNoExisting: false
  });
}

export function detectInvoiceStatus(amountDue: number, paidAmount: number, dueDate: string): InvoiceStatus {
  if (amountDue <= 0) {
    return "paid";
  }

  if (paidAmount <= 0) {
    return new Date(dueDate) < new Date() ? "overdue" : "issued";
  }

  if (paidAmount < amountDue) {
    return "partial";
  }

  return "paid";
}

export function validatePayment(amountDue: number, priorPaid: number, attemptAmount: number, reference: string, method: PaymentMethod) {
  if (attemptAmount <= 0) {
    throw new Error("Payment amount must be greater than zero.");
  }

  if (!reference.trim()) {
    throw new Error("Payment reference is required.");
  }

  if (!["credit_card", "bank_transfer"].includes(method)) {
    throw new Error("Unsupported payment method.");
  }

  if (priorPaid >= amountDue) {
    throw new Error("Duplicate payment attempt for a fully paid invoice.");
  }

  if (attemptAmount + priorPaid > amountDue) {
    throw new Error("Payment amount exceeds the outstanding invoice balance.");
  }
}

export async function recordPayment(session: SessionContext, input: { invoiceId: string; amount: number; method: PaymentMethod; reference: string }) {
  const supabase = createServerSupabaseClient();
  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("id, amount_due, due_date, status")
    .eq("id", input.invoiceId)
    .single();

  if (invoiceError || !invoice) {
    throw new Error("Invoice not found.");
  }

  const { data: payments, error: paymentsError } = await supabase
    .from("payments")
    .select("amount, payment_status")
    .eq("invoice_id", input.invoiceId);

  if (paymentsError) {
    throw new Error(`Failed to load invoice payments: ${paymentsError.message}`);
  }

  const priorPaid = (payments ?? [])
    .filter((payment) => payment.payment_status === "completed")
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  validatePayment(Number(invoice.amount_due), priorPaid, input.amount, input.reference, input.method);

  const { error: insertError } = await supabase.from("payments").insert({
    tenant_id: session.tenantId,
    invoice_id: input.invoiceId,
    amount: input.amount,
    payment_method: input.method,
    payment_reference: input.reference,
    payment_status: "completed"
  });

  if (insertError) {
    throw new Error(`Failed to record payment: ${insertError.message}`);
  }

  const paidAmount = priorPaid + input.amount;
  const nextStatus = detectInvoiceStatus(Number(invoice.amount_due), paidAmount, invoice.due_date);

  const { error: updateError } = await supabase.from("invoices").update({ status: nextStatus }).eq("id", input.invoiceId);

  if (updateError) {
    throw new Error(`Failed to update invoice status: ${updateError.message}`);
  }

  return {
    invoiceId: input.invoiceId,
    outstandingBalance: Math.max(0, Number(invoice.amount_due) - paidAmount),
    status: nextStatus
  };
}

