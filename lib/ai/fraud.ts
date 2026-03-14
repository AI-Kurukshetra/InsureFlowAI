export interface FraudInput {
  claimAmount: number;
  claimFrequency: number;
  policyAgeDays: number;
  driverHistory: "excellent" | "standard" | "high_risk";
  previousClaims: number;
}

export interface FraudResult {
  fraudScore: number;
  suspicious: boolean;
  triggers: string[];
}

export function scoreFraud(input: FraudInput): FraudResult {
  let fraudScore = 5;
  const triggers: string[] = [];

  if (input.claimAmount > 15000) {
    fraudScore += 22;
    triggers.push("High claim amount");
  }

  if (input.claimFrequency >= 2) {
    fraudScore += 18;
    triggers.push("Multiple recent claims");
  }

  if (input.policyAgeDays < 30) {
    fraudScore += 25;
    triggers.push("Very new policy");
  } else if (input.policyAgeDays < 90) {
    fraudScore += 12;
    triggers.push("Early policy claim");
  }

  if (input.driverHistory === "high_risk") {
    fraudScore += 18;
    triggers.push("High-risk driver history");
  } else if (input.driverHistory === "standard") {
    fraudScore += 8;
  }

  if (input.previousClaims >= 3) {
    fraudScore += 20;
    triggers.push("Repeated claim history");
  } else if (input.previousClaims > 0) {
    fraudScore += input.previousClaims * 7;
  }

  fraudScore = Math.min(100, fraudScore);

  return {
    fraudScore,
    suspicious: fraudScore > 70,
    triggers
  };
}
