import { z } from "zod";

export const LIABILITY_TYPE_VALUES = [
  "personal_loan",
  "home_loan",
  "car_loan",
  "credit_card",
  "informal_borrowed",
  "lent_to_others",
] as const;

export const createLiabilitySchema = z.object({
  type: z.enum(LIABILITY_TYPE_VALUES),
  title: z.string().trim().min(2, "Title is required").max(100),
  counterparty: z
    .string()
    .trim()
    .min(2, "Bank, lender, or person name is required")
    .max(100),
  principalAmount: z.coerce.number().finite().min(0).max(1_00_00_00_000),
  outstandingAmount: z.coerce.number().finite().min(0).max(1_00_00_00_000),
  interestRatePct: z.coerce.number().finite().min(0).max(60).default(0),
  emiAmount: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  tenureMonths: z.coerce.number().int().min(1).max(480).default(12),
  nextDueDate: z.string().optional().default(""),
  notes: z.string().trim().max(300).optional().default(""),
});

export const updateLiabilitySchema = z.object({
  title: z.string().trim().min(2).max(100).optional(),
  counterparty: z.string().trim().min(2).max(100).optional(),
  outstandingAmount: z.coerce.number().finite().min(0).max(1_00_00_00_000).optional(),
  interestRatePct: z.coerce.number().finite().min(0).max(60).optional(),
  emiAmount: z.coerce.number().finite().min(0).max(1_00_00_00_000).optional(),
  nextDueDate: z.string().nullable().optional(),
  status: z.enum(["active", "settled"]).optional(),
  paymentAmount: z.coerce.number().finite().positive().max(1_00_00_00_000).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const createAssetSchema = z.object({
  category: z.enum(["gold", "real_estate", "bank_deposit", "other"]),
  name: z.string().trim().min(2, "Asset name is required").max(100),
  currentValue: z.coerce.number().finite().min(0).max(1_00_00_00_000),
  purchaseValue: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  acquisitionDate: z.string().optional().default(""),
  notes: z.string().trim().max(300).optional().default(""),
});

export type CreateLiabilityInput = z.infer<typeof createLiabilitySchema>;
export type UpdateLiabilityInput = z.infer<typeof updateLiabilitySchema>;
export type CreateAssetInput = z.infer<typeof createAssetSchema>;
