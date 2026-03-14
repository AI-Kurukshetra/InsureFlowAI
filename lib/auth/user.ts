import "server-only";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SessionContext, UserRole } from "@/types/domain";

type UserProfileRow = {
  id: string;
  tenant_id: string | null;
  organization_id: string | null;
  role: UserRole;
  email: string;
  mfa_enrolled: boolean;
};

export class AuthSessionError extends Error {
  status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthSessionError";
    this.status = status;
  }
}

export function isAuthSessionError(error: unknown): error is AuthSessionError {
  return error instanceof AuthSessionError;
}

async function loadSessionContext(): Promise<SessionContext | null> {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError) {
    const errorMessage = userError.message?.toLowerCase() ?? "";
    if (errorMessage.includes("auth session missing") || errorMessage.includes("session is missing")) {
      return null;
    }

    throw new AuthSessionError(userError.message, 401);
  }

  if (!user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("id, tenant_id, organization_id, role, email, mfa_enrolled")
    .eq("id", user.id)
    .maybeSingle<UserProfileRow>();

  if (profileError) {
    throw new AuthSessionError(`Failed to load user profile: ${profileError.message}`, 403);
  }

  if (!profile || !profile.tenant_id) {
    throw new AuthSessionError("User profile is missing tenant access.", 403);
  }

  return {
    userId: user.id,
    tenantId: profile.tenant_id,
    organizationId: profile.organization_id ?? undefined,
    role: profile.role,
    mfaVerified: profile.mfa_enrolled,
    email: profile.email || user.email || ""
  };
}

export async function getOptionalSessionContext() {
  return loadSessionContext();
}

export async function requirePageSessionContext() {
  const session = await loadSessionContext();

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function requireApiSessionContext() {
  const session = await loadSessionContext();

  if (!session) {
    throw new AuthSessionError("Authentication required.", 401);
  }

  return session;
}
