"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Calculator, ExternalLink, Info, Landmark, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";
import { useDictionary } from "@/lib/i18n/use-dictionary";
import { simulateWealthGrowth } from "@/services/wealth-projection";
import {
  estimateBdIncomeTax,
  type TaxpayerCategory,
} from "@/services/bd-tax-preview";
import { calculateLoanEmi } from "@/services/emi-calculator";
import { cn } from "@/lib/utils";

type CalculatorTab = "wealth" | "tax" | "emi";

const emptySubscribe = () => () => {};

export function InteractiveCalculators() {
  const { t } = useDictionary();
  const [activeTab, setActiveTab] = React.useState<CalculatorTab>("wealth");
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Wealth planner state
  const [currentNetWorth, setCurrentNetWorth] = React.useState(5_00_000);
  const [monthlyInvestment, setMonthlyInvestment] = React.useState(25_000);
  const [annualStepUpPct, setAnnualStepUpPct] = React.useState(8);
  const [expectedReturnPct, setExpectedReturnPct] = React.useState(11);
  const [years, setYears] = React.useState(12);
  const [inflationPct, setInflationPct] = React.useState(6.5);

  // Tax calculator state
  const [taxCategory, setTaxCategory] = React.useState<TaxpayerCategory>("general");
  const [annualGrossSalary, setAnnualGrossSalary] = React.useState(12_00_000);
  const [otherTaxableIncome, setOtherTaxableIncome] = React.useState(1_20_000);
  const [eligibleInvestment, setEligibleInvestment] = React.useState(2_50_000);
  const [isFirstTimeFiler, setIsFirstTimeFiler] = React.useState(false);

  // Loan EMI state
  const [loanPrincipal, setLoanPrincipal] = React.useState(15_00_000);
  const [loanRatePct, setLoanRatePct] = React.useState(11.5);
  const [loanMonths, setLoanMonths] = React.useState(60);

  const wealthResult = React.useMemo(
    () =>
      simulateWealthGrowth({
        currentNetWorth,
        monthlyInvestment,
        annualStepUpPct,
        expectedAnnualReturnPct: expectedReturnPct,
        years,
        inflationPct,
      }),
    [
      currentNetWorth,
      monthlyInvestment,
      annualStepUpPct,
      expectedReturnPct,
      years,
      inflationPct,
    ]
  );

  const taxResult = React.useMemo(
    () =>
      estimateBdIncomeTax({
        assessmentYear: "2026-2027",
        category: taxCategory,
        annualGrossSalary,
        otherTaxableIncome,
        eligibleInvestment,
        isFirstTimeFiler,
      }),
    [
      taxCategory,
      annualGrossSalary,
      otherTaxableIncome,
      eligibleInvestment,
      isFirstTimeFiler,
    ]
  );

  const emiResult = React.useMemo(
    () => calculateLoanEmi(loanPrincipal, loanRatePct, loanMonths),
    [loanPrincipal, loanRatePct, loanMonths]
  );

  const oneCrorePct = Math.min(
    100,
    Math.round((wealthResult.finalModerate / 1_00_00_000) * 100)
  );

  return (
    <section id="calculators" className="scroll-mt-20 space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="emerald" className="mb-2">
            <Calculator className="h-3 w-3" />
            Interactive Preview Tools
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t.calculators.heading}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-zinc-400">
            {t.calculators.subheading}
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900">
          {(
            [
              { id: "wealth", label: t.calculators.tabs.wealth, icon: TrendingUp },
              { id: "tax", label: t.calculators.tabs.tax, icon: Landmark },
              { id: "emi", label: t.calculators.tabs.emi, icon: Calculator },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                  active
                    ? "bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === "wealth" && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-slate-100 dark:border-zinc-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>৳1 Crore Wealth &amp; SIP Growth Simulator</CardTitle>
                <CardDescription>
                  Compare Conservative ({Math.max(2, expectedReturnPct - 3)}%), Moderate ({expectedReturnPct}%), and Optimistic ({Math.min(25, expectedReturnPct + 3)}%) compounding scenarios.
                </CardDescription>
              </div>
              <Badge variant="amber">Estimated Projection · Not Guaranteed</Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 pt-6 lg:grid-cols-12">
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
              <div className="space-y-1.5">
                <Label htmlFor="calc-networth">Current Savings (৳)</Label>
                <Input
                  id="calc-networth"
                  type="number"
                  min={0}
                  step={50000}
                  value={currentNetWorth}
                  onChange={(e) => setCurrentNetWorth(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calc-sip">Monthly Investment (৳)</Label>
                <Input
                  id="calc-sip"
                  type="number"
                  min={0}
                  step={1000}
                  value={monthlyInvestment}
                  onChange={(e) => setMonthlyInvestment(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calc-stepup">Annual SIP Step-Up (%)</Label>
                <Input
                  id="calc-stepup"
                  type="number"
                  min={0}
                  max={30}
                  step={1}
                  value={annualStepUpPct}
                  onChange={(e) => setAnnualStepUpPct(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calc-return">Expected Return (% p.a.)</Label>
                <Input
                  id="calc-return"
                  type="number"
                  min={2}
                  max={25}
                  step={0.5}
                  value={expectedReturnPct}
                  onChange={(e) => setExpectedReturnPct(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calc-years">Duration (Years)</Label>
                <Input
                  id="calc-years"
                  type="number"
                  min={1}
                  max={40}
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value) || 1)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="calc-inflation">Inflation Rate (% p.a.)</Label>
                <Input
                  id="calc-inflation"
                  type="number"
                  min={0}
                  max={15}
                  step={0.5}
                  value={inflationPct}
                  onChange={(e) => setInflationPct(Number(e.target.value) || 0)}
                />
              </div>

              <div className="sm:col-span-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="flex items-center justify-between text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  <span>৳1 Crore Target Coverage</span>
                  <span className="font-mono">{oneCrorePct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-emerald-200/70 dark:bg-emerald-950">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-400"
                    style={{ width: `${oneCrorePct}%` }}
                  />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-slate-500 dark:text-zinc-400">Moderate Value</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-zinc-50">
                      <BdtAmount amount={wealthResult.finalModerate} compact />
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-zinc-400">Inflation-Adjusted</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-zinc-50">
                      <BdtAmount amount={wealthResult.finalInflationAdjusted} compact />
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 lg:col-span-7">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-slate-200 p-3 dark:border-zinc-800">
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">Principal Invested</p>
                  <p className="mt-1 text-sm font-semibold sm:text-base">
                    <BdtAmount amount={wealthResult.finalPrincipal} compact />
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-zinc-800">
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">Est. Compound Profit</p>
                  <p className="mt-1 text-sm font-semibold text-emerald-600 sm:text-base dark:text-emerald-400">
                    <BdtAmount amount={wealthResult.estimatedProfit} compact />
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-zinc-800">
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">Optimistic Scenario</p>
                  <p className="mt-1 text-sm font-semibold text-indigo-600 sm:text-base dark:text-indigo-400">
                    <BdtAmount amount={wealthResult.finalOptimistic} compact />
                  </p>
                </div>
              </div>

              <div className="h-[260px] w-full rounded-xl border border-slate-100 bg-slate-50/50 p-2 dark:border-zinc-800/80 dark:bg-zinc-950/50">
                {isClient ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={wealthResult.points}>
                      <defs>
                        <linearGradient id="modFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="optFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        width={62}
                        tickFormatter={(val: number) => formatCompactBDT(val)}
                      />
                      <Tooltip
                        formatter={(value) => formatBDT(Number(value ?? 0))}
                        contentStyle={{
                          borderRadius: "10px",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="optimistic"
                        name="Optimistic"
                        stroke="#6366f1"
                        fill="url(#optFill)"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="moderate"
                        name="Moderate"
                        stroke="#10b981"
                        fill="url(#modFill)"
                        strokeWidth={2.5}
                      />
                      <Area
                        type="monotone"
                        dataKey="principalInvested"
                        name="Principal"
                        stroke="#64748b"
                        fill="transparent"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Loading interactive projection chart...
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "tax" && (
        <Card>
          <CardHeader className="border-b border-slate-100 dark:border-zinc-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Bangladesh Income Tax Quick Estimator (AY 2026–27)</CardTitle>
                <CardDescription>
                  Versioned NBR slab estimator with 1/3rd (max ৳5,00,000) salary exemption and Section 78 investment rebate.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="https://bdtaxation.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  bdtaxation.com <ExternalLink className="h-3 w-3" />
                </a>
                <Badge variant="amber">Estimate Only · Verify on eTaxNBR</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 pt-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="space-y-1.5">
                <Label htmlFor="tax-category">Taxpayer Category</Label>
                <select
                  id="tax-category"
                  value={taxCategory}
                  onChange={(e) => setTaxCategory(e.target.value as TaxpayerCategory)}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="general">General Taxpayer (৳4,00,000 threshold)</option>
                  <option value="woman_senior">Woman / Senior 65+ (৳4,50,000 threshold)</option>
                  <option value="disabled_third_gender">Disabled / Third-Gender (৳5,25,000)</option>
                  <option value="freedom_fighter">Gazetted War-Wounded Fighter (৳5,50,000)</option>
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tax-salary">Annual Gross Salary (৳)</Label>
                  <Input
                    id="tax-salary"
                    type="number"
                    min={0}
                    step={25000}
                    value={annualGrossSalary}
                    onChange={(e) => setAnnualGrossSalary(Number(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tax-other">Other Income (৳)</Label>
                  <Input
                    id="tax-other"
                    type="number"
                    min={0}
                    step={10000}
                    value={otherTaxableIncome}
                    onChange={(e) => setOtherTaxableIncome(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tax-investment">
                  Eligible Rebate Investment (DPS / Sanchayapatra / PF / LIP) (৳)
                </Label>
                <Input
                  id="tax-investment"
                  type="number"
                  min={0}
                  step={10000}
                  value={eligibleInvestment}
                  onChange={(e) => setEligibleInvestment(Number(e.target.value) || 0)}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFirstTimeFiler}
                  onChange={(e) => setIsFirstTimeFiler(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                />
                First-time return filer (Minimum tax ৳1,000 instead of ৳5,000)
              </label>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-3.5 dark:border-zinc-800">
                  <p className="text-xs text-slate-500 dark:text-zinc-400">Taxable Income</p>
                  <p className="mt-1 text-base font-bold">
                    <BdtAmount amount={taxResult.totalTaxableIncome} />
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Exempted: <BdtAmount amount={taxResult.salaryExemption} />
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5 dark:border-zinc-800">
                  <p className="text-xs text-slate-500 dark:text-zinc-400">Sec. 78 Rebate</p>
                  <p className="mt-1 text-base font-bold text-emerald-600 dark:text-emerald-400">
                    −<BdtAmount amount={taxResult.investmentRebate} />
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Gross Tax: <BdtAmount amount={taxResult.grossTax} />
                  </p>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                  <p className="text-xs text-indigo-700 dark:text-indigo-300">
                    Est. Net Tax Payable
                  </p>
                  <p className="mt-1 text-lg font-bold text-indigo-950 dark:text-indigo-100">
                    <BdtAmount amount={taxResult.netTaxPayable} />
                  </p>
                  <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                    Effective rate: {taxResult.effectiveRatePct}%
                    {taxResult.minimumTaxApplied ? " (Min Tax)" : ""}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 dark:bg-zinc-950 dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Slab</th>
                      <th className="px-4 py-2.5 font-medium">Rate</th>
                      <th className="px-4 py-2.5 text-right font-medium">Taxable Slice</th>
                      <th className="px-4 py-2.5 text-right font-medium">Slab Tax</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {taxResult.slabs.map((slab) => (
                      <tr key={slab.label}>
                        <td className="px-4 py-2 font-medium">{slab.label}</td>
                        <td className="px-4 py-2 font-mono">{slab.ratePct}%</td>
                        <td className="px-4 py-2 text-right">
                          <BdtAmount amount={slab.taxableSlice} />
                        </td>
                        <td className="px-4 py-2 text-right font-semibold">
                          <BdtAmount amount={slab.taxAmount} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "emi" && (
        <Card>
          <CardHeader className="border-b border-slate-100 dark:border-zinc-800/80">
            <CardTitle>Reducing-Balance Loan EMI Calculator</CardTitle>
            <CardDescription>
              Compute monthly installments, total interest cost, and principal share for Home, Car, or Personal loans.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 pt-6 lg:grid-cols-12">
            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-6 lg:grid-cols-1">
              <div className="space-y-1.5">
                <Label htmlFor="emi-principal">Loan Amount (৳)</Label>
                <Input
                  id="emi-principal"
                  type="number"
                  min={0}
                  step={50000}
                  value={loanPrincipal}
                  onChange={(e) => setLoanPrincipal(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emi-rate">Annual Interest Rate (%)</Label>
                <Input
                  id="emi-rate"
                  type="number"
                  min={0}
                  max={35}
                  step={0.25}
                  value={loanRatePct}
                  onChange={(e) => setLoanRatePct(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="emi-months">Tenure (Months)</Label>
                <Input
                  id="emi-months"
                  type="number"
                  min={1}
                  max={360}
                  value={loanMonths}
                  onChange={(e) => setLoanMonths(Number(e.target.value) || 1)}
                />
              </div>
            </div>

            <div className="flex flex-col justify-center gap-4 lg:col-span-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">Monthly EMI</p>
                  <p className="mt-1 text-xl font-bold">
                    <BdtAmount amount={emiResult.monthlyEmi} />
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
                  <p className="text-xs text-slate-500 dark:text-zinc-400">Total Interest</p>
                  <p className="mt-1 text-lg font-bold text-rose-600 dark:text-rose-400">
                    <BdtAmount amount={emiResult.totalInterest} />
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
                  <p className="text-xs text-slate-500 dark:text-zinc-400">Total Repayment</p>
                  <p className="mt-1 text-lg font-bold">
                    <BdtAmount amount={emiResult.totalPayment} />
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
                <div className="flex justify-between text-xs font-medium">
                  <span>Principal ({emiResult.principalRatioPct}%)</span>
                  <span>Interest ({(100 - emiResult.principalRatioPct).toFixed(1)}%)</span>
                </div>
                <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-rose-500/80">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${emiResult.principalRatioPct}%` }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
        <Info className="h-3.5 w-3.5 shrink-0 text-amber-500" />
        {t.calculators.disclaimer}
      </p>
    </section>
  );
}
