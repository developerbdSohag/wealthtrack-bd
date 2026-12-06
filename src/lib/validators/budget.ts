import { z } from "zod";
import { EXPENSE_CATEGORIES } from "@/config/categories";

export const createBudgetSchema = z
  .object({
    period: z.enum(["monthly", "yearly"]).default("monthly"),
    year: z.coerce.number().int().min(2000).max(2100),
    month: z.coerce.number().int().min(0).max(12),
    category: z.enum(EXPENSE_CATEGORIES),
    limitAmount: z.coerce
      .number()
      .finite("Budget limit must be a valid number")
      .positive("Budget limit must be greater than 0")
      .max(1_00_00_00_000),
    alertThresholdPct: z.coerce.number().int().min(10).max(100).default(80),
    notes: z.string().trim().max(200).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.period === "monthly" && (data.month < 1 || data.month > 12)) {
      ctx.addIssue({
        code: "custom",
        path: ["month"],
        message: "Select a valid month (1-12) for monthly budgets.",
      });
    }
    if (data.period === "yearly" && data.month !== 0) {
      ctx.addIssue({
        code: "custom",
        path: ["month"],
        message: "Yearly budgets must use month=0.",
      });
    }
  });

export const updateBudgetSchema = z.object({
  limitAmount: z.coerce
    .number()
    .finite()
    .positive("Budget limit must be greater than 0")
    .max(1_00_00_00_000)
    .optional(),
  alertThresholdPct: z.coerce.number().int().min(10).max(100).optional(),
  notes: z.string().trim().max(200).optional(),
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
