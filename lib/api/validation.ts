import { z } from "zod";

export function validateRequest<T>(schema: z.ZodSchema<T>, payload: unknown) {
  const result = schema.safeParse(payload);

  if (!result.success) {
    return {
      ok: false as const,
      error: result.error.flatten()
    };
  }

  return {
    ok: true as const,
    data: result.data
  };
}
