import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { claimStatusUpdateSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { updateClaimStatus } from "@/lib/claims/service";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["claims_adjuster"]);

    const payload = await request.json();
    const parsed = validateRequest(claimStatusUpdateSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid claim update payload.", 422, parsed.error);
    }

    const nextStatus = parsed.data.status === "paid" ? "settled" : parsed.data.status;

    return apiSuccess(await updateClaimStatus(session, params.id, nextStatus));
  } catch (error) {
    return toApiErrorResponse(error, "Failed to update claim.");
  }
}

