import {
  BD_TAX_RULES_BY_AY,
  type AssessmentYearId,
} from "@/config/tax-rules/bd-tax-rules";
import type { TaxProfileInput } from "@/lib/validators/tax";
import type { BdTaxSlabBreakdown } from "@/services/bd-tax-preview";

export interface BdTaxComputationResult {
  assessmentYear: AssessmentYearId;
  ruleVersion: string;
  incomeYearLabel: string;
  legalBasis: string;
  grossSalaryTotal: number;
  labourActExemptions: {
    wppfExempt: number;
    gratuityExemptNote: string;
    salaryRuleExemption: number;
  };
  taxableSalary: number;
  totalOtherIncome: number;
  totalTaxableIncome: number;
  taxFreeThreshold: number;
  slabs: BdTaxSlabBreakdown[];
  grossTaxLiability: number;
  rebateAnalysis: {
    actualEligibleInvestment: number;
    cappedDps: number;
    cappedSanchayapatra: number;
    threePctTaxableCap: number;
    investmentPctCap: number;
    maxStatutoryCap: number;
    allowableRebate: number;
  };
  netTaxAfterRebate: number;
  minimumTaxApplied: boolean;
  minimumTaxFloor: number;
  tdsAndAdvanceTax: number;
  netPayableOrRefund: number;
  effectiveTaxRatePct: number;
  statements: {
    grossAssets: number;
    totalLiabilities: number;
    netWealthIT10B: number;
    totalExpenditureIT10BB: number;
  };
}

