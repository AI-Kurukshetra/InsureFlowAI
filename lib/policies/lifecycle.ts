import { PolicyStatus } from "@/types/domain";

export type OperationalPolicyState = "draft" | "active" | "expired" | "cancelled";

const ACTIVE_STATUSES: PolicyStatus[] = ["issued", "endorsed", "renewed"];

export function isPolicyActive(status: PolicyStatus | string, expirationDate?: string) {
  if (status === "cancelled" || status === "expired" || status === "quote") {
    return false;
  }

  if (!ACTIVE_STATUSES.includes(status as PolicyStatus) && status !== "bound") {
    return false;
  }

  if (!expirationDate) {
    return true;
  }

  const endOfDay = new Date(expirationDate);
  endOfDay.setHours(23, 59, 59, 999);
  return endOfDay >= new Date();
}

export function isPolicyExpired(status: PolicyStatus | string, expirationDate: string) {
  if (status === "expired") {
    return true;
  }

  const endOfDay = new Date(expirationDate);
  endOfDay.setHours(23, 59, 59, 999);
  return endOfDay < new Date();
}

export function getOperationalPolicyState(status: PolicyStatus | string, expirationDate: string): OperationalPolicyState {
  if (status === "cancelled") {
    return "cancelled";
  }

  if (status === "quote") {
    return "draft";
  }

  if (isPolicyExpired(status, expirationDate)) {
    return "expired";
  }

  return "active";
}

export function getPolicyStatusLabel(status: PolicyStatus | string, expirationDate: string) {
  const operational = getOperationalPolicyState(status, expirationDate);

  if (operational === "active") {
    return "active";
  }

  return operational;
}

export function canRenewPolicy(status: PolicyStatus | string, expirationDate: string, daysThreshold = 60) {
  if (status === "cancelled" || status === "quote") {
    return false;
  }

  const expiration = new Date(expirationDate);
  const threshold = new Date();
  threshold.setDate(threshold.getDate() + daysThreshold);

  return expiration <= threshold;
}

