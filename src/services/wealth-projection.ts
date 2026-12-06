export interface WealthSimulationInput {
  currentNetWorth: number;
  monthlyInvestment: number;
  annualStepUpPct: number;
  expectedAnnualReturnPct: number;
  years: number;
  inflationPct: number;
}

export interface WealthYearPoint {
  year: number;
  label: string;
  principalInvested: number;
  conservative: number;
  moderate: number;
  optimistic: number;
  inflationAdjustedModerate: number;
}

export interface WealthSimulationResult {
  points: WealthYearPoint[];
  finalModerate: number;
  finalConservative: number;
  finalOptimistic: number;
  finalPrincipal: number;
  finalInflationAdjusted: number;
  estimatedProfit: number;
}

function projectSeries(
  initial: number,
  monthlyStart: number,
  stepUpPct: number,
  annualReturnPct: number,
  years: number
): number[] {
  const monthlyRate = annualReturnPct / 100 / 12;
  let balance = Math.max(0, initial);
  let monthly = Math.max(0, monthlyStart);
  const yearlyBalances: number[] = [Math.round(balance)];

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + monthlyRate) + monthly;
    }
    yearlyBalances.push(Math.round(balance));
    monthly = monthly * (1 + stepUpPct / 100);
  }
  return yearlyBalances;
}

export function simulateWealthGrowth(
  input: WealthSimulationInput
): WealthSimulationResult {
  const years = Math.min(40, Math.max(1, Math.round(input.years)));
  const conservativeRate = Math.max(2, input.expectedAnnualReturnPct - 3);
  const moderateRate = Math.max(2, input.expectedAnnualReturnPct);
  const optimisticRate = Math.min(25, input.expectedAnnualReturnPct + 3);

  const principalSeries = projectSeries(
    input.currentNetWorth,
    input.monthlyInvestment,
    input.annualStepUpPct,
    0,
    years
  );
  const conservativeSeries = projectSeries(
    input.currentNetWorth,
    input.monthlyInvestment,
    input.annualStepUpPct,
    conservativeRate,
    years
  );
  const moderateSeries = projectSeries(
    input.currentNetWorth,
    input.monthlyInvestment,
    input.annualStepUpPct,
    moderateRate,
    years
  );
  const optimisticSeries = projectSeries(
    input.currentNetWorth,
    input.monthlyInvestment,
    input.annualStepUpPct,
    optimisticRate,
    years
  );

  const inflationFactorBase = 1 + Math.max(0, input.inflationPct) / 100;

  const points: WealthYearPoint[] = Array.from({ length: years + 1 }, (_, y) => {
    const modVal = moderateSeries[y];
    const realVal = Math.round(modVal / Math.pow(inflationFactorBase, y));
    return {
      year: y,
      label: y === 0 ? "Now" : `Yr ${y}`,
      principalInvested: principalSeries[y],
      conservative: conservativeSeries[y],
      moderate: modVal,
      optimistic: optimisticSeries[y],
      inflationAdjustedModerate: realVal,
    };
  });

  const last = points[points.length - 1];
  return {
    points,
    finalModerate: last.moderate,
    finalConservative: last.conservative,
    finalOptimistic: last.optimistic,
    finalPrincipal: last.principalInvested,
    finalInflationAdjusted: last.inflationAdjustedModerate,
    estimatedProfit: Math.max(0, last.moderate - last.principalInvested),
  };
}
