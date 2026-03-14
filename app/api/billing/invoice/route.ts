import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { invoiceGenerationSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { generateInvoice } from "@/lib/billing/service";

export async function POST(request: Request) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "agent"]);

    const payload = await request.json();
    const parsed = validateRequest(invoiceGenerationSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid invoice generation payload.", 422, parsed.error);
    }

    return apiSuccess(await generateInvoice(session, parsed.data), { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to generate invoice.");
  }
}
