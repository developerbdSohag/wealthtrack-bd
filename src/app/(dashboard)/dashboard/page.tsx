"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Sparkles,
  Wallet,
} from "lucide-react";
import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";
import type { AccountsSummary } from "@/services/account-service";
import type { BudgetsOverview } from "@/services/budget-service";
import type { GoalDto } from "@/services/goal-service";
import type { NetWorthSummary } from "@/services/liability-service";
import type {
  HealthScoreBreakdown,
  MonthlyReportRow,
} from "@/services/reports-service";
import type {
  TransactionDto,
  TransactionsAnalytics,
} from "@/services/transaction-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};
const PIE_COLORS = ["#10b981", "#6366f1", "#f59e0b", "#0ea5e9"];

function DashboardContent() {
  const { status } = useSession();
  const searchParams = useSearchParams();
  const activeModule = searchParams.get("module");
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [showSkeletons, setShowSkeletons] = React.useState(false);
  const [accountSummary, setAccountSummary] = React.useState<AccountsSummary | null>(null);
  const [netWorthSummary, setNetWorthSummary] = React.useState<NetWorthSummary | null>(null);
  const [txAnalytics, setTxAnalytics] = React.useState<TransactionsAnalytics | null>(null);
  const [budgetOverview, setBudgetOverview] = React.useState<BudgetsOverview | null>(null);
  const [topGoal, setTopGoal] = React.useState<GoalDto | null>(null);
  const [healthScore, setHealthScore] = React.useState<HealthScoreBreakdown | null>(null);
  const [monthlyRows, setMonthlyRows] = React.useState<MonthlyReportRow[]>([]);
  const [recentTx, setRecentTx] = React.useState<TransactionDto[]>([]);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    Promise.all([
      fetch("/api/accounts").then((r) => r.json()),
      fetch(`/api/transactions?year=${year}&month=${month}`).then((r) => r.json()),
      fetch(`/api/budgets?period=monthly&year=${year}&month=${month}`).then((r) => r.json()),
      fetch("/api/net-worth").then((r) => r.json()),
      fetch("/api/goals").then((r) => r.json()),
      fetch(`/api/reports?year=${year}`).then((r) => r.json()),
    ])
      .then(([accJson, txJson, budgetJson, nwJson, goalsJson, repJson]) => {
        if (cancelled) return;
        if (accJson?.success && accJson.data) {
          setAccountSummary(accJson.data.summary);
        }
        if (txJson?.success && txJson.data) {
          setTxAnalytics(txJson.data.analytics);
          setRecentTx((txJson.data.transactions ?? []).slice(0, 5));
        }
        if (budgetJson?.success && budgetJson.data) {
          setBudgetOverview(budgetJson.data.overview);
        }
        if (nwJson?.success && nwJson.data) {
          setNetWorthSummary(nwJson.data.summary);
        }
        if (goalsJson?.success && goalsJson.data?.goals?.length > 0) {
          setTopGoal(goalsJson.data.goals[0]);
        }
        if (repJson?.success && repJson.data) {
          if (repJson.data.healthScore) setHealthScore(repJson.data.healthScore);
          if (repJson.data.monthlyRows) setMonthlyRows(repJson.data.monthlyRows);
        }
      })
      .catch(() => {
        // Ignore gracefully when DB is unconfigured
      });

    return () => {
      cancelled = true;
    };
  }, [status]);

  const kpis = [
    {
      title: "Total Net Worth",
      value: netWorthSummary?.netWorth ?? accountSummary?.netAccountBalance ?? 0,
      note: "Total Assets minus Liabilities",
      kind: "amount" as const,
    },
    {
      title: "Total Assets",
      value: netWorthSummary?.totalAssets ?? accountSummary?.totalLiquidAssets ?? 0,
      note: "Liquid + Physical + Investments",
      kind: "amount" as const,
    },
    {
      title: "Total Liabilities",
      value: netWorthSummary?.totalLiabilities ?? accountSummary?.totalCreditCardDue ?? 0,
      note: "Loans + Credit Card dues",
      kind: "amount" as const,
    },
    {
      title: "This Month Income",
      value: txAnalytics?.totalIncome ?? 0,
      note: "Excludes internal transfers",
      kind: "amount" as const,
    },
    {
      title: "This Month Expenses",
      value: txAnalytics?.totalExpense ?? 0,
      note: "Current month cash outflow",
      kind: "amount" as const,
    },
    {
      title: "Monthly Net Savings",
      value: txAnalytics?.netCashflow ?? 0,
      note: `Savings Rate: ${(txAnalytics?.savingsRatePct ?? 0).toFixed(1)}%`,
      kind: "amount" as const,
    },
    {
      title: "Total Investments",
      value: netWorthSummary?.investmentAssets ?? 0,
      note: "DPS, FDR, Sanchayapatra, MF & Stocks",
      kind: "amount" as const,
    },
    {
      title: "Budget Utilization",
      value: budgetOverview?.overallUtilizationPct ?? 0,
      note: budgetOverview
        ? `${budgetOverview.overspentCount} overspent · ${budgetOverview.warningCount} warning`
        : "Monthly planned vs actual spending",
      kind: "percent" as const,
    },
    {
      title: topGoal ? topGoal.title : "৳1 Crore Goal Progress",
      value: topGoal?.currentProgressPct ?? 0,
      note: topGoal
        ? `Target ${formatCompactBDT(topGoal.targetAmount)}`
        : "Create your ৳1 Crore plan in Goals",
      kind: "percent" as const,
    },
    {
      title: "Financial Health Score",
      value: healthScore?.score ?? 0,
      note: healthScore ? `${healthScore.grade} (0–100)` : "Live financial score",
      kind: "score" as const,
    },
  ];

  const hasCashflowChartData = monthlyRows.some(
    (r) => r.income > 0 || r.expense > 0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            {activeModule
              ? `Module: ${activeModule.toUpperCase()}`
              : "Financial Command Center"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Zero hardcoded demo balances — all figures load dynamically from MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="emerald" size="sm">
            <Link href="/transactions">Add Transaction</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/accounts">Accounts</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/tax">BD Tax</Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowSkeletons((prev) => !prev)}
          >
            {showSkeletons ? "Show Values" : "Skeletons"}
          </Button>
        </div>
      </div>

      {/* 10 Core FinTech KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="pb-2">
              <CardDescription className="truncate">{kpi.title}</CardDescription>
              {showSkeletons ? (
                <Skeleton className="mt-1 h-7 w-28" />
              ) : (
                <CardTitle className="text-xl font-bold">
                  {kpi.kind === "score" ? (
                    <span className="font-mono">{kpi.value}/100</span>
                  ) : kpi.kind === "percent" ? (
                    <span className="font-mono">{kpi.value.toFixed(1)}%</span>
                  ) : (
                    <BdtAmount amount={kpi.value} compact />
                  )}
                </CardTitle>
              )}
            </CardHeader>
            <CardContent>
              {showSkeletons ? (
                <Skeleton className="h-3.5 w-32" />
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {kpi.note}
                </span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Live Charts Row */}
      {(hasCashflowChartData || (netWorthSummary?.allocation.length ?? 0) > 0) && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">Monthly Income vs. Expenses</CardTitle>
              <CardDescription>Live year-to-date cash flow</CardDescription>
            </CardHeader>
            <CardContent className="h-[230px]">
              {isClient && hasCashflowChartData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyRows}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      width={56}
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
              ) : (
                <p className="py-12 text-center text-xs text-slate-500">
                  Record income and expenses to plot your monthly cash flow chart.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Asset Allocation</CardTitle>
              <CardDescription>Liquid, Physical, Receivables &amp; Investments</CardDescription>
            </CardHeader>
            <CardContent className="h-[230px]">
              {isClient && netWorthSummary && netWorthSummary.allocation.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={netWorthSummary.allocation}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {netWorthSummary.allocation.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatBDT(Number(val ?? 0))} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="py-12 text-center text-xs text-slate-500">
                  Add accounts or investments to view asset allocation.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Transactions + Upcoming EMI Reminders + Platform Quick Links */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {recentTx.length > 0 ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Transactions</CardTitle>
                  <CardDescription>Latest entries this month</CardDescription>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href="/transactions">View All</Link>
                </Button>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 dark:divide-zinc-800">
                {recentTx.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      {tx.type === "income" ? (
                        <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                      ) : tx.type === "expense" ? (
                        <ArrowUpRight className="h-4 w-4 text-rose-600" />
                      ) : (
                        <ArrowLeftRight className="h-4 w-4 text-indigo-600" />
                      )}
                      <div>
                        <p className="font-medium">{tx.category}</p>
                        <p className="text-xs text-slate-500">
                          {tx.date.slice(0, 10)} · {tx.accountName}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "font-semibold",
                        tx.type === "income"
                          ? "text-emerald-600"
                          : tx.type === "expense"
                            ? "text-rose-600"
                            : "text-indigo-600"
                      )}
                    >
                      {tx.type === "income" ? "+" : tx.type === "expense" ? "−" : ""}
                      <BdtAmount amount={tx.amount} />
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            <EmptyState
              icon={Wallet}
              title={
                accountSummary && accountSummary.activeCount > 0
                  ? `${accountSummary.activeCount} account(s) ready — record your first transaction`
                  : "Set up Accounts & Daily Ledger"
              }
              description="Add Cash, Bank, bKash, Nagad, Rocket, and Credit Cards in Accounts, then record Income, Expenses, and Internal Transfers in Transactions."
              actionLabel={
                accountSummary && accountSummary.activeCount > 0
                  ? "Open Transactions"
                  : "Open Accounts & MFS"
              }
              actionHref={
                accountSummary && accountSummary.activeCount > 0
                  ? "/transactions"
                  : "/accounts"
              }
            />
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          {netWorthSummary && netWorthSummary.upcomingReminders.length > 0 && (
            <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200">
                  <BellRing className="h-4 w-4" />
                  Upcoming EMI &amp; Bill Reminders ({netWorthSummary.upcomingDueCount})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {netWorthSummary.upcomingReminders.slice(0, 3).map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-2 dark:bg-zinc-900"
                  >
                    <span>
                      <strong>{rem.title}</strong> ({rem.daysRemaining}d)
                    </span>
                    <BdtAmount amount={rem.emiAmount || rem.outstandingAmount} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <Badge variant="emerald" className="w-fit">
                <Sparkles className="h-3 w-3" />
                WealthTrack BD · All 12 Phases Active
              </Badge>
              <CardTitle className="pt-1 text-base">Quick Module Access</CardTitle>
              <CardDescription>
                Complete personal finance, DSE/CSE stocks, ৳1 Crore planner, and NBR Tax.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>DSE &amp; CSE Live Market Board at /market</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>৳1 Crore Wealth Planner &amp; SIP Solver at /goals</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Versioned NBR &amp; Labour Act Tax Estimator at /tax</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/reports">Reports &amp; Exports</Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/api/health">System Health</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </React.Suspense>
  );
}
