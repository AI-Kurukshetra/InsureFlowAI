"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type CustomerRow = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  customerNumber: string;
  dateOfBirth: string | null;
  address: string;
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

export function CustomersPageClient({ canCreate, customers }: { canCreate: boolean; customers: CustomerRow[] }) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("1990-01-01");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("TX");
  const [postalCode, setPostalCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [invitingCustomerId, setInvitingCustomerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          dateOfBirth,
          addressLine1,
          city,
          state,
          postalCode
        })
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(extractErrorMessage(payload, "Failed to add policyholder."));
      }

      const result = (payload as {
        data?: {
          customerNumber?: string;
          invite?: {
            email?: string;
          };
        };
      }).data;

      const customerNumber = result?.customerNumber;
      const inviteEmail = result?.invite?.email;
      setSuccess(
        inviteEmail
          ? `Policyholder ${customerNumber ?? ""} created. Access invitation sent to ${inviteEmail}.`
          : customerNumber
            ? `Policyholder ${customerNumber} created.`
            : "Policyholder created."
      );
      setShowForm(false);
      setFullName("");
      setEmail("");
      setPhone("");
      setDateOfBirth("1990-01-01");
      setAddressLine1("");
      setCity("");
      setState("TX");
      setPostalCode("");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to add policyholder.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendInvite(customer: CustomerRow) {
    setInvitingCustomerId(customer.id);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/customers/${customer.id}/invite`, {
        method: "POST"
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(extractErrorMessage(payload, "Failed to resend invitation."));
      }

      const result = (payload as {
        data?: {
          delivery?: "email" | "link";
          email?: string;
          actionLink?: string;
        };
      }).data;

      if (result?.delivery === "email") {
        setSuccess(`Access invitation resent to ${result.email}.`);
        return;
      }

      if (result?.delivery === "link" && result.actionLink) {
        await navigator.clipboard.writeText(result.actionLink);
        setSuccess(`Fresh access link copied for ${result.email}.`);
        return;
      }

      setSuccess(`Invitation refreshed for ${customer.email}.`);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to resend invitation.");
    } finally {
      setInvitingCustomerId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Policyholder Records</CardTitle>
          {canCreate ? (
            <Button onClick={() => setShowForm((value) => !value)} type="button">
              {showForm ? "Hide Form" : "Add Policyholder"}
            </Button>
          ) : null}
        </CardHeader>
        {showForm ? (
          <CardContent>
            <form className="grid gap-4 rounded-2xl border bg-secondary/20 p-4 md:grid-cols-2" onSubmit={handleSubmit}>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Full Name</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setFullName(event.target.value)} required value={fullName} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Email</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Phone</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setPhone(event.target.value)} required value={phone} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Date of Birth</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setDateOfBirth(event.target.value)} required type="date" value={dateOfBirth} />
              </label>
              <label className="space-y-2 text-sm md:col-span-2">
                <span className="font-medium">Address Line 1</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setAddressLine1(event.target.value)} required value={addressLine1} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">City</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setCity(event.target.value)} required value={city} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">State</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2 uppercase" maxLength={2} onChange={(event) => setState(event.target.value.toUpperCase())} required value={state} />
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium">Postal Code</span>
                <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setPostalCode(event.target.value)} required value={postalCode} />
              </label>
              <div className="md:col-span-2 flex items-center gap-3">
                <Button disabled={submitting} type="submit">
                  {submitting ? "Creating..." : "Create Policyholder"}
                </Button>
                {success ? <p className="text-sm text-emerald-600">{success}</p> : null}
                {error ? <p className="text-sm text-red-600">{error}</p> : null}
              </div>
            </form>
          </CardContent>
        ) : null}
      </Card>
      {success || error ? (
        <div className="rounded-2xl border bg-card px-4 py-3 text-sm">
          {success ? <p className="text-emerald-600">{success}</p> : null}
          {error ? <p className="text-red-600">{error}</p> : null}
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {customers.map((customer) => (
          <Card key={customer.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>{customer.fullName}</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">Policyholder #{customer.customerNumber}</p>
              </div>
              {canCreate ? (
                <Button disabled={invitingCustomerId === customer.id} onClick={() => handleResendInvite(customer)} size="sm" type="button" variant="outline">
                  {invitingCustomerId === customer.id ? "Sending..." : "Resend Access"}
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>{customer.email}</p>
              <p>{customer.phone}</p>
              <p>{customer.address}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

