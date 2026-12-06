"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  Landmark,
  RefreshCw,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import {
  BD_TAX_RULES_BY_AY,
  type AssessmentYearId,
  type TaxRegionType,
} from "@/config/tax-rules/bd-tax-rules";
import { exportBdTaxSummaryPdf } from "@/lib/exports/tax-report-export";
import type { TaxProfileInput } from "@/lib/validators/tax";
import { computeBdTaxReturn } from "@/services/bd-tax-engine";
import type { TaxpayerCategory } from "@/services/bd-tax-preview";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type TaxSectionTab = "income" | "rebate" | "statements";

function createEmptyProfile(ay: AssessmentYearId): TaxProfileInput {
  return {
    assessmentYear: ay,
    taxpayerCategory: "general",
    region: "metro_dhaka_ctg",
    isFirstTimeFiler: false,
    hasDisabledDependent: false,
    salaryBreakdown: {
      basicPay: 0,
      houseRentAllowance: 0,
      medicalAllowance: 0,
      conveyanceAllowance: 0,
      festivalBonus: 0,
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
      dpsContribution: 0,
      sanchayapatraPurchase: 0,
      providentFundBoth: 0,
      lifeInsurancePremium: 0,
      stocksAndMutualFunds: 0,
    },
    tdsAndAdvanceTax: 0,
    assetsStatement: {
      cashAndBankDeposits: 0,
      investmentsAndSanchayapatra: 0,
      propertyAndGold: 0,
      totalLiabilities: 0,
    },
    expenditureStatement: {
      householdAndFood: 0,
      housingAndUtilities: 0,
      transportAndMedical: 0,
      educationAndPersonal: 0,
      taxAndLoanInterestPaid: 0,
    },
  };
}

