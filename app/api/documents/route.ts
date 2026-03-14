import { apiError, apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { listDocuments, uploadDocument } from "@/lib/documents/service";

export async function GET(request: Request) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "claims_adjuster", "agent", "customer"]);

    const url = new URL(request.url);
    const policyId = url.searchParams.get("policyId") ?? undefined;
    const claimId = url.searchParams.get("claimId") ?? undefined;

    return apiSuccess(await listDocuments(session, { policyId, claimId }));
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load documents.");
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["agent", "customer"]);

    const formData = await request.formData();
    const policyId = formData.get("policyId");
    const claimId = formData.get("claimId");
    const documentType = formData.get("documentType");
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return apiError("Document file is required.", 422);
    }

    if (typeof documentType !== "string" || !documentType.trim()) {
      return apiError("Document type is required.", 422);
    }

    return apiSuccess(
      await uploadDocument(session, {
        policyId: typeof policyId === "string" ? policyId : undefined,
        claimId: typeof claimId === "string" ? claimId : undefined,
        documentType,
        file
      }),
      { status: 201 }
    );
  } catch (error) {
    return toApiErrorResponse(error, "Failed to upload document.");
  }
}

