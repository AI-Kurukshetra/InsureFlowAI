import { apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { getDashboardData } from "@/lib/supabase/queries";

export async function GET() {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin"]);

    const dashboard = await getDashboardData();

    return apiSuccess({
      metrics: dashboard.metrics,
      totals: {
        policies: Number(dashboard.metrics[0]?.value ?? 0),
        claims: Number(dashboard.metrics[1]?.value ?? 0),
        suspiciousClaims: Number(dashboard.metrics[3]?.value ?? 0),
        revenue: dashboard.metrics[2]?.value ?? "$0"
      },
      suspiciousClaims: dashboard.suspiciousClaims
    });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load admin metrics.");
  }
}
