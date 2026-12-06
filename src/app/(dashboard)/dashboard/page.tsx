"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Lock,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { AccountsSummary } from "@/services/account-service";
import type { BudgetsOverview } from "@/services/budget-service";
import type { GoalDto } from "@/services/goal-service";
import type { NetWorthSummary } from "@/services/liability-service";
import type { HealthScoreBreakdown } from "@/services/reports-service";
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

function DashboardContent() {
  const { status } = useSession();
  const searchParams = useSearchParams();
  const activeModule = searchParams.get("module");

  const [showSkeletons, setShowSkeletons] = React.useState(false);
  const [accountSummary, setAccountSummary] = React.useState<AccountsSummary | null>(null);
  const [netWorthSummary, setNetWorthSummary] = React.useState<NetWorthSummary | null>(null);
  const [txAnalytics, setTxAnalytics] = React.useState<TransactionsAnalytics | null>(null);
  const [budgetOverview, setBudgetOverview] = React.useState<BudgetsOverview | null>(null);
  const [topGoal, setTopGoal] = React.useState<GoalDto | null>(null);
  const [healthScore, setHealthScore] = React.useState<HealthScoreBreakdown | null>(null);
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
        if (repJson?.success && repJson.data?.healthScore) {
          setHealthScore(repJson.data.healthScore);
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
      note: netWorthSummary
        ? `Assets ${netWorthSummary.totalAssets.toLocaleString("en-BD")} − Debt ${netWorthSummary.totalLiabilities.toLocaleString("en-BD")}`
        : "From live accounts, assets & loans",
      isRate: false,
    },
    {
      title: "Liquid Cash, Bank & MFS",
      value: accountSummary?.totalLiquidAssets ?? 0,
      note: "Cash, Bank, bKash, Nagad & Rocket",
      isRate: false,
    },
    {
      title: "This Month Income",
      value: txAnalytics?.totalIncome ?? 0,
      note: "Excludes internal transfers",
      isRate: false,
    },
    {
      title: "This Month Expenses",
      value: txAnalytics?.totalExpense ?? 0,
      note: "Current month cash outflow",
      isRate: false,
    },
    {
      title: "Monthly Savings Rate",
      value: txAnalytics?.savingsRatePct ?? 0,
      note: "Net cashflow / monthly income",
      isRate: true,
    },
    {
      title: "Total Investments",
      value: netWorthSummary?.investmentAssets ?? 0,
      note: "DPS, FDR, Sanchayapatra, MF & Stocks",
      isRate: false,
    },
    {
      title: "Budget Utilization",
      value: budgetOverview?.overallUtilizationPct ?? 0,
      note: budgetOverview
        ? `${budgetOverview.overspentCount} overspent · ${budgetOverview.warningCount} warning`
        : "Monthly planned vs actual spending",
      isRate: true,
    },
    {
      title: topGoal ? topGoal.title : "৳1 Crore Goal Progress",
      value: topGoal?.currentProgressPct ?? 0,
      note: topGoal
        ? `Est. FV ${(topGoal.projection.finalModerate / 1_00_000).toFixed(1)}L`
        : "Create your ৳1 Crore plan in Goals",
      isRate: true,
    },
    {
      title: "Financial Health Score",
      value: healthScore?.score ?? 0,
      note: healthScore
        ? `${healthScore.grade} (out of 100)`
        : "Calculated in Reports & Analytics",
      isRate: false,
      isScore: true,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            {activeModule
              ? `Module Preview: ${activeModule.toUpperCase()}`
              : "Financial Command Center"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Zero hardcoded demo balances — all figures come from your MongoDB workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="emerald" size="sm">
            <Link href="/transactions">Add Transaction</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/accounts">Accounts</Link>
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

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <Card key={kpi.title}>
            <CardHeader className="pb-2">
              <CardDescription>{kpi.title}</CardDescription>
              {showSkeletons ? (
                <Skeleton className="mt-1 h-8 w-36" />
              ) : (
                <CardTitle className="text-2xl font-bold">
                  {"isScore" in kpi && kpi.isScore ? (
                    <span className="font-mono">{kpi.value}/100</span>
                  ) : kpi.isRate ? (
                    <span className="font-mono">{kpi.value.toFixed(1)}%</span>
                  ) : (
                    <BdtAmount amount={kpi.value} />
                  )}
                </CardTitle>
              )}
            </CardHeader>
            <CardContent>
              {showSkeletons ? (
                <Skeleton className="h-4 w-44" />
              ) : (
                <span className="text-xs text-slate-500 dark:text-zinc-400">
                  {kpi.note}
                </span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Transactions + Readiness */}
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
              description="Add Cash, Bank, bKash, Nagad, Rocket, and Credit Cards in Accounts, then record Income, Expenses, and Internal Transfers in the Transactions ledger."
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

        <Card className="lg:col-span-5">
          <CardHeader>
            <Badge variant="indigo" className="w-fit">
              <Sparkles className="h-3 w-3" />
              Workspace Readiness
            </Badge>
            <CardTitle className="pt-1">Platform Status</CardTitle>
            <CardDescription>
              Phases 1–5 live with MongoDB, Auth.js v5, Accounts, and Ledger.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Phase 5 Income, Expense &amp; Transfer ledger live at /transactions.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>
                Ensure <code className="font-mono text-xs">MONGODB_URI</code> &amp;{" "}
                <code className="font-mono text-xs">AUTH_SECRET</code> are set in{" "}
                <code className="font-mono text-xs">.env.local</code> / Vercel.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <span>
                Phase 6 adds Monthly/Yearly Category Budgets &amp; Overspending Alerts.
              </span>
            </div>
            <div className="flex gap-2 pt-2">
              <Button asChild variant="outline" size="sm" className="flex-1">
                <Link href="/api/health">Inspect /api/health</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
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
