import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { claimSubmissionSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { listClaims, submitClaim } from "@/lib/claims/service";

export async function GET() {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "claims_adjuster", "agent", "customer"]);

    return apiSuccess(await listClaims());
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load claims.");
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["customer"]);

    const payload = await request.json();
    const parsed = validateRequest(claimSubmissionSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid claim submission payload.", 422, parsed.error);
    }

    return apiSuccess(await submitClaim(session, parsed.data), { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to submit claim.");
  }
}
