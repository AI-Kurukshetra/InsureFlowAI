import { apiSuccess } from "@/lib/api/response";
import { toApiErrorResponse } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/rbac";
import { requireApiSessionContext } from "@/lib/auth/user";
import { getDashboardData } from "@/lib/supabase/queries";

export async function GET() {
  try {
    const session = await requireApiSessionContext();
    requireRole(session, ["super_admin", "carrier_admin", "underwriter", "claims_adjuster"]);

    const dashboard = await getDashboardData();

    return apiSuccess({
      metrics: dashboard.metrics,
      claimsTrend: dashboard.trend,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    return toApiErrorResponse(error, "Failed to load reports.");
  }
}
