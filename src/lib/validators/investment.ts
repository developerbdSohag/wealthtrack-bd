import { z } from "zod";

export const INVESTMENT_TYPE_VALUES = [
  "dps",
  "fdr",
  "sanchayapatra",
  "mutual_fund",
  "sip",
  "stock",
  "bond",
  "gold",
  "other",
] as const;

export const createInvestmentSchema = z.object({
  assetType: z.enum(INVESTMENT_TYPE_VALUES),
  name: z.string().trim().min(2, "Investment name is required").max(100),
  symbol: z.string().trim().toUpperCase().max(30).optional().default(""),
  exchange: z.enum(["DSE", "CSE", "NONE"]).default("NONE"),
  institution: z.string().trim().max(80).optional().default(""),
  initialInvestment: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  monthlyContribution: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  purchaseDate: z.string().min(1, "Purchase date is required"),
  maturityDate: z.string().optional().default(""),
  interestRatePct: z.coerce.number().finite().min(0).max(100).optional(),
  units: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  avgBuyPrice: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  currentUnitPrice: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  currentValue: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  realizedPnl: z.coerce.number().finite().min(-1_00_00_00_000).max(1_00_00_00_000).default(0),
  dividendIncome: z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0),
  notes: z.string().trim().max(300).optional().default(""),
});

export const updateInvestmentSchema = createInvestmentSchema.partial();

export type CreateInvestmentInput = z.infer<typeof createInvestmentSchema>;
export type UpdateInvestmentInput = z.infer<typeof updateInvestmentSchema>;
