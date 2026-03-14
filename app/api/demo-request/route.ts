import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";

const demoRequestSchema = z.object({
  fullName: z.string().min(2).max(120),
  workEmail: z.string().email(),
  company: z.string().min(2).max(120),
  role: z.string().min(2).max(80),
  teamSize: z.string().min(1).max(40),
  timeline: z.string().min(1).max(80),
  notes: z.string().min(10).max(1000)
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = demoRequestSchema.safeParse(body);

    if (!parsed.success) {
      return apiError("Invalid demo request payload.", 422, parsed.error.flatten());
    }

    return apiSuccess(
      {
        submitted: true,
        message: "Demo request received. Our team will contact you shortly."
      },
      { status: 201 }
    );
  } catch {
    return apiError("Unable to process demo request right now.", 500);
  }
}
