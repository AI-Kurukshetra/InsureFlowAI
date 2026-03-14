import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { authRequestSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireApiSessionContext } from "@/lib/auth/user";
import { env } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type PasswordGrantResponse = {
  access_token?: string;
  refresh_token?: string;
  user?: {
    id?: string;
    email?: string;
  };
  msg?: string;
  error_description?: string;
  error?: string;
};

export async function GET() {
  try {
    const session = await requireApiSessionContext();

    return apiSuccess({
      auth: "supabase",
      session
    });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load authentication state.", 401);
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const parsed = validateRequest(authRequestSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid authentication payload.", 422, parsed.error);
    }

    const endpoint = new URL("/auth/v1/token?grant_type=password", env.NEXT_PUBLIC_SUPABASE_URL).toString();

    const upstreamResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        email: parsed.data.email,
        password: parsed.data.password
      }),
      cache: "no-store"
    });

    const bodyText = await upstreamResponse.text();
    const contentType = upstreamResponse.headers.get("content-type");

    let data: PasswordGrantResponse | null = null;

    try {
      data = bodyText ? (JSON.parse(bodyText) as PasswordGrantResponse) : null;
    } catch {
      return apiError(
        `Supabase Auth returned non-JSON response (status ${upstreamResponse.status}, content-type ${contentType ?? "unknown"}).`,
        502
      );
    }

    if (!upstreamResponse.ok) {
      const message =
        typeof data?.msg === "string"
          ? data.msg
          : typeof data?.error_description === "string"
            ? data.error_description
            : typeof data?.error === "string"
              ? data.error
              : "Authentication failed.";

      return apiError(message, upstreamResponse.status);
    }

    if (!data?.access_token || !data.refresh_token) {
      return apiError("Supabase Auth did not return a valid session.", 502);
    }

    const supabase = createServerSupabaseClient();
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token
    });

    if (sessionError) {
      return apiError(`Failed to persist session: ${sessionError.message}`, 401);
    }

    return apiSuccess(
      {
        user: data.user ?? null,
        session: true
      },
      { status: 200 }
    );
  } catch (error) {
    return toApiErrorResponse(error, "Authentication request failed.", 400);
  }
}

export async function DELETE() {
  try {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      return apiError(error.message, 400);
    }

    return apiSuccess({ signedOut: true });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to sign out.", 400);
  }
}
