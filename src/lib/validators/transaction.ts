import { z } from "zod";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/config/categories";

const baseTransactionFields = {
  type: z.enum(["income", "expense", "transfer"]),
  amount: z.coerce
    .number()
    .finite("Amount must be a valid number")
    .positive("Amount must be greater than 0")
    .max(1_00_00_00_000, "Amount exceeds maximum allowed limit"),
  date: z.string().min(1, "Date is required"),
  accountId: z.string().min(1, "Payment account is required"),
  toAccountId: z.string().optional().default(""),
  category: z.string().trim().max(80).optional().default(""),
  subcategory: z.string().trim().max(80).optional().default(""),
  description: z.string().trim().max(240).optional().default(""),
  isRecurring: z.boolean().default(false),
  recurringFrequency: z.enum(["weekly", "monthly", "yearly"]).optional(),
};

export const createTransactionSchema = z
  .object(baseTransactionFields)
  .superRefine((data, ctx) => {
    const parsedDate = new Date(data.date);
    if (Number.isNaN(parsedDate.getTime())) {
      ctx.addIssue({
        code: "custom",
        path: ["date"],
        message: "Enter a valid transaction date",
      });
    }

    if (data.type === "transfer") {
      if (!data.toAccountId) {
        ctx.addIssue({
          code: "custom",
          path: ["toAccountId"],
          message: "Select a destination account for transfer",
        });
      } else if (data.toAccountId === data.accountId) {
        ctx.addIssue({
          code: "custom",
          path: ["toAccountId"],
          message: "Source and destination accounts must be different",
        });
      }
    } else if (data.type === "income") {
      if (!INCOME_CATEGORIES.includes(data.category as (typeof INCOME_CATEGORIES)[number])) {
        ctx.addIssue({
          code: "custom",
          path: ["category"],
          message: "Select a valid income category",
        });
      }
    } else if (data.type === "expense") {
      if (!EXPENSE_CATEGORIES.includes(data.category as (typeof EXPENSE_CATEGORIES)[number])) {
        ctx.addIssue({
          code: "custom",
          path: ["category"],
          message: "Select a valid expense category",
        });
      }
    }

    if (data.isRecurring && !data.recurringFrequency) {
      ctx.addIssue({
        code: "custom",
        path: ["recurringFrequency"],
        message: "Select a recurring frequency",
      });
    }
  });

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
