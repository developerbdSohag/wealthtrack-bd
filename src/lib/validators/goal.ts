import { z } from "zod";

export const GOAL_CATEGORY_VALUES = [
  "one_crore",
  "emergency",
  "retirement",
  "house",
  "education",
  "debt_payoff",
  "custom",
] as const;

export const createGoalSchema = z.object({
  title: z.string().trim().min(2, "Goal title is required").max(100),
  category: z.enum(GOAL_CATEGORY_VALUES),
  targetAmount: z.coerce
    .number()
    .finite()
    .positive("Target amount must be greater than 0")
    .max(10_00_00_00_000),
  currentAmount: z.coerce.number().finite().min(0).max(10_00_00_00_000).default(0),
  monthlyContribution: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  annualSipStepUpPct: z.coerce.number().finite().min(0).max(30).default(8),
  expectedReturnPct: z.coerce.number().finite().min(2).max(25).default(11),
  inflationPct: z.coerce.number().finite().min(0).max(15).default(6.5),
  durationYears: z.coerce.number().int().min(1).max(40).default(10),
  linkToNetWorth: z.boolean().default(false),
  notes: z.string().trim().max(300).optional().default(""),
});

export const updateGoalSchema = createGoalSchema.partial();

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
