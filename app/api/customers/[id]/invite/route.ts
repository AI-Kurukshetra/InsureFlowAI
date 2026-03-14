import { apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { resendCustomerInvite } from "@/lib/customers/service";

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["agent"]);

    return apiSuccess(await resendCustomerInvite(session, params.id));
  } catch (error) {
    return toApiErrorResponse(error, "Failed to resend customer invite.");
  }
}
