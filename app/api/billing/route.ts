import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { paymentSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { listInvoices, recordPayment } from "@/lib/billing/service";

export async function GET() {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "customer", "agent"]);

    return apiSuccess(await listInvoices());
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load invoices.");
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "customer"]);

    const payload = await request.json();
    const parsed = validateRequest(paymentSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid billing payload.", 422, parsed.error);
    }

    return apiSuccess(await recordPayment(session, parsed.data), { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to record payment.");
  }
}
