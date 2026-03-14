import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected ISO date in YYYY-MM-DD format.");

const vehicleInputSchema = z.object({
  vin: z.string().min(11),
  make: z.string().min(2),
  model: z.string().min(1),
  vehicleYear: z.number().int().min(1990).max(2035),
  vehicleType: z.enum(["sedan", "suv", "truck", "luxury", "sports"])
});

const driverInputSchema = z.object({
  fullName: z.string().min(2),
  licenseNumber: z.string().min(5),
  driverAge: z.number().int().min(16).max(100),
  accidentHistory: z.number().int().min(0).max(10),
  driverHistory: z.enum(["excellent", "standard", "high_risk"])
});

const addressInputSchema = z.object({
  addressLine1: z.string().min(5),
  city: z.string().min(2),
  state: z.string().length(2),
  postalCode: z.string().min(5).max(10)
});

export const authRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  mfaToken: z.string().optional()
});

export const policyQuoteSchema = z.object({
  policyholderId: z.string().uuid(),
  vehicleId: z.string().uuid().optional(),
  primaryDriverId: z.string().uuid().optional(),
  coverageId: z.string().uuid(),
  coverageType: z.enum(["liability", "collision", "comprehensive", "full"]),
  effectiveDate: isoDate,
  expirationDate: isoDate,
  driverAge: z.number().int().min(16).max(100),
  vehicleType: z.enum(["sedan", "suv", "truck", "luxury", "sports"]),
  vehicleYear: z.number().int().min(1990).max(2035),
  location: z.enum(["urban", "suburban", "rural"]),
  accidentHistory: z.number().int().min(0).max(10),
  driverHistory: z.enum(["excellent", "standard", "high_risk"]),
  baseRate: z.number().positive().optional(),
  vehicle: vehicleInputSchema.optional(),
  driver: driverInputSchema.optional()
});

export const policyEndorsementSchema = z
  .object({
    coverageType: z.enum(["liability", "collision", "comprehensive", "full"]).optional(),
    coverageId: z.string().uuid().optional(),
    vehicle: vehicleInputSchema.optional(),
    driver: driverInputSchema.optional(),
    address: addressInputSchema.optional(),
    changeSummary: z.string().min(5).max(500).optional()
  })
  .refine((value) => Boolean(value.coverageType || value.coverageId || value.vehicle || value.driver || value.address), {
    message: "Provide at least one endorsement change."
  });

export const policyRenewalSchema = z.object({
  effectiveDate: isoDate.optional(),
  expirationDate: isoDate.optional()
});

export const claimSubmissionSchema = z.object({
  policyId: z.string().uuid(),
  incidentDate: isoDate,
  claimType: z.enum(["collision", "injury", "theft", "glass", "weather"]),
  description: z.string().min(20),
  damageEstimate: z.number().positive(),
  previousClaims: z.number().int().min(0).max(20),
  driverHistory: z.enum(["excellent", "standard", "high_risk"]),
  claimFrequency: z.number().int().min(0).max(20)
});

export const claimStatusUpdateSchema = z.object({
  status: z.enum(["submitted", "documents_pending", "under_review", "suspicious", "approved", "rejected", "settled", "paid"])
});

export const paymentSchema = z.object({
  invoiceId: z.string().uuid(),
  amount: z.number().positive(),
  method: z.enum(["credit_card", "bank_transfer"]),
  reference: z.string().min(4)
});

export const invoiceGenerationSchema = z.object({
  policyId: z.string().uuid()
});

export const customerCreateSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(7),
  dateOfBirth: isoDate,
  addressLine1: z.string().min(5),
  city: z.string().min(2),
  state: z.string().length(2),
  postalCode: z.string().min(5).max(10)
});

export const agentApplicationSchema = z.object({
  customerId: z.string().uuid(),
  vehicleId: z.string().uuid(),
  requestedCoverage: z.enum(["liability", "collision", "comprehensive", "full"]),
  notes: z.string().max(1000).optional()
});

export const customerNotificationSchema = z.object({
  customerId: z.string().uuid(),
  channel: z.enum(["email", "sms", "in_app"]),
  message: z.string().min(5).max(500)
});

