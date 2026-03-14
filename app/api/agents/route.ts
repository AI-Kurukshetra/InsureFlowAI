import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { agentApplicationSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { listPolicies } from "@/lib/policies/service";

export async function GET() {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "agent"]);

    return apiSuccess({
      policies: await listPolicies(),
      commissions: [
        { month: "January", amount: 18400 },
        { month: "February", amount: 20120 },
        { month: "March", amount: 22980 }
      ]
    });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load agent data.");
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "agent"]);

    const payload = await request.json();
    const parsed = validateRequest(agentApplicationSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid agent application payload.", 422, parsed.error);
    }

    return apiSuccess(
      {
        applicationId: crypto.randomUUID(),
        status: "submitted",
        ...parsed.data
      },
      { status: 201 }
    );
  } catch (error) {
    return toApiErrorResponse(error, "Failed to submit agent application.");
  }
}
