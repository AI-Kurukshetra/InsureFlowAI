export interface ClaimSummary {
  damageType: string;
  severity: "low" | "medium" | "high";
  possibleCause: string;
  recommendedAction: string;
}

export function summarizeClaim(description: string): ClaimSummary {
  const lower = description.toLowerCase();

  const damageType = lower.includes("glass")
    ? "glass damage"
    : lower.includes("rear") || lower.includes("bumper")
      ? "rear impact"
      : lower.includes("theft")
        ? "vehicle theft"
        : lower.includes("hail") || lower.includes("weather")
          ? "weather damage"
          : "general auto damage";

  const severity =
    lower.includes("total loss") || lower.includes("injury") || lower.includes("stolen")
      ? "high"
      : lower.includes("multiple") || lower.includes("tow") || lower.includes("airbag")
        ? "medium"
        : "low";

  const possibleCause = lower.includes("stoplight")
    ? "Traffic collision in congestion"
    : lower.includes("garage")
      ? "Potential theft or organized fraud scenario"
      : lower.includes("weather")
        ? "Weather-related event"
        : "Requires adjuster verification";

  const recommendedAction = severity === "high"
    ? "Escalate to adjuster immediately and validate supporting documents."
    : severity === "medium"
      ? "Request photos, police report if applicable, and review coverage terms."
      : "Collect evidence and route to fast-track review.";

  return {
    damageType,
    severity,
    possibleCause,
    recommendedAction
  };
}
