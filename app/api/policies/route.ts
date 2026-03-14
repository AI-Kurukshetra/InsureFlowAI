import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { policyQuoteSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { createQuote, listPolicies } from "@/lib/policies/service";

export async function GET() {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "underwriter", "claims_adjuster", "agent", "customer"]);

    return apiSuccess(await listPolicies());
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load policies.");
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "underwriter", "agent"]);

    const payload = await request.json();
    const parsed = validateRequest(policyQuoteSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid policy request payload.", 422, parsed.error);
    }

    return apiSuccess(await createQuote(session, parsed.data), { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to process policy request.");
  }
}

