export type TaxpayerCategory =
  | "general"
  | "woman_senior"
  | "disabled_third_gender"
  | "freedom_fighter";

export interface BdTaxQuickInput {
  assessmentYear: "2026-2027";
  category: TaxpayerCategory;
  annualGrossSalary: number;
  otherTaxableIncome: number;
  eligibleInvestment: number;
  isFirstTimeFiler: boolean;
}

export interface BdTaxSlabBreakdown {
  label: string;
  ratePct: number;
  taxableSlice: number;
  taxAmount: number;
}

export interface BdTaxQuickResult {
  assessmentYear: string;
  taxFreeThreshold: number;
  salaryExemption: number;
  totalTaxableIncome: number;
  grossTax: number;
  investmentRebate: number;
  netTaxPayable: number;
  effectiveRatePct: number;
  minimumTaxApplied: boolean;
  slabs: BdTaxSlabBreakdown[];
}

const AY_2026_2027_THRESHOLDS: Record<TaxpayerCategory, number> = {
  general: 4_00_000,
  woman_senior: 4_50_000,
  disabled_third_gender: 5_25_000,
  freedom_fighter: 5_50_000,
};

const AY_2026_2027_SLABS = [
  { limit: 3_00_000, rate: 10, label: "Next ৳3,00,000" },
  { limit: 4_00_000, rate: 15, label: "Next ৳4,00,000" },
  { limit: 5_00_000, rate: 20, label: "Next ৳5,00,000" },
  { limit: 20_00_000, rate: 25, label: "Next ৳20,00,000" },
  { limit: Infinity, rate: 30, label: "Remaining Balance" },
] as const;

/**
 * Estimates Bangladesh individual income tax using versioned AY 2026-27 rules.
 * Always display alongside official NBR etaxnbr.gov.bd verification notice.
 */
export function estimateBdIncomeTax(input: BdTaxQuickInput): BdTaxQuickResult {
  const grossSalary = Math.max(0, input.annualGrossSalary);
  const otherIncome = Math.max(0, input.otherTaxableIncome);
  const eligibleInv = Math.max(0, input.eligibleInvestment);

  // Salary exemption: lower of 1/3rd of gross salary or BDT 5,00,000
  const salaryExemption = Math.round(Math.min(grossSalary / 3, 5_00_000));
  const taxableSalary = Math.max(0, grossSalary - salaryExemption);
  const totalTaxableIncome = Math.round(taxableSalary + otherIncome);

  const taxFreeThreshold = AY_2026_2027_THRESHOLDS[input.category];
  let remaining = Math.max(0, totalTaxableIncome - taxFreeThreshold);
  let grossTax = 0;

  const slabs: BdTaxSlabBreakdown[] = [
    {
      label: `First ৳${(taxFreeThreshold / 1_00_000).toFixed(2).replace(/\.00$/, "")}L (Threshold)`,
      ratePct: 0,
      taxableSlice: Math.min(totalTaxableIncome, taxFreeThreshold),
      taxAmount: 0,
    },
  ];

  for (const slab of AY_2026_2027_SLABS) {
    if (remaining <= 0) break;
    const slice = Math.min(remaining, slab.limit);
    const taxAmount = Math.round((slice * slab.rate) / 100);
    grossTax += taxAmount;
    remaining -= slice;
    slabs.push({
      label: slab.label,
      ratePct: slab.rate,
      taxableSlice: slice,
      taxAmount,
    });
  }

  // Section 78 rebate: lowest of 3% of taxable income, 10% of eligible investment, or ৳7,50,000
  const investmentRebate =
    totalTaxableIncome > taxFreeThreshold
      ? Math.round(
          Math.min(
            totalTaxableIncome * 0.03,
            eligibleInv * 0.1,
            7_50_000
          )
        )
      : 0;

  let netTaxPayable = Math.max(0, grossTax - investmentRebate);
  let minimumTaxApplied = false;

  if (totalTaxableIncome > taxFreeThreshold) {
    const minTax = input.isFirstTimeFiler ? 1_000 : 5_000;
    if (netTaxPayable < minTax) {
      netTaxPayable = minTax;
      minimumTaxApplied = true;
    }
  } else {
    netTaxPayable = 0;
  }

  const grossIncome = grossSalary + otherIncome;
  const effectiveRatePct =
    grossIncome > 0 ? Number(((netTaxPayable / grossIncome) * 100).toFixed(2)) : 0;

  return {
    assessmentYear: input.assessmentYear,
    taxFreeThreshold,
    salaryExemption,
    totalTaxableIncome,
    grossTax,
    investmentRebate,
    netTaxPayable,
    effectiveRatePct,
    minimumTaxApplied,
    slabs,
  };
}
