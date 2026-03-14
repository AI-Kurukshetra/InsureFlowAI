import { AuthSessionError } from "@/lib/auth/user";
import { SessionContext, UserRole } from "@/types/domain";

const roleRank: Record<UserRole, number> = {
  super_admin: 6,
  carrier_admin: 5,
  underwriter: 4,
  claims_adjuster: 3,
  agent: 2,
  customer: 1
};

export function requireRole(session: SessionContext, allowed: UserRole[]) {
  if (!allowed.includes(session.role)) {
    throw new AuthSessionError(`Role ${session.role} is not authorized for this operation.`, 403);
  }

  return session;
}

export function hasRole(session: SessionContext, minimum: UserRole) {
  return roleRank[session.role] >= roleRank[minimum];
}

export const rolePermissions: Record<UserRole, string[]> = {
  super_admin: ["*"],
  carrier_admin: ["tenant.manage", "policy.manage", "claim.manage", "billing.manage", "report.read"],
  underwriter: ["policy.manage", "rating.manage", "claim.read", "customer.read"],
  claims_adjuster: ["claim.manage", "document.read", "document.manage", "payment.read"],
  agent: ["quote.create", "policy.read", "claim.read", "commission.read", "customer.read"],
  customer: ["policy.read.self", "claim.create.self", "claim.read.self", "invoice.read.self", "payment.create.self"]
};
