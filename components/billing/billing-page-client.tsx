"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { currency, formatDate } from "@/lib/utils";

type BillingRow = {
  id: string;
  policyId: string;
  invoiceNumber: string;
  amountDue: number;
  dueDate: string;
  status: "draft" | "issued" | "partial" | "paid" | "failed" | "overdue";
  paidAmount: number;
  outstandingBalance: number;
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

function buildReference(invoiceId: string) {
  return `UI-${invoiceId.slice(0, 8)}-${Date.now().toString().slice(-6)}`;
}

function presentInvoiceStatus(status: BillingRow["status"]) {
  return status === "issued" ? "pending" : status.replaceAll("_", " ");
}

export function BillingPageClient({
  canRecord,
  invoices
}: {
  canRecord: boolean;
  invoices: BillingRow[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [invoiceId, setInvoiceId] = useState(invoices[0]?.id ?? "");
  const [amount, setAmount] = useState(invoices[0]?.outstandingBalance ? String(invoices[0].outstandingBalance) : "100");
  const [paymentMethod, setPaymentMethod] = useState<"credit_card" | "bank_transfer">("credit_card");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/billing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          invoiceId,
          amount: Number(amount),
          method: paymentMethod,
          reference: buildReference(invoiceId)
        })
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(extractErrorMessage(payload, "Failed to record payment."));
      }

      const status = (payload as { data?: { status?: string } }).data?.status;
      setSuccess(status ? `Payment recorded. Billing status is now ${status}.` : "Payment recorded.");
      setShowForm(false);
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to record payment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Billing Center</CardTitle>
          {canRecord && invoices.length > 0 ? (
            <Button onClick={() => setShowForm((value) => !value)} type="button">
              {showForm ? "Hide Form" : "Record Payment"}
            </Button>
          ) : null}
        </CardHeader>
        {showForm ? (
          <CardContent>
            <form className="grid gap-4 rounded-2xl border bg-secondary/20 p-4 md:grid-cols-2" onSubmit={handleSubmit}>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Invoice</span>
                <select
                  className="w-full rounded-xl border bg-background px-3 py-2"
                  onChange={(event) => {
                    const nextInvoiceId = event.target.value;
                    const invoice = invoices.find((item) => item.id === nextInvoiceId);
                    setInvoiceId(nextInvoiceId);
                    setAmount(invoice?.outstandingBalance ? String(invoice.outstandingBalance) : "100");
                  }}
                  required
                  value={invoiceId}
                >
                  {invoices.map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>
                      {invoice.invoiceNumber}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Payment Method</span>
                <select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setPaymentMethod(event.target.value as "credit_card" | "bank_transfer")} required value={paymentMethod}>
                  <option value="credit_card">credit_card</option>
                  <option value="bank_transfer">bank_transfer</option>
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Amount</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" min="1" onChange={(event) => setAmount(event.target.value)} required step="0.01" type="number" value={amount} />
              </label>
              <div className="md:col-span-2 flex items-center gap-3">
                <Button disabled={submitting} type="submit">
                  {submitting ? "Recording..." : "Submit Payment"}
                </Button>
                {success ? <p className="text-sm text-emerald-600">{success}</p> : null}
                {error ? <p className="text-sm text-red-600">{error}</p> : null}
              </div>
            </form>
          </CardContent>
        ) : null}
      </Card>
      <div className="space-y-4">
        {invoices.length === 0 ? <Card><CardContent className="p-6 text-sm text-muted-foreground">No billing items are currently available for this account.</CardContent></Card> : null}
        {invoices.map((invoice) => (
          <Card key={invoice.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{invoice.invoiceNumber}</CardTitle>
              <Badge variant={invoice.status === "paid" ? "success" : invoice.status === "partial" || invoice.status === "overdue" ? "warning" : invoice.status === "failed" ? "destructive" : "info"}>
                {presentInvoiceStatus(invoice.status)}
              </Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span>{currency(invoice.amountDue)}</span>
              <span>Paid {currency(invoice.paidAmount)}</span>
              <span>Balance {currency(invoice.outstandingBalance)}</span>
              <span>Due {formatDate(invoice.dueDate)}</span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

