import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { customerCreateSchema } from "@/lib/api/schemas";
import { validateRequest } from "@/lib/api/validation";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { createCustomer, listCustomers } from "@/lib/customers/service";

export async function GET() {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "agent"]);

    return apiSuccess({
      customers: await listCustomers()
    });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load customer data.");
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["agent"]);

    const payload = await request.json();
    const parsed = validateRequest(customerCreateSchema, payload);

    if (!parsed.ok) {
      return apiError("Invalid customer payload.", 422, parsed.error);
    }

    return apiSuccess(await createCustomer(session, parsed.data), { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to create customer.");
  }
}