export function computeBdTaxReturn(
  input: TaxProfileInput
): BdTaxComputationResult {
  const rule = BD_TAX_RULES_BY_AY[input.assessmentYear];
  const s = input.salaryBreakdown;

  // Gross Employment Compensation (Income Tax Act + Labour Act PF/Bonus)
  const coreSalary =
    s.basicPay +
    s.houseRentAllowance +
    s.medicalAllowance +
    s.conveyanceAllowance +
    s.festivalBonus +
    s.employerProvidentFund;

  // WPPF under Labour Act 2006 is exempt up to BDT 50,000 per Income Tax Act Sixth Schedule
  const wppfExempt = Math.min(s.wppfReceived, rule.wppfExemptionCap);
  const taxableWppf = Math.max(0, s.wppfReceived - wppfExempt);

  // Gratuity from an approved fund under Labour Act rules is treated as exempt up to statutory limits;
  // include in gross display and note verification requirement.
  const grossSalaryForRule = coreSalary + taxableWppf;
  const salaryRuleExemption = Math.round(
    Math.min(
      grossSalaryForRule * rule.salaryExemption.fraction,
      rule.salaryExemption.maxCap
    )
  );
  const taxableSalary = Math.max(0, Math.round(grossSalaryForRule - salaryRuleExemption));

  const o = input.otherIncome;
  const totalOtherIncome = Math.round(
    o.rentalIncome +
      o.businessOrFreelance +
      o.investmentAndDividend +
      o.otherTaxableIncome
  );

  const totalTaxableIncome = taxableSalary + totalOtherIncome;

  const baseThreshold = rule.thresholds[input.taxpayerCategory];
  const taxFreeThreshold =
    baseThreshold +
    (input.hasDisabledDependent ? rule.disabledDependentBonus : 0);

  let remaining = Math.max(0, totalTaxableIncome - taxFreeThreshold);
  let grossTaxLiability = 0;

  const slabs: BdTaxSlabBreakdown[] = [
    {
      label: `Tax-Free Threshold (${
        input.hasDisabledDependent ? "incl. +৳50,000 dependent" : input.taxpayerCategory
      })`,
      ratePct: 0,
      taxableSlice: Math.min(totalTaxableIncome, taxFreeThreshold),
      taxAmount: 0,
    },
  ];

  for (const slab of rule.slabs) {
    if (remaining <= 0) break;
    const slice =
      slab.limit === null ? remaining : Math.min(remaining, slab.limit);
    const taxAmount = Math.round((slice * slab.ratePct) / 100);
    grossTaxLiability += taxAmount;
    remaining -= slice;
    slabs.push({
      label: slab.label,
      ratePct: slab.ratePct,
      taxableSlice: slice,
      taxAmount,
    });
  }

  // Section 78 Allowable Investment Rebate
  const inv = input.eligibleInvestments;
  const cappedDps = Math.min(inv.dpsContribution, rule.rebate.dpsAnnualCap);
  const cappedSanchayapatra = Math.min(
    inv.sanchayapatraPurchase,
    rule.rebate.sanchayapatraCap
  );
  const actualEligibleInvestment = Math.round(
    cappedDps +
      cappedSanchayapatra +
      inv.providentFundBoth +
      inv.lifeInsurancePremium +
      inv.stocksAndMutualFunds
  );

  const threePctTaxableCap = Math.round(
    (totalTaxableIncome * rule.rebate.taxableIncomePct) / 100
  );
  const investmentPctCap = Math.round(
    (actualEligibleInvestment * rule.rebate.eligibleInvestmentPct) / 100
  );
  const allowableRebate =
    totalTaxableIncome > taxFreeThreshold
      ? Math.min(
          threePctTaxableCap,
          investmentPctCap,
          rule.rebate.maxRebateCap,
          grossTaxLiability
        )
      : 0;

  let netTaxAfterRebate = Math.max(0, grossTaxLiability - allowableRebate);
  const minimumTaxFloor = input.isFirstTimeFiler
    ? rule.minimumTax.firstTimeFiler
    : rule.minimumTax.byRegion[input.region];

  let minimumTaxApplied = false;
  if (totalTaxableIncome > taxFreeThreshold) {
    if (netTaxAfterRebate < minimumTaxFloor) {
      netTaxAfterRebate = minimumTaxFloor;
      minimumTaxApplied = true;
    }
  } else {
    netTaxAfterRebate = 0;
  }

  const netPayableOrRefund = Math.round(
    netTaxAfterRebate - input.tdsAndAdvanceTax
  );

  const totalGrossIncome = coreSalary + s.wppfReceived + s.gratuityReceived + totalOtherIncome;
  const effectiveTaxRatePct =
    totalGrossIncome > 0
      ? Number(((netTaxAfterRebate / totalGrossIncome) * 100).toFixed(2))
      : 0;

  const grossAssets = Math.round(
    input.assetsStatement.cashAndBankDeposits +
      input.assetsStatement.investmentsAndSanchayapatra +
      input.assetsStatement.propertyAndGold
  );
  const totalLiabilities = Math.round(input.assetsStatement.totalLiabilities);
  const netWealthIT10B = grossAssets - totalLiabilities;

  const exp = input.expenditureStatement;
  const totalExpenditureIT10BB = Math.round(
    exp.householdAndFood +
      exp.housingAndUtilities +
      exp.transportAndMedical +
      exp.educationAndPersonal +
      exp.taxAndLoanInterestPaid
  );

  return {
    assessmentYear: input.assessmentYear,
    ruleVersion: rule.versionTag,
    incomeYearLabel: rule.incomeYearLabel,
    legalBasis: rule.legalBasis,
    grossSalaryTotal: Math.round(coreSalary + s.wppfReceived + s.gratuityReceived),
    labourActExemptions: {
      wppfExempt: Math.round(wppfExempt),
      gratuityExemptNote:
        s.gratuityReceived > 0
          ? "Approved Gratuity Fund receipts are excluded from taxable salary subject to NBR Sixth Schedule verification."
          : "No gratuity reported.",
      salaryRuleExemption,
    },
    taxableSalary,
    totalOtherIncome,
    totalTaxableIncome,
    taxFreeThreshold,
    slabs,
    grossTaxLiability,
    rebateAnalysis: {
      actualEligibleInvestment,
      cappedDps,
      cappedSanchayapatra,
      threePctTaxableCap,
      investmentPctCap,
      maxStatutoryCap: rule.rebate.maxRebateCap,
      allowableRebate,
    },
    netTaxAfterRebate,
    minimumTaxApplied,
    minimumTaxFloor,
    tdsAndAdvanceTax: Math.round(input.tdsAndAdvanceTax),
    netPayableOrRefund,
    effectiveTaxRatePct,
    statements: {
      grossAssets,
      totalLiabilities,
      netWealthIT10B,
      totalExpenditureIT10BB,
    },
  };
}
