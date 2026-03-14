import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCustomers } from "@/lib/supabase/queries";
import { SessionContext } from "@/types/domain";
import { env } from "@/lib/env";

function nextCustomerNumber(existingNumbers: string[]) {
  const prefix = existingNumbers[0]?.match(/^([A-Z]+)-CUS-/)?.[1] ?? "CUS";
  const maxSuffix = existingNumbers.reduce((max, value) => {
    const match = value.match(/(\d+)$/);
    return Math.max(max, match ? Number(match[1]) : 0);
  }, prefix === "APX" ? 2000 : 1000);

  return `${prefix}-CUS-${maxSuffix + 1}`;
}

function getInviteRedirectTo() {
  return `${env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/auth/set-password`;
}

export async function listCustomers() {
  return getCustomers();
}

export async function createCustomer(
  session: SessionContext,
  input: {
    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
  }
) {
  const supabase = createServerSupabaseClient();
  const adminSupabase = createAdminSupabaseClient();
  const { data: existingCustomers, error: existingCustomersError } = await supabase
    .from("customers")
    .select("customer_number")
    .eq("tenant_id", session.tenantId)
    .order("customer_number");

  if (existingCustomersError) {
    throw new Error(`Failed to load tenant customers: ${existingCustomersError.message}`);
  }

  const customerNumber = nextCustomerNumber((existingCustomers ?? []).map((customer) => customer.customer_number));
  const redirectTo = getInviteRedirectTo();

  const { data: inviteData, error: inviteError } = await adminSupabase.auth.admin.inviteUserByEmail(input.email, {
    redirectTo,
    data: {
      full_name: input.fullName
    }
  });

  if (inviteError || !inviteData.user) {
    throw new Error(`Failed to send customer invite: ${inviteError?.message ?? "unknown error"}`);
  }

  try {
    const { error: profileError } = await adminSupabase.from("user_profiles").insert({
      id: inviteData.user.id,
      tenant_id: session.tenantId,
      organization_id: session.organizationId ?? null,
      role: "customer",
      full_name: input.fullName,
      email: input.email,
      phone: input.phone,
      mfa_enrolled: false
    });

    if (profileError) {
      throw new Error(`Failed to create customer user profile: ${profileError.message}`);
    }

    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .insert({
        tenant_id: session.tenantId,
        user_id: inviteData.user.id,
        customer_number: customerNumber,
        full_name: input.fullName,
        email: input.email,
        phone: input.phone,
        date_of_birth: input.dateOfBirth
      })
      .select("id, customer_number, full_name, email, phone, date_of_birth")
      .single();

    if (customerError || !customer) {
      throw new Error(`Failed to create customer: ${customerError?.message ?? "unknown error"}`);
    }

    const { data: policyholder, error: policyholderError } = await supabase
      .from("policyholders")
      .insert({
        tenant_id: session.tenantId,
        customer_id: customer.id,
        address_line_1: input.addressLine1,
        city: input.city,
        state: input.state.toUpperCase(),
        postal_code: input.postalCode
      })
      .select("id, address_line_1, city, state, postal_code")
      .single();

    if (policyholderError || !policyholder) {
      throw new Error(`Failed to create policyholder: ${policyholderError?.message ?? "unknown error"}`);
    }

    return {
      id: customer.id,
      customerNumber: customer.customer_number,
      fullName: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      dateOfBirth: customer.date_of_birth,
      policyholderId: policyholder.id,
      address: `${policyholder.address_line_1}, ${policyholder.city}, ${policyholder.state} ${policyholder.postal_code}`,
      invite: {
        email: input.email,
        redirectTo,
        delivery: "email"
      }
    };
  } catch (error) {
    await adminSupabase.auth.admin.deleteUser(inviteData.user.id);
    throw error;
  }
}

export async function resendCustomerInvite(session: SessionContext, customerId: string) {
  const supabase = createServerSupabaseClient();
  const adminSupabase = createAdminSupabaseClient();
  const redirectTo = getInviteRedirectTo();

  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .select("id, email, full_name, user_id")
    .eq("id", customerId)
    .eq("tenant_id", session.tenantId)
    .single();

  if (customerError || !customer) {
    throw new Error(`Customer not found: ${customerError?.message ?? "unknown error"}`);
  }

  try {
    const { error: inviteError } = await adminSupabase.auth.admin.inviteUserByEmail(customer.email, {
      redirectTo,
      data: {
        full_name: customer.full_name
      }
    });

    if (!inviteError) {
      return {
        email: customer.email,
        redirectTo,
        delivery: "email" as const
      };
    }
  } catch {
    // Fall through to generated link mode.
  }

  const { data: generatedLink, error: generatedLinkError } = await adminSupabase.auth.admin.generateLink({
    type: "recovery",
    email: customer.email,
    options: {
      redirectTo
    }
  });

  if (generatedLinkError || !generatedLink.properties.action_link) {
    throw new Error(`Failed to generate invite link: ${generatedLinkError?.message ?? "unknown error"}`);
  }

  return {
    email: customer.email,
    redirectTo,
    delivery: "link" as const,
    actionLink: generatedLink.properties.action_link
  };
}
