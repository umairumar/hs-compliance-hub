export type PlanCode = "starter" | "growth" | "enterprise";

export type PlanDefinition = {
  code: PlanCode;
  name: string;
  description: string;
  priceMonthlyGbp: number;
  maxCentres: number | null;
  maxUsers: number | null;
  features: string[];
  highlighted?: boolean;
};

/** Display plans (DB subscription_plans is source of truth after sync). */
export const PLANS: PlanDefinition[] = [
  {
    code: "starter",
    name: "Starter",
    description: "Small groups moving off paper folders",
    priceMonthlyGbp: 49,
    maxCentres: 15,
    maxUsers: 5,
    features: [
      "Up to 15 centres",
      "Daily & weekly checks",
      "Concern logging",
      "Document storage",
      "5 team users",
      "Email support",
    ],
  },
  {
    code: "growth",
    name: "Growth",
    description: "Multi-region operators scaling compliance",
    priceMonthlyGbp: 129,
    maxCentres: 75,
    maxUsers: 25,
    highlighted: true,
    features: [
      "Up to 75 centres",
      "Urgent enforcement notices",
      "PDF & CSV reports",
      "Regional task assignment",
      "Bulk centre import",
      "25 team users",
      "Priority email support",
    ],
  },
  {
    code: "enterprise",
    name: "Enterprise",
    description: "UK-wide programmes & trustee oversight",
    priceMonthlyGbp: 249,
    maxCentres: null,
    maxUsers: null,
    features: [
      "Unlimited centres",
      "Trustee read-only governance",
      "Bulk user import",
      "All Growth features",
      "Unlimited users",
      "Dedicated onboarding",
      "Phone & email support",
    ],
  },
];

export function getPlan(code: string): PlanDefinition | undefined {
  return PLANS.find((p) => p.code === code);
}

