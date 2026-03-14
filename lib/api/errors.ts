import { apiError } from "@/lib/api/response";
import { isAuthSessionError } from "@/lib/auth/user";

export function toApiErrorResponse(error: unknown, fallbackMessage: string, fallbackStatus = 400) {
  if (isAuthSessionError(error)) {
    return apiError(error.message, error.status);
  }

  if (error instanceof Error) {
    return apiError(error.message, fallbackStatus);
  }

  return apiError(fallbackMessage, fallbackStatus);
}
