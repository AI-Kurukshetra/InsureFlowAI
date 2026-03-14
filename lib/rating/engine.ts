export interface RatingInput {
  coverageType?: "liability" | "collision" | "comprehensive" | "full";
  driverAge: number;
  vehicleType: "sedan" | "suv" | "truck" | "luxury" | "sports";
  vehicleYear: number;
  location: "urban" | "suburban" | "rural";
  accidentHistory: number;
  driverHistory: "excellent" | "standard" | "high_risk";
  baseRate?: number;
}

const vehicleRiskFactor = {
  sedan: 1,
  suv: 1.08,
  truck: 1.15,
  luxury: 1.35,
  sports: 1.42
};

const locationFactor = {
  urban: 1.25,
  suburban: 1.05,
  rural: 0.94
};

const coverageFactor = {
  liability: 0.85,
  collision: 1,
  comprehensive: 1.12,
  full: 1.24
};

const driverHistoryFactor = {
  excellent: 0.92,
  standard: 1,
  high_risk: 1.35
};

export function calculatePremium(input: RatingInput) {
  const baseRate = input.baseRate ?? 850;
  const ageFactor = input.driverAge < 25 ? 1.45 : input.driverAge > 70 ? 1.18 : 1;
  const vehicleAge = new Date().getFullYear() - input.vehicleYear;
  const vehicleYearFactor = vehicleAge <= 2 ? 1.1 : vehicleAge >= 10 ? 0.95 : 1;
  const claimFactor = 1 + input.accidentHistory * 0.12;

  const premium =
    baseRate *
    coverageFactor[input.coverageType ?? "collision"] *
    ageFactor *
    vehicleRiskFactor[input.vehicleType] *
    vehicleYearFactor *
    locationFactor[input.location] *
    claimFactor *
    driverHistoryFactor[input.driverHistory];

  return Math.round(premium);
}

export function calculateRiskScore(input: RatingInput) {
  let score = 20;
  score += input.driverAge < 25 ? 18 : 6;
  score += Math.min(20, input.accidentHistory * 7);
  score += input.driverHistory === "high_risk" ? 26 : input.driverHistory === "standard" ? 12 : 0;
  score += input.vehicleType === "sports" ? 14 : input.vehicleType === "luxury" ? 10 : 4;
  score += input.location === "urban" ? 10 : input.location === "suburban" ? 5 : 2;
  return Math.min(100, score);
}

export function validatePolicyDates(effectiveDate: string, expirationDate: string) {
  const effective = new Date(effectiveDate);
  const expiration = new Date(expirationDate);

  if (Number.isNaN(effective.valueOf()) || Number.isNaN(expiration.valueOf())) {
    throw new Error("Policy dates must be valid ISO strings.");
  }

  if (expiration <= effective) {
    throw new Error("Policy expiration must be later than the effective date.");
  }

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  effective.setHours(0, 0, 0, 0);

  if (effective < now) {
    throw new Error("Policy effective date cannot be in the past for a new policy.");
  }
}

