import type { GoalCategory, IGoal } from "@/models/Goal";
import {
  simulateWealthGrowth,
  type WealthSimulationResult,
} from "@/services/wealth-projection";

export type AchievementScenario = "high_confidence" | "moderate_track" | "needs_boost";

export interface GoalDto {
  id: string;
  title: string;
  category: GoalCategory;
  targetAmount: number;
  currentAmount: number;
  effectiveCurrentAmount: number;
  monthlyContribution: number;
  annualSipStepUpPct: number;
  expectedReturnPct: number;
  inflationPct: number;
  durationYears: number;
  linkToNetWorth: boolean;
  notes: string;
  currentProgressPct: number;
  requiredMonthlySip: number;
  achievementLikelihood: AchievementScenario;
  projection: WealthSimulationResult;
}

/**
 * Solves the initial monthly SIP required to reach targetAmount in `years`
 * accounting for annual SIP step-up and monthly compounding.
 */
export function solveRequiredMonthlySip(params: {
  targetAmount: number;
  currentAmount: number;
  annualStepUpPct: number;
  expectedAnnualReturnPct: number;
  years: number;
}): number {
  const zeroSip = simulateWealthGrowth({
    currentNetWorth: params.currentAmount,
    monthlyInvestment: 0,
    annualStepUpPct: params.annualStepUpPct,
    expectedAnnualReturnPct: params.expectedAnnualReturnPct,
    years: params.years,
    inflationPct: 0,
  });

  if (zeroSip.finalModerate >= params.targetAmount) {
    return 0;
  }

  let low = 0;
  let high = Math.max(1000, params.targetAmount);

  for (let iter = 0; iter < 40; iter++) {
    const mid = (low + high) / 2;
    const sim = simulateWealthGrowth({
      currentNetWorth: params.currentAmount,
      monthlyInvestment: mid,
      annualStepUpPct: params.annualStepUpPct,
      expectedAnnualReturnPct: params.expectedAnnualReturnPct,
      years: params.years,
      inflationPct: 0,
    });
    if (sim.finalModerate >= params.targetAmount) {
      high = mid;
    } else {
      low = mid;
    }
  }

  return Math.ceil(high);
}

export function serializeGoal(doc: IGoal, liveNetWorth: number): GoalDto {
  const effectiveCurrentAmount = doc.linkToNetWorth
    ? Math.max(0, Math.round(liveNetWorth))
    : Math.round(doc.currentAmount);

  const projection = simulateWealthGrowth({
    currentNetWorth: effectiveCurrentAmount,
    monthlyInvestment: doc.monthlyContribution,
    annualStepUpPct: doc.annualSipStepUpPct,
    expectedAnnualReturnPct: doc.expectedReturnPct,
    years: doc.durationYears,
    inflationPct: doc.inflationPct,
  });

  const requiredMonthlySip = solveRequiredMonthlySip({
    targetAmount: doc.targetAmount,
    currentAmount: effectiveCurrentAmount,
    annualStepUpPct: doc.annualSipStepUpPct,
    expectedAnnualReturnPct: doc.expectedReturnPct,
    years: doc.durationYears,
  });

  const currentProgressPct = Math.min(
    100,
    Number(((effectiveCurrentAmount / doc.targetAmount) * 100).toFixed(1))
  );

  let achievementLikelihood: AchievementScenario = "needs_boost";
  if (projection.finalConservative >= doc.targetAmount) {
    achievementLikelihood = "high_confidence";
  } else if (projection.finalModerate >= doc.targetAmount) {
    achievementLikelihood = "moderate_track";
  }

  return {
    id: doc._id.toString(),
    title: doc.title,
    category: doc.category,
    targetAmount: Math.round(doc.targetAmount),
    currentAmount: Math.round(doc.currentAmount),
    effectiveCurrentAmount,
    monthlyContribution: Math.round(doc.monthlyContribution),
    annualSipStepUpPct: doc.annualSipStepUpPct,
    expectedReturnPct: doc.expectedReturnPct,
    inflationPct: doc.inflationPct,
    durationYears: doc.durationYears,
    linkToNetWorth: doc.linkToNetWorth,
    notes: doc.notes ?? "",
    currentProgressPct,
    requiredMonthlySip,
    achievementLikelihood,
    projection,
  };
}
