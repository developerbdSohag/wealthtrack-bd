import { describe, expect, it } from "vitest";
import { solveRequiredMonthlySip } from "@/services/goal-service";
import { simulateWealthGrowth } from "@/services/wealth-projection";

describe("Wealth Projection & ৳1 Crore SIP Solver", () => {
  it("produces ordered Conservative < Moderate < Optimistic projections", () => {
    const sim = simulateWealthGrowth({
      currentNetWorth: 5_00_000,
      monthlyInvestment: 25_000,
      annualStepUpPct: 8,
      expectedAnnualReturnPct: 11,
      years: 12,
      inflationPct: 6.5,
    });

    expect(sim.finalConservative).toBeLessThan(sim.finalModerate);
    expect(sim.finalModerate).toBeLessThan(sim.finalOptimistic);
    expect(sim.finalInflationAdjusted).toBeLessThan(sim.finalModerate);
    expect(sim.finalModerate).toBeGreaterThan(sim.finalPrincipal);
  });

  it("solves required monthly SIP that achieves ৳1 Crore target", () => {
    const target = 1_00_00_000;
    const requiredSip = solveRequiredMonthlySip({
      targetAmount: target,
      currentAmount: 5_00_000,
      annualStepUpPct: 8,
      expectedAnnualReturnPct: 11,
      years: 12,
    });

    expect(requiredSip).toBeGreaterThan(0);

    const check = simulateWealthGrowth({
      currentNetWorth: 5_00_000,
      monthlyInvestment: requiredSip,
      annualStepUpPct: 8,
      expectedAnnualReturnPct: 11,
      years: 12,
      inflationPct: 0,
    });

    expect(check.finalModerate).toBeGreaterThanOrEqual(target);
  });
});
