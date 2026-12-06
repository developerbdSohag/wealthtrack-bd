"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Copy,
  Edit3,
  Lightbulb,
  Lock,
  PieChart,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";
import type { BudgetPeriod } from "@/models/Budget";
import type { BudgetItemDto, BudgetsOverview } from "@/services/budget-service";
import { BudgetFormDialog } from "@/components/budgets/budget-form-dialog";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function BudgetsContent() {
  const { status } = useSession();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const now = React.useMemo(() => new Date(), []);
  const [period, setPeriod] = React.useState<BudgetPeriod>("monthly");
  const [year, setYear] = React.useState(now.getFullYear());
  const [month, setMonth] = React.useState(now.getMonth() + 1);

  const [items, setItems] = React.useState<BudgetItemDto[]>([]);
  const [overview, setOverview] = React.useState<BudgetsOverview | null>(null);
  const [loaded, setLoaded] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingBudget, setEditingBudget] = React.useState<BudgetItemDto | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BudgetItemDto | null>(null);
  const [refreshNonce, setRefreshNonce] = React.useState(0);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    const queryMonth = period === "yearly" ? 0 : month;
    fetch(`/api/budgets?period=${period}&year=${year}&month=${queryMonth}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: { items: BudgetItemDto[]; overview: BudgetsOverview };
          error?: { message?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success && json.data) {
          setItems(json.data.items);
          setOverview(json.data.overview);
          setErrorMsg(null);
        } else {
          setErrorMsg(json.error?.message || "Unable to load budgets.");
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Network error loading budgets.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [status, period, year, month, refreshNonce]);

  const reload = () => setRefreshNonce((n) => n + 1);

  const handleCopyPrevious = async () => {
    const res = await fetch("/api/budgets/copy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        period,
        year,
        month: period === "yearly" ? 0 : month,
      }),
    });
    const json = (await res.json()) as {
      success: boolean;
      data?: { copiedCount: number };
      error?: { message?: string };
    };
    if (!res.ok || !json.success) {
      toast.error(json.error?.message || "No previous period budgets found.");
      return;
    }
    toast.success(`Copied ${json.data?.copiedCount ?? 0} budget limit(s).`);
    reload();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/budgets/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete budget.");
      return;
    }
    toast.success("Budget removed.");
    setDeleteTarget(null);
    reload();
  };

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
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (status !== "authenticated") {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <Lock className="mb-2 h-6 w-6 text-emerald-600" />
          <CardTitle>Sign in to plan Monthly &amp; Yearly Budgets</CardTitle>
          <CardDescription>
            Track category spending limits against live transactions, receive overspending alerts, and compare historical periods.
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
            Budget &amp; Spending Limits
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Compare planned category limits against actual expenses and prior period spending.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(["monthly", "yearly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={cn(
                  "rounded-lg px-3 py-1 text-xs font-medium capitalize cursor-pointer",
                  period === p
                    ? "bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-slate-600 dark:text-zinc-400"
                )}
              >
                {p}
              </button>
            ))}
          </div>

          <select
            aria-label="Budget year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          {period === "monthly" && (
            <select
              aria-label="Budget month"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            >
              {MONTH_LABELS.map((label, idx) => (
                <option key={label} value={idx + 1}>
                  {label}
                </option>
              ))}
            </select>
          )}

          <Button type="button" variant="outline" size="sm" onClick={handleCopyPrevious}>
            <Copy className="h-3.5 w-3.5" />
            Copy Prior
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="sm"
            onClick={() => {
              setEditingBudget(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Budget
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

      {/* Overspending Notification Banner */}
      {overview && (overview.overspentCount > 0 || overview.warningCount > 0) && (
        <Card className="border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
            <div className="flex items-center gap-2.5 text-rose-800 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                <strong>Budget Alert:</strong> {overview.overspentCount} category(ies) overspent and{" "}
                {overview.warningCount} approaching their warning threshold.
              </span>
            </div>
            <Badge variant="rose">Action Recommended</Badge>
          </CardContent>
        </Card>
      )}

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Planned Budget</CardDescription>
            <CardTitle className="text-2xl font-bold">
              <BdtAmount amount={overview?.totalPlanned ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            {items.length} category limits configured
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Spent on Budgeted Categories</CardDescription>
            <CardTitle className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              <BdtAmount amount={overview?.totalSpentOnBudgeted ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Total period expenses: <BdtAmount amount={overview?.totalActualExpenses ?? 0} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Remaining Budget</CardDescription>
            <CardTitle
              className={cn(
                "text-2xl font-bold",
                (overview?.totalRemaining ?? 0) < 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-600 dark:text-emerald-400"
              )}
            >
              <BdtAmount amount={overview?.totalRemaining ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Planned minus actual spent
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Budget Utilization</CardDescription>
            <CardTitle className="font-mono text-2xl font-bold">
              {overview?.overallUtilizationPct ?? 0}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Overall cap utilization
          </CardContent>
        </Card>
      </div>

      {/* Category Progress Cards */}
      {items.length === 0 ? (
        <EmptyState
          icon={PieChart}
          title="No budgets configured for this period"
          description="Set category spending limits (Groceries, Household, Utilities, Medical, etc.) or copy limits from the previous period."
          actionLabel="Set First Budget"
          onAction={() => {
            setEditingBudget(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const clampedWidth = Math.min(100, item.utilizationPct);
            const isOver = item.status === "overspent";
            const isWarn = item.status === "warning";

            return (
              <Card key={item.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{item.category}</CardTitle>
                    <Badge
                      variant={
                        isOver ? "rose" : isWarn ? "amber" : "emerald"
                      }
                    >
                      {isOver
                        ? "Overspent"
                        : isWarn
                          ? "Near Limit"
                          : "On Track"}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    Limit: <BdtAmount amount={item.limitAmount} /> · Prior:{" "}
                    <BdtAmount amount={item.previousSpent} />
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="flex justify-between text-xs">
                    <span>
                      Spent:{" "}
                      <strong className="font-mono">
                        <BdtAmount amount={item.actualSpent} />
                      </strong>
                    </span>
                    <span
                      className={cn(
                        "font-mono font-semibold",
                        item.remainingAmount < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      )}
                    >
                      {item.remainingAmount < 0 ? "Over by " : "Left "}
                      <BdtAmount amount={Math.abs(item.remainingAmount)} />
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          isOver
                            ? "bg-rose-500"
                            : isWarn
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                        )}
                        style={{ width: `${clampedWidth}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>{item.utilizationPct}% used</span>
                      <span>Alert at {item.alertThresholdPct}%</span>
                    </div>
                  </div>

                  <div className="flex justify-end gap-1 border-t border-slate-100 pt-2.5 dark:border-zinc-800">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingBudget(item);
                        setFormOpen(true);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 hover:text-rose-700 dark:text-rose-400"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Historical Comparison Chart + Savings Recommendations */}
      <div className="grid gap-6 lg:grid-cols-12">
        {items.length > 0 && (
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">
                Planned vs. Actual vs. Prior Period
              </CardTitle>
              <CardDescription>
                Historical comparison across budgeted categories
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[270px]">
              {isClient && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={items}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      width={58}
                      tickFormatter={(v: number) => formatCompactBDT(v)}
                    />
                    <Tooltip
                      formatter={(v) => formatBDT(Number(v ?? 0))}
                      contentStyle={{ borderRadius: "10px", fontSize: "12px" }}
                    />
                    <Bar dataKey="limitAmount" name="Planned" fill="#6366f1" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="actualSpent" name="Actual" fill="#10b981" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="previousSpent" name="Prior Period" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        )}

        <Card className={items.length > 0 ? "lg:col-span-5" : "lg:col-span-12"}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4 text-amber-500" />
              Savings &amp; Budget Insights
            </CardTitle>
            <CardDescription>
              Generated strictly from your recorded transactions and limits
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {overview && overview.recommendations.length > 0 ? (
              overview.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-100 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300"
                >
                  {rec}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">
                Record transactions and category budgets to receive personalized insights.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <BudgetFormDialog
        key={editingBudget?.id ?? `${period}-${year}-${month}-${formOpen ? "open" : "closed"}`}
        open={formOpen}
        onOpenChange={setFormOpen}
        period={period}
        year={year}
        month={month}
        editingBudget={editingBudget}
        onSaved={reload}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Remove budget for "${deleteTarget?.category ?? ""}"?`}
        description="This deletes the spending limit for this period. Your underlying transactions remain intact."
        confirmLabel="Remove Budget"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function BudgetsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-64" />
          <div className="grid gap-4 sm:grid-cols-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <BudgetsContent />
    </React.Suspense>
  );
}
