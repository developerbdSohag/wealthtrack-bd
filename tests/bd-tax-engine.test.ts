import { describe, expect, it } from "vitest";
import type { TaxProfileInput } from "@/lib/validators/tax";
import { computeBdTaxReturn } from "@/services/bd-tax-engine";

function makeBaseInput(
  overrides: Partial<TaxProfileInput> = {}
): TaxProfileInput {
  return {
    assessmentYear: "2026-2027",
    taxpayerCategory: "general",
    region: "metro_dhaka_ctg",
    isFirstTimeFiler: false,
    hasDisabledDependent: false,
    salaryBreakdown: {
      basicPay: 6_60_000,
      houseRentAllowance: 3_00_000,
      medicalAllowance: 1_20_000,
      conveyanceAllowance: 60_000,
      festivalBonus: 60_000,
      employerProvidentFund: 0,
      wppfReceived: 0,
      gratuityReceived: 0,
    },
    otherIncome: {
      rentalIncome: 0,
      businessOrFreelance: 0,
      investmentAndDividend: 0,
      otherTaxableIncome: 0,
    },
    eligibleInvestments: {
      dpsContribution: 1_50_000, // exceeds 1.2L DPS cap
      sanchayapatraPurchase: 0,
      providentFundBoth: 0,
      lifeInsurancePremium: 0,
      stocksAndMutualFunds: 1_00_000,
    },
    tdsAndAdvanceTax: 5_000,
    assetsStatement: {
      cashAndBankDeposits: 4_00_000,
      investmentsAndSanchayapatra: 6_00_000,
      propertyAndGold: 2_00_000,
      totalLiabilities: 1_00_000,
    },
    expenditureStatement: {
      householdAndFood: 3_00_000,
      housingAndUtilities: 2_40_000,
      transportAndMedical: 60_000,
      educationAndPersonal: 50_000,
      taxAndLoanInterestPaid: 10_000,
    },
    ...overrides,
  };
}

describe("Bangladesh Income Tax & Labour Act Engine", () => {
  it("computes AY 2026-27 salary exemption, DPS cap, and progressive slabs accurately", () => {
    const res = computeBdTaxReturn(makeBaseInput());

    // Gross salary = 12,00,000 -> 1/3rd exemption = 4,00,000 -> taxable = 8,00,000
    expect(res.labourActExemptions.salaryRuleExemption).toBe(4_00_000);
    expect(res.totalTaxableIncome).toBe(8_00_000);
    expect(res.taxFreeThreshold).toBe(4_00_000);

    // Above 4L threshold = 4L -> 3L @ 10% (30,000) + 1L @ 15% (15,000) = 45,000
    expect(res.grossTaxLiability).toBe(45_000);

    // DPS capped at 1,20,000 + Stocks 1,00,000 = 2,20,000 -> 10% = 22,000; 3% of 8L = 24,000
    expect(res.rebateAnalysis.cappedDps).toBe(1_20_000);
    expect(res.rebateAnalysis.allowableRebate).toBe(22_000);

    // Net tax = 45,000 - 22,000 = 23,000; minus 5,000 TDS = 18,000 payable
    expect(res.netTaxAfterRebate).toBe(23_000);
    expect(res.netPayableOrRefund).toBe(18_000);
    expect(res.statements.netWealthIT10B).toBe(11_00_000);
    expect(res.statements.totalExpenditureIT10BB).toBe(6_60_000);
  });

  it("applies Labour Act WPPF 50,000 exemption and disabled-dependent threshold bonus", () => {
    const input = makeBaseInput({
      taxpayerCategory: "woman_senior",
      hasDisabledDependent: true,
    });
    input.salaryBreakdown.wppfReceived = 70_000;

    const res = computeBdTaxReturn(input);
    expect(res.labourActExemptions.wppfExempt).toBe(50_000);
    expect(res.taxFreeThreshold).toBe(5_00_000); // 4.5L + 50k
  });

  it("applies minimum tax floor for first-time filers above threshold", () => {
    const input = makeBaseInput({
      isFirstTimeFiler: true,
      salaryBreakdown: {
        basicPay: 6_20_000,
        houseRentAllowance: 0,
        medicalAllowance: 0,
        conveyanceAllowance: 0,
        festivalBonus: 0,
        employerProvidentFund: 0,
        wppfReceived: 0,
        gratuityReceived: 0,
      },
      eligibleInvestments: {
        dpsContribution: 1_20_000,
        sanchayapatraPurchase: 2_00_000,
        providentFundBoth: 0,
        lifeInsurancePremium: 0,
        stocksAndMutualFunds: 0,
      },
      tdsAndAdvanceTax: 0,
    });

    const res = computeBdTaxReturn(input);
    expect(res.totalTaxableIncome).toBe(4_13_333);
    expect(res.minimumTaxApplied).toBe(true);
    expect(res.netTaxAfterRebate).toBe(1_000);
  });
});
