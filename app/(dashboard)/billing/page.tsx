import { BillingPageClient } from "@/components/billing/billing-page-client";
import { requirePageSessionContext } from "@/lib/auth/user";
import { getBilling } from "@/lib/supabase/queries";

export default async function BillingPage() {
  const [session, invoices] = await Promise.all([requirePageSessionContext(), getBilling()]);

  return <BillingPageClient canRecord={session.role === "customer"} invoices={invoices} />;
}
