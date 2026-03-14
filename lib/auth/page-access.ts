import { UserRole } from "@/types/domain";

export const rolePageAccess: Record<UserRole, string[]> = {
  super_admin: ["/dashboard", "/policies", "/claims", "/agents", "/customers", "/billing", "/reports", "/settings"],
  carrier_admin: ["/dashboard", "/policies", "/claims", "/agents", "/customers", "/billing", "/reports", "/settings"],
  underwriter: ["/dashboard", "/policies", "/claims"],
  agent: ["/dashboard", "/policies", "/customers", "/claims", "/reports"],
  customer: ["/dashboard", "/policies", "/claims", "/billing", "/reports"],
  claims_adjuster: ["/dashboard", "/claims", "/policies", "/reports"]
};

export const roleNavAccess: Record<UserRole, string[]> = {
  super_admin: ["/dashboard", "/policies", "/claims", "/agents", "/customers", "/billing", "/reports", "/settings"],
  carrier_admin: ["/dashboard", "/policies", "/claims", "/agents", "/customers", "/billing", "/reports", "/settings"],
  underwriter: ["/dashboard", "/policies", "/claims"],
  agent: ["/dashboard", "/policies", "/customers", "/claims", "/reports"],
  customer: ["/dashboard", "/policies", "/claims", "/billing"],
  claims_adjuster: ["/dashboard", "/claims", "/policies", "/reports"]
};

export const navItems = [
  { href: "/dashboard", label: "Account Overview" },
  { href: "/policies", label: "Policy Portfolio" },
  { href: "/claims", label: "Claims Management" },
  { href: "/agents", label: "Agent Network" },
  { href: "/customers", label: "Policyholders" },
  { href: "/billing", label: "Billing Center" },
  { href: "/reports", label: "Business Intelligence" },
  { href: "/settings", label: "Security Center" }
] as const;

export function getAllowedPages(role: UserRole) {
  return rolePageAccess[role] ?? ["/dashboard"];
}

export function getVisibleNavPages(role: UserRole) {
  return roleNavAccess[role] ?? ["/dashboard"];
}

export function canAccessPage(role: UserRole, pathname: string) {
  return getAllowedPages(role).some((page) => pathname === page || pathname.startsWith(`${page}/`));
}

export function getDefaultPage(role: UserRole) {
  return getAllowedPages(role)[0] ?? "/dashboard";
}

