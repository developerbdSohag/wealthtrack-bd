"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  FileSpreadsheet,
  FileText,
  HeartPulse,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";
import {
  exportComprehensiveExcel,
  exportComprehensivePdf,
} from "@/lib/exports/financial-reports-export";
import type { ComprehensiveReportDto } from "@/services/reports-service";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function ReportsContent() {
  const { status } = useSession();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const now = React.useMemo(() => new Date(), []);
  const [year, setYear] = React.useState(now.getFullYear());
  const [report, setReport] = React.useState<ComprehensiveReportDto | null>(null);
  const [loaded, setLoaded] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    fetch(`/api/reports?year=${year}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: ComprehensiveReportDto;
          error?: { message?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success && json.data) {
          setReport(json.data);
          setErrorMsg(null);
        } else {
          setErrorMsg(json.error?.message || "Unable to load financial reports.");
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Network error loading reports.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [status, year]);

  if (status === "loading" || (status === "authenticated" && !loaded)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (status !== "authenticated") {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <Lock className="mb-2 h-6 w-6 text-emerald-600" />
          <CardTitle>Sign in to view Financial Reports &amp; Analytics</CardTitle>
          <CardDescription>
            Access interactive cash flow, Net Worth statements, YoY comparisons, Financial Health Score, and PDF/Excel report packs.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button asChild variant="emerald">
            <Link href="/login">Sign In</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/register">Create Account</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Financial Reports &amp; Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Cash flow, Net Worth balance sheet, Year-over-Year comparisons, and exportable statements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Report year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                FY / Year {y}
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!report}
            onClick={async () => {
              if (!report) return;
              await exportComprehensiveExcel(report);
              toast.success("Multi-sheet Excel report downloaded.");
            }}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Excel Pack
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="sm"
            disabled={!report}
            onClick={async () => {
              if (!report) return;
              await exportComprehensivePdf(report);
              toast.success("PDF financial report downloaded.");
            }}
          >
            <FileText className="h-3.5 w-3.5" />
            PDF Report
          </Button>
        </div>
      </div>

      {errorMsg && (
        <Card className="border-amber-300 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30">
          <CardContent className="py-4 text-sm text-amber-900 dark:text-amber-200">
            {errorMsg}
          </CardContent>
        </Card>
      )}

      {report && (
        <>
          {/* Annual KPIs + Health Score */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Annual Income ({report.year})</CardDescription>
                <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  <BdtAmount amount={report.annualSummary.totalIncome} />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">
                {report.annualSummary.incomeYoYChangePct !== null
                  ? `${report.annualSummary.incomeYoYChangePct >= 0 ? "+" : ""}${
                      report.annualSummary.incomeYoYChangePct
                    }% vs ${report.previousYear}`
                  : `Prior year: ${formatBDT(report.annualSummary.prevYearIncome)}`}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Annual Expenses ({report.year})</CardDescription>
                <CardTitle className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                  <BdtAmount amount={report.annualSummary.totalExpense} />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">
                {report.annualSummary.expenseYoYChangePct !== null
                  ? `${report.annualSummary.expenseYoYChangePct >= 0 ? "+" : ""}${
                      report.annualSummary.expenseYoYChangePct
                    }% vs ${report.previousYear}`
                  : `Prior year: ${formatBDT(report.annualSummary.prevYearExpense)}`}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Annual Net Cash Flow</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  <BdtAmount amount={report.annualSummary.netCashflow} />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-slate-500">
                Savings Rate:{" "}
                <span className="font-mono font-semibold">
                  {report.annualSummary.savingsRatePct}%
                </span>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span>Financial Health Score</span>
                  <HeartPulse className="h-4 w-4 text-emerald-600" />
                </CardDescription>
                <CardTitle className="font-mono text-2xl font-bold">
                  {report.healthScore.score}/100
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge
                  variant={
                    report.healthScore.score >= 70
                      ? "emerald"
                      : report.healthScore.score >= 45
                        ? "amber"
                        : "default"
                  }
                >
                  {report.healthScore.grade}
                </Badge>
              </CardContent>
            </Card>
          </div>

          {/* Charts: YoY Cashflow + Savings Rate Trend */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">
                  Monthly Income vs. Expenses ({report.year})
                </CardTitle>
                <CardDescription>
                  12-month cash flow performance excluding internal transfers
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[260px]">
                {isClient && (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.monthlyRows}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        width={58}
                        tickFormatter={(v: number) => formatCompactBDT(v)}
                      />
                      <Tooltip
                        formatter={(v) => formatBDT(Number(v ?? 0))}
                        contentStyle={{ borderRadius: "10px", fontSize: "12px" }}
                      />
                      <Bar dataKey="income" name="Income" fill="#10b981" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">
                  Year-over-Year Income ({report.year} vs {report.previousYear})
                </CardTitle>
                <CardDescription>Monthly income comparison</CardDescription>
              </CardHeader>
              <CardContent className="h-[260px]">
                {isClient && (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={report.monthlyRows}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        width={58}
                        tickFormatter={(v: number) => formatCompactBDT(v)}
                      />
                      <Tooltip
                        formatter={(v) => formatBDT(Number(v ?? 0))}
                        contentStyle={{ borderRadius: "10px", fontSize: "12px" }}
                      />
                      <Line
                        type="monotone"
                        dataKey="income"
                        name={String(report.year)}
                        stroke="#10b981"
                        strokeWidth={2.5}
                      />
                      <Line
                        type="monotone"
                        dataKey="prevYearIncome"
                        name={String(report.previousYear)}
                        stroke="#6366f1"
                        strokeDasharray="4 4"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Net Worth Balance Sheet & Health Rubric */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">Net Worth Statement</CardTitle>
                <CardDescription>Consolidated Assets vs. Liabilities</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {[
                  { label: "Liquid Cash, Bank & MFS", value: report.netWorth.liquidAssets },
                  { label: "Investment Portfolio", value: report.netWorth.investmentAssets },
                  { label: "Physical & Fixed Assets", value: report.netWorth.manualAssets },
                  { label: "Money Lent (Receivable)", value: report.netWorth.receivablesLent },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex justify-between border-b border-slate-100 py-1.5 dark:border-zinc-800"
                  >
                    <span>{row.label}</span>
                    <span className="font-mono font-medium">
                      <BdtAmount amount={row.value} />
                    </span>
                  </div>
                ))}
                <div className="flex justify-between py-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                  <span>Total Assets</span>
                  <BdtAmount amount={report.netWorth.totalAssets} />
                </div>

                <div className="flex justify-between border-b border-slate-100 pt-2 pb-1.5 dark:border-zinc-800">
                  <span>Credit Card Dues</span>
                  <span className="font-mono">
                    <BdtAmount amount={report.netWorth.creditCardLiabilities} />
                  </span>
                </div>
                <div className="flex justify-between border-b border-slate-100 py-1.5 dark:border-zinc-800">
                  <span>Loans &amp; Informal Borrowing</span>
                  <span className="font-mono">
                    <BdtAmount amount={report.netWorth.loanLiabilities} />
                  </span>
                </div>
                <div className="flex justify-between py-1.5 font-semibold text-rose-600 dark:text-rose-400">
                  <span>Total Liabilities</span>
                  <BdtAmount amount={report.netWorth.totalLiabilities} />
                </div>

                <div className="flex justify-between rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold dark:bg-zinc-800">
                  <span>Net Worth</span>
                  <BdtAmount amount={report.netWorth.netWorth} />
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">Health Score Breakdown</CardTitle>
                <CardDescription>Computed from your live financial metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {report.healthScore.factors.map((f) => (
                  <div key={f.name} className="space-y-1">
                    <div className="flex justify-between font-medium">
                      <span>{f.name}</span>
                      <span className="font-mono">
                        {f.points}/{f.maxPoints} pts
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">{f.detail}</p>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{
                          width: `${Math.min(100, Math.round((f.points / f.maxPoints) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Monthly Cash Flow Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                12-Month Financial Summary ({report.year})
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Month</th>
                    <th className="py-2 pr-4 text-right font-medium">Income</th>
                    <th className="py-2 pr-4 text-right font-medium">Expenses</th>
                    <th className="py-2 pr-4 text-right font-medium">Net Cash Flow</th>
                    <th className="py-2 pr-4 text-right font-medium">Savings Rate</th>
                    <th className="py-2 text-right font-medium">
                      {report.previousYear} Net
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {report.monthlyRows.map((row) => (
                    <tr key={row.month}>
                      <td className="py-2 pr-4 font-medium">{row.label}</td>
                      <td className="py-2 pr-4 text-right text-emerald-600 dark:text-emerald-400">
                        <BdtAmount amount={row.income} />
                      </td>
                      <td className="py-2 pr-4 text-right text-rose-600 dark:text-rose-400">
                        <BdtAmount amount={row.expense} />
                      </td>
                      <td
                        className={cn(
                          "py-2 pr-4 text-right font-semibold",
                          row.netCashflow >= 0
                            ? "text-slate-900 dark:text-zinc-100"
                            : "text-rose-600"
                        )}
                      >
                        <BdtAmount amount={row.netCashflow} />
                      </td>
                      <td className="py-2 pr-4 text-right font-mono">
                        {row.savingsRatePct}%
                      </td>
                      <td className="py-2 text-right text-slate-500">
                        <BdtAmount amount={row.prevYearIncome - row.prevYearExpense} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export default function ReportsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <ReportsContent />
    </React.Suspense>
  );
}
