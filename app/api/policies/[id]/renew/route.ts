import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { policyRenewalSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { renewPolicy } from "@/lib/policies/service";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "agent"]);

    const payload = await request.json();
    const parsed = validateRequest(policyRenewalSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid renewal request payload.", 422, parsed.error);
    }

    return apiSuccess(await renewPolicy(session, params.id, parsed.data));
  } catch (error) {
    return toApiErrorResponse(error, "Failed to renew policy.");
  }
}