export default function TaxPage() {
  const { status } = useSession();
  const [ay, setAy] = React.useState<AssessmentYearId>("2026-2027");
  const [activeTab, setActiveTab] = React.useState<TaxSectionTab>("income");
  const [form, setForm] = React.useState<TaxProfileInput>(() =>
    createEmptyProfile("2026-2027")
  );
  const [isSaved, setIsSaved] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [syncingLedger, setSyncingLedger] = React.useState(false);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    fetch(`/api/tax?assessmentYear=${ay}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: { isSaved: boolean; profile: TaxProfileInput };
        };
        if (!cancelled && res.ok && json.success && json.data) {
          setForm(json.data.profile);
          setIsSaved(json.data.isSaved);
        }
      })
      .catch(() => {
        // Keep editable local state
      });

    return () => {
      cancelled = true;
    };
  }, [status, ay]);

  const result = React.useMemo(() => computeBdTaxReturn(form), [form]);
  const rule = BD_TAX_RULES_BY_AY[ay];

  const handleSyncFromLedger = async () => {
    if (status !== "authenticated") {
      toast.info("Sign in to auto-fill from your recorded transactions and Net Worth.");
      return;
    }
    setSyncingLedger(true);
    try {
      const res = await fetch(`/api/tax?assessmentYear=${ay}&prefill=true`);
      const json = (await res.json()) as {
        success: boolean;
        data?: { profile: TaxProfileInput };
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        toast.error(json.error?.message || "Unable to sync from ledger.");
        return;
      }
      setForm(json.data.profile);
      toast.success("Synced salary, expenses, DPS/Sanchayapatra & Net Worth from your ledger.");
    } finally {
      setSyncingLedger(false);
    }
  };

  const handleSaveProfile = async () => {
    if (status !== "authenticated") {
      toast.info("Sign in to save your Assessment Year tax profile in MongoDB.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/tax", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        toast.error(json.error?.message || "Failed to save tax profile.");
        return;
      }
      setIsSaved(true);
      toast.success(`Saved tax profile for AY ${ay}.`);
    } finally {
      setSaving(false);
    }
  };

  const updateSalary = (
    key: keyof TaxProfileInput["salaryBreakdown"],
    val: number
  ) =>
    setForm((prev) => ({
      ...prev,
      salaryBreakdown: { ...prev.salaryBreakdown, [key]: Math.max(0, val) },
    }));

  const updateOther = (key: keyof TaxProfileInput["otherIncome"], val: number) =>
    setForm((prev) => ({
      ...prev,
      otherIncome: { ...prev.otherIncome, [key]: Math.max(0, val) },
    }));

  const updateInv = (
    key: keyof TaxProfileInput["eligibleInvestments"],
    val: number
  ) =>
    setForm((prev) => ({
      ...prev,
      eligibleInvestments: { ...prev.eligibleInvestments, [key]: Math.max(0, val) },
    }));

  const updateAssets = (
    key: keyof TaxProfileInput["assetsStatement"],
    val: number
  ) =>
    setForm((prev) => ({
      ...prev,
      assetsStatement: { ...prev.assetsStatement, [key]: Math.max(0, val) },
    }));

  const updateExp = (
    key: keyof TaxProfileInput["expenditureStatement"],
    val: number
  ) =>
    setForm((prev) => ({
      ...prev,
      expenditureStatement: { ...prev.expenditureStatement, [key]: Math.max(0, val) },
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Bangladesh Income Tax &amp; Labour Act Estimator
            </h1>
            <Badge variant="indigo">{rule.versionTag}</Badge>
            {isSaved && <Badge variant="emerald">Saved in MongoDB</Badge>}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            {rule.legalBasis} · {rule.incomeYearLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Assessment Year"
            value={ay}
            onChange={(e) => {
              const nextAy = e.target.value as AssessmentYearId;
              setAy(nextAy);
              setForm(createEmptyProfile(nextAy));
              setIsSaved(false);
            }}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-950"
          >
            <option value="2026-2027">AY 2026–27 (FY 2025–26)</option>
            <option value="2025-2026">AY 2025–26 (FY 2024–25)</option>
          </select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSyncFromLedger}
            disabled={syncingLedger}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", syncingLedger && "animate-spin")} />
            Sync Ledger
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleSaveProfile}
            disabled={saving}
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save AY"}
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="sm"
            onClick={async () => {
              await exportBdTaxSummaryPdf(result);
              toast.success("Tax summary PDF downloaded.");
            }}
          >
            <FileText className="h-3.5 w-3.5" />
            PDF Summary
          </Button>
        </div>
      </div>

      {/* Mandatory Estimate & Reference Banner */}
      <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>Estimate Only:</strong> Verify exemptions, statutory orders, and final return calculations before filing officially.
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={rule.sources.referenceSite}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
            >
              bdtaxation.com <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={rule.sources.nbrPortal}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
            >
              NBR e-Return <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Taxable Income</CardDescription>
            <CardTitle className="text-2xl font-bold">
              <BdtAmount amount={result.totalTaxableIncome} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Salary Exempt: <BdtAmount amount={result.labourActExemptions.salaryRuleExemption} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Sec. 78 Investment Rebate</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              −<BdtAmount amount={result.rebateAnalysis.allowableRebate} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Gross Tax: <BdtAmount amount={result.grossTaxLiability} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Net Tax Liability</CardDescription>
            <CardTitle className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              <BdtAmount amount={result.netTaxAfterRebate} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Effective Rate: <span className="font-mono">{result.effectiveTaxRatePct}%</span>
            {result.minimumTaxApplied ? " (Min Tax)" : ""}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              {result.netPayableOrRefund >= 0 ? "Net Payable After TDS" : "Estimated Refund"}
            </CardDescription>
            <CardTitle
              className={cn(
                "text-2xl font-bold",
                result.netPayableOrRefund >= 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-600 dark:text-emerald-400"
              )}
            >
              <BdtAmount amount={Math.abs(result.netPayableOrRefund)} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            TDS Credit: <BdtAmount amount={result.tdsAndAdvanceTax} />
          </CardContent>
        </Card>
      </div>

      {/* Section Switcher */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
        {(
          [
            { id: "income", label: "1. Taxpayer, Salary & Labour Act" },
            { id: "rebate", label: "2. Sec. 78 Rebate & Slab Breakdown" },
            { id: "statements", label: "3. IT-10B Assets & IT-10BB Expenditure" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer",
              activeTab === tab.id
                ? "bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                : "text-slate-600 dark:text-zinc-400"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "income" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Landmark className="h-4 w-4 text-indigo-600" />
                Taxpayer Profile &amp; Other Income
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tax-cat">Taxpayer Category</Label>
                <select
                  id="tax-cat"
                  value={form.taxpayerCategory}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      taxpayerCategory: e.target.value as TaxpayerCategory,
                    }))
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="general">
                    General (৳{(rule.thresholds.general / 1_00_000).toFixed(2).replace(/\.00$/, "")}L)
                  </option>
                  <option value="woman_senior">
                    Woman / Senior 65+ (৳{(rule.thresholds.woman_senior / 1_00_000).toFixed(2).replace(/\.00$/, "")}L)
                  </option>
                  <option value="disabled_third_gender">
                    Disabled / Third-Gender (৳{(rule.thresholds.disabled_third_gender / 1_00_000).toFixed(2)}L)
                  </option>
                  <option value="freedom_fighter">
                    Gazetted Fighter (৳{(rule.thresholds.freedom_fighter / 1_00_000).toFixed(2).replace(/\.00$/, "")}L)
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tax-region">Assessment Location (Min Tax)</Label>
                <select
                  id="tax-region"
                  value={form.region}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      region: e.target.value as TaxRegionType,
                    }))
                  }
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="metro_dhaka_ctg">Dhaka / Chattogram City Corp</option>
                  <option value="other_city_corp">Other City Corporation</option>
                  <option value="other_area">District / Outside City Corp</option>
                </select>
              </div>

              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.hasDisabledDependent}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        hasDisabledDependent: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-emerald-600"
                  />
                  Parent/guardian of person with disability (+৳50,000 threshold)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFirstTimeFiler}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isFirstTimeFiler: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-emerald-600"
                  />
                  First-time return filer (Minimum tax ৳1,000)
                </label>
              </div>

              <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-zinc-800">
                <div className="space-y-1">
                  <Label htmlFor="o-rent">Rental Income (৳)</Label>
                  <Input
                    id="o-rent"
                    type="number"
                    min={0}
                    value={form.otherIncome.rentalIncome}
                    onChange={(e) => updateOther("rentalIncome", Number(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="o-biz">Business / Freelance (৳)</Label>
                  <Input
                    id="o-biz"
                    type="number"
                    min={0}
                    value={form.otherIncome.businessOrFreelance}
                    onChange={(e) =>
                      updateOther("businessOrFreelance", Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="o-div">Dividend / Interest (৳)</Label>
                  <Input
                    id="o-div"
                    type="number"
                    min={0}
                    value={form.otherIncome.investmentAndDividend}
                    onChange={(e) =>
                      updateOther("investmentAndDividend", Number(e.target.value) || 0)
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="o-other">Other Income (৳)</Label>
                  <Input
                    id="o-other"
                    type="number"
                    min={0}
                    value={form.otherIncome.otherTaxableIncome}
                    onChange={(e) =>
                      updateOther("otherTaxableIncome", Number(e.target.value) || 0)
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">
                Annual Salary &amp; Bangladesh Labour Act Benefits (৳)
              </CardTitle>
              <CardDescription>
                Up to 1/3rd of gross salary (capped at <BdtAmount amount={rule.salaryExemption.maxCap} />) and WPPF up to ৳50,000 are exempted.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["basicPay", "Annual Basic Pay (৳)"],
                  ["houseRentAllowance", "House Rent Allowance (৳)"],
                  ["medicalAllowance", "Medical Allowance (৳)"],
                  ["conveyanceAllowance", "Conveyance Allowance (৳)"],
                  ["festivalBonus", "Festival Bonuses (2x Labour/HR) (৳)"],
                  ["employerProvidentFund", "Employer Recognized PF (৳)"],
                  ["wppfReceived", "WPPF Received (Labour Act) (৳)"],
                  ["gratuityReceived", "Approved Gratuity Fund (৳)"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <Label htmlFor={`sal-${field}`}>{label}</Label>
                  <Input
                    id={`sal-${field}`}
                    type="number"
                    min={0}
                    step="1000"
                    value={form.salaryBreakdown[field]}
                    onChange={(e) => updateSalary(field, Number(e.target.value) || 0)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "rebate" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">
                Section 78 Allowable Investments &amp; TDS (৳)
              </CardTitle>
              <CardDescription>
                DPS capped at <BdtAmount amount={rule.rebate.dpsAnnualCap} />; Sanchayapatra capped at <BdtAmount amount={rule.rebate.sanchayapatraCap} />.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  ["dpsContribution", "Annual Bank DPS Deposit (৳)"],
                  ["sanchayapatraPurchase", "Sanchayapatra Purchased (৳)"],
                  ["providentFundBoth", "RPF Contribution (Employee+Employer) (৳)"],
                  ["lifeInsurancePremium", "Life Insurance Premium (৳)"],
                  ["stocksAndMutualFunds", "DSE/CSE Shares & Mutual Funds (৳)"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <Label htmlFor={`inv-${field}`}>{label}</Label>
                  <Input
                    id={`inv-${field}`}
                    type="number"
                    min={0}
                    step="1000"
                    value={form.eligibleInvestments[field]}
                    onChange={(e) => updateInv(field, Number(e.target.value) || 0)}
                  />
                </div>
              ))}

              <div className="space-y-1 border-t border-slate-100 pt-3 dark:border-zinc-800">
                <Label htmlFor="tax-tds">TDS / Advance Tax Already Paid (৳)</Label>
                <Input
                  id="tax-tds"
                  type="number"
                  min={0}
                  step="500"
                  value={form.tdsAndAdvanceTax}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      tdsAndAdvanceTax: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">
                Progressive Tax Slab Calculation (AY {ay})
              </CardTitle>
              <CardDescription>
                Rebate is lowest of 3% taxable income (<BdtAmount amount={result.rebateAnalysis.threePctTaxableCap} />), {rule.rebate.eligibleInvestmentPct}% eligible investment (<BdtAmount amount={result.rebateAnalysis.investmentPctCap} />), or <BdtAmount amount={result.rebateAnalysis.maxStatutoryCap} />.
              </CardDescription>
            </CardHeader>
            <CardContent>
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
                    {result.slabs.map((slab) => (
                      <tr key={slab.label}>
                        <td className="px-4 py-2.5 font-medium">{slab.label}</td>
                        <td className="px-4 py-2.5 font-mono">{slab.ratePct}%</td>
                        <td className="px-4 py-2.5 text-right">
                          <BdtAmount amount={slab.taxableSlice} />
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold">
                          <BdtAmount amount={slab.taxAmount} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "statements" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                IT-10B: Statement of Assets &amp; Liabilities
              </CardTitle>
              <CardDescription>
                Net Wealth: <BdtAmount amount={result.statements.netWealthIT10B} />
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  ["cashAndBankDeposits", "Cash, Bank & MFS Balances (৳)"],
                  ["investmentsAndSanchayapatra", "Investments, DPS, FDR & Stocks (৳)"],
                  ["propertyAndGold", "Property, Gold & Receivables (৳)"],
                  ["totalLiabilities", "Total Loans & Liabilities (৳)"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <Label htmlFor={`it10b-${field}`}>{label}</Label>
                  <Input
                    id={`it10b-${field}`}
                    type="number"
                    min={0}
                    step="5000"
                    value={form.assetsStatement[field]}
                    onChange={(e) => updateAssets(field, Number(e.target.value) || 0)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                IT-10BB: Statement of Annual Expenditure
              </CardTitle>
              <CardDescription>
                Total Lifestyle Expenditure:{" "}
                <BdtAmount amount={result.statements.totalExpenditureIT10BB} />
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  ["householdAndFood", "Household, Groceries & Family (৳)"],
                  ["housingAndUtilities", "House Rent & Utilities (৳)"],
                  ["transportAndMedical", "Transport & Medical Expenses (৳)"],
                  ["educationAndPersonal", "Education, Shopping & Personal (৳)"],
                  ["taxAndLoanInterestPaid", "Tax Paid & Loan Interest (৳)"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <Label htmlFor={`it10bb-${field}`}>{label}</Label>
                  <Input
                    id={`it10bb-${field}`}
                    type="number"
                    min={0}
                    step="2000"
                    value={form.expenditureStatement[field]}
                    onChange={(e) => updateExp(field, Number(e.target.value) || 0)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
