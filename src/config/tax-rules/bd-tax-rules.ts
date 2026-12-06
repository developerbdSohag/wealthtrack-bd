import type { TaxpayerCategory } from "@/services/bd-tax-preview";

export type AssessmentYearId = "2026-2027" | "2025-2026";
export type TaxRegionType = "metro_dhaka_ctg" | "other_city_corp" | "other_area";

export interface TaxSlabRule {
  limit: number | null; // null = remaining balance
  ratePct: number;
  label: string;
}

export interface TaxYearRuleConfig {
  assessmentYear: AssessmentYearId;
  incomeYearLabel: string;
  versionTag: string;
  legalBasis: string;
  thresholds: Record<TaxpayerCategory, number>;
  disabledDependentBonus: number;
  salaryExemption: {
    fraction: number;
    maxCap: number;
  };
  wppfExemptionCap: number;
  slabs: TaxSlabRule[];
  rebate: {
    taxableIncomePct: number;
    eligibleInvestmentPct: number;
    maxRebateCap: number;
    dpsAnnualCap: number;
    sanchayapatraCap: number;
  };
  minimumTax: {
    firstTimeFiler: number;
    byRegion: Record<TaxRegionType, number>;
  };
  sources: {
    nbrPortal: string;
    referenceSite: string;
  };
}

export const BD_TAX_RULES_BY_AY: Record<AssessmentYearId, TaxYearRuleConfig> = {
  "2026-2027": {
    assessmentYear: "2026-2027",
    incomeYearLabel: "FY 2025–26 (Jul 2025 – Jun 2026)",
    versionTag: "NBR-AY-2026-27-v1",
    legalBasis:
      "Income Tax Act, 2023 (as amended for AY 2026–27) & Bangladesh Labour Act, 2006 (PF/Gratuity/WPPF rules)",
    thresholds: {
      general: 4_00_000,
      woman_senior: 4_50_000,
      disabled_third_gender: 5_25_000,
      freedom_fighter: 5_50_000,
    },
    disabledDependentBonus: 50_000,
    salaryExemption: {
      fraction: 1 / 3,
      maxCap: 5_00_000,
    },
    wppfExemptionCap: 50_000,
    slabs: [
      { limit: 3_00_000, ratePct: 10, label: "First ৳3,00,000 above threshold" },
      { limit: 4_00_000, ratePct: 15, label: "Next ৳4,00,000" },
      { limit: 5_00_000, ratePct: 20, label: "Next ৳5,00,000" },
      { limit: 20_00_000, ratePct: 25, label: "Next ৳20,00,000" },
      { limit: null, ratePct: 30, label: "Remaining Taxable Balance" },
    ],
    rebate: {
      taxableIncomePct: 3,
      eligibleInvestmentPct: 10,
      maxRebateCap: 7_50_000,
      dpsAnnualCap: 1_20_000,
      sanchayapatraCap: 5_00_000,
    },
    minimumTax: {
      firstTimeFiler: 1_000,
      byRegion: {
        metro_dhaka_ctg: 5_000,
        other_city_corp: 5_000,
        other_area: 5_000,
      },
    },
    sources: {
      nbrPortal: "https://etaxnbr.gov.bd/",
      referenceSite: "https://bdtaxation.com/",
    },
  },
  "2025-2026": {
    assessmentYear: "2025-2026",
    incomeYearLabel: "FY 2024–25 (Jul 2024 – Jun 2025)",
    versionTag: "NBR-AY-2025-26-v1",
    legalBasis:
      "Income Tax Act, 2023 & Finance Act 2024 (AY 2025–26) + Bangladesh Labour Act, 2006",
    thresholds: {
      general: 3_50_000,
      woman_senior: 4_00_000,
      disabled_third_gender: 4_75_000,
      freedom_fighter: 5_00_000,
    },
    disabledDependentBonus: 50_000,
    salaryExemption: {
      fraction: 1 / 3,
      maxCap: 4_50_000,
    },
    wppfExemptionCap: 50_000,
    slabs: [
      { limit: 1_00_000, ratePct: 5, label: "First ৳1,00,000 above threshold" },
      { limit: 4_00_000, ratePct: 10, label: "Next ৳4,00,000" },
      { limit: 5_00_000, ratePct: 15, label: "Next ৳5,00,000" },
      { limit: 5_00_000, ratePct: 20, label: "Next ৳5,00,000" },
      { limit: 20_00_000, ratePct: 25, label: "Next ৳20,00,000" },
      { limit: null, ratePct: 30, label: "Remaining Taxable Balance" },
    ],
    rebate: {
      taxableIncomePct: 3,
      eligibleInvestmentPct: 15,
      maxRebateCap: 10_00_000,
      dpsAnnualCap: 1_20_000,
      sanchayapatraCap: 5_00_000,
    },
    minimumTax: {
      firstTimeFiler: 1_000,
      byRegion: {
        metro_dhaka_ctg: 5_000,
        other_city_corp: 4_000,
        other_area: 3_000,
      },
    },
    sources: {
      nbrPortal: "https://etaxnbr.gov.bd/",
      referenceSite: "https://bdtaxation.com/",
    },
  },
};
