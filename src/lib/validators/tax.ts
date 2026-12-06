import { z } from "zod";

const nonNegNum = z.coerce.number().finite().min(0).max(1_00_00_00_000).default(0);

export const taxProfileInputSchema = z.object({
  assessmentYear: z.enum(["2026-2027", "2025-2026"]).default("2026-2027"),
  taxpayerCategory: z
    .enum([
      "general",
      "woman_senior",
      "disabled_third_gender",
      "freedom_fighter",
    ])
    .default("general"),
  region: z
    .enum(["metro_dhaka_ctg", "other_city_corp", "other_area"])
    .default("metro_dhaka_ctg"),
  isFirstTimeFiler: z.boolean().default(false),
  hasDisabledDependent: z.boolean().default(false),
  salaryBreakdown: z.object({
    basicPay: nonNegNum,
    houseRentAllowance: nonNegNum,
    medicalAllowance: nonNegNum,
    conveyanceAllowance: nonNegNum,
    festivalBonus: nonNegNum,
    employerProvidentFund: nonNegNum,
    wppfReceived: nonNegNum,
    gratuityReceived: nonNegNum,
  }),
  otherIncome: z.object({
    rentalIncome: nonNegNum,
    businessOrFreelance: nonNegNum,
    investmentAndDividend: nonNegNum,
    otherTaxableIncome: nonNegNum,
  }),
  eligibleInvestments: z.object({
    dpsContribution: nonNegNum,
    sanchayapatraPurchase: nonNegNum,
    providentFundBoth: nonNegNum,
    lifeInsurancePremium: nonNegNum,
    stocksAndMutualFunds: nonNegNum,
  }),
  tdsAndAdvanceTax: nonNegNum,
  assetsStatement: z.object({
    cashAndBankDeposits: nonNegNum,
    investmentsAndSanchayapatra: nonNegNum,
    propertyAndGold: nonNegNum,
    totalLiabilities: nonNegNum,
  }),
  expenditureStatement: z.object({
    householdAndFood: nonNegNum,
    housingAndUtilities: nonNegNum,
    transportAndMedical: nonNegNum,
    educationAndPersonal: nonNegNum,
    taxAndLoanInterestPaid: nonNegNum,
  }),
});

export type TaxProfileInput = z.infer<typeof taxProfileInputSchema>;
