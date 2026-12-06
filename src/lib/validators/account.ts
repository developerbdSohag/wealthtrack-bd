import { z } from "zod";

export const ACCOUNT_TYPE_VALUES = [
  "cash",
  "bank",
  "bkash",
  "nagad",
  "rocket",
  "mfs",
  "credit_card",
] as const;

export const createAccountSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Account name must be at least 2 characters")
    .max(80, "Account name must be under 80 characters"),
  type: z.enum(ACCOUNT_TYPE_VALUES),
  balance: z.coerce
    .number()
    .finite("Balance must be a valid number")
    .min(-1_00_00_00_000)
    .max(1_00_00_00_000)
    .default(0),
  currency: z.enum(["BDT", "USD"]).default("BDT"),
  institution: z.string().trim().max(80).optional().default(""),
  accountNumberMasked: z.string().trim().max(20).optional().default(""),
  creditLimit: z.coerce.number().min(0).max(1_00_00_00_000).optional(),
  includeInNetWorth: z.boolean().default(true),
  notes: z.string().trim().max(300).optional().default(""),
});

export const updateAccountSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  type: z.enum(ACCOUNT_TYPE_VALUES).optional(),
  balance: z.coerce
    .number()
    .finite()
    .min(-1_00_00_00_000)
    .max(1_00_00_00_000)
    .optional(),
  currency: z.enum(["BDT", "USD"]).optional(),
  institution: z.string().trim().max(80).optional(),
  accountNumberMasked: z.string().trim().max(20).optional(),
  creditLimit: z.coerce.number().min(0).max(1_00_00_00_000).nullable().optional(),
  includeInNetWorth: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  notes: z.string().trim().max(300).optional(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
