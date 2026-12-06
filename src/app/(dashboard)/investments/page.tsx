"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  Activity,
  Edit3,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { formatBDT } from "@/lib/formatters/bdt";
import type {
  InvestmentDto,
  PortfolioSummary,
} from "@/services/investment-service";
import { InvestmentFormDialog } from "@/components/investments/investment-form-dialog";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};
const COLORS = ["#10b981", "#6366f1", "#f59e0b", "#0ea5e9", "#ec4899", "#8b5cf6"];

export default function InvestmentsPage() {
  const { status } = useSession();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [investments, setInvestments] = React.useState<InvestmentDto[]>([]);
  const [summary, setSummary] = React.useState<PortfolioSummary | null>(null);
  const [loaded, setLoaded] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [syncing, setSyncing] = React.useState(false);
  const [refreshNonce, setRefreshNonce] = React.useState(0);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<InvestmentDto | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<InvestmentDto | null>(null);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    fetch("/api/investments")
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: { investments: InvestmentDto[]; summary: PortfolioSummary };
          error?: { message?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success && json.data) {
          setInvestments(json.data.investments);
          setSummary(json.data.summary);
          setErrorMsg(null);
        } else {
          setErrorMsg(json.error?.message || "Unable to load investments.");
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Network error loading investments.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [status, refreshNonce]);

  const reload = () => setRefreshNonce((n) => n + 1);

  const handleSyncQuotes = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/investments/sync-quotes", { method: "POST" });
      const json = (await res.json()) as {
        success: boolean;
        data?: { message: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        toast.error(json.error?.message || "Failed to sync DSE/CSE quotes.");
        return;
      }
      toast.info(json.data?.message || "Sync complete.");
      reload();
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/investments/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete holding.");
      return;
    }
    toast.success("Holding removed.");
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
          <CardTitle>Sign in to manage your Investment Portfolio</CardTitle>
          <CardDescription>
            Track DPS, FDR, Sanchayapatra, Mutual Funds, SIP, Bonds, Gold, and DSE/CSE stocks with verified price provenance.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button asChild variant="emerald">
            <Link href="/login">Sign In</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/market">View DSE/CSE Market Board</Link>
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
            Investment Portfolio &amp; Holdings
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Track DPS, FDR, Sanchayapatra, Mutual Funds, SIP, and DSE/CSE stocks with manual vs. exchange provenance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/market">
              <Activity className="h-3.5 w-3.5 text-indigo-600" />
              DSE &amp; CSE Live Board
            </Link>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleSyncQuotes}
            disabled={syncing}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
            {syncing ? "Syncing..." : "Sync Stock Quotes"}
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="sm"
            onClick={() => {
              setEditingItem(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Investment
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

      {/* Portfolio KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Portfolio Market Value</CardDescription>
            <CardTitle className="text-2xl font-bold">
              <BdtAmount amount={summary?.totalCurrentValue ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Cost basis: <BdtAmount amount={summary?.totalCostBasis ?? 0} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Unrealized P&amp;L</CardDescription>
            <CardTitle
              className={cn(
                "text-2xl font-bold",
                (summary?.totalUnrealizedPnl ?? 0) >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              )}
            >
              {(summary?.totalUnrealizedPnl ?? 0) >= 0 ? "+" : ""}
              <BdtAmount amount={summary?.totalUnrealizedPnl ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Realized P&amp;L: <BdtAmount amount={summary?.totalRealizedPnl ?? 0} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Dividends &amp; Interest</CardDescription>
            <CardTitle className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              <BdtAmount amount={summary?.totalDividendIncome ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Profit / coupon payouts
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Portfolio Return</CardDescription>
            <CardTitle className="font-mono text-2xl font-bold">
              {summary?.totalReturnPct ?? 0}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            {summary?.holdingsCount ?? 0} active holdings
          </CardContent>
        </Card>
      </div>

      {/* Diversification + Holdings */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Portfolio Diversification</CardTitle>
            <CardDescription>Allocation across asset classes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {summary && summary.allocationByType.length > 0 && isClient ? (
              <>
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={summary.allocationByType}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={45}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {summary.allocationByType.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={COLORS[idx % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatBDT(Number(val ?? 0))} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 text-xs">
                  {summary.allocationByType.map((item, idx) => (
                    <div key={item.name} className="flex justify-between">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                        />
                        {item.name}
                      </span>
                      <span className="font-mono font-medium">
                        {item.percentage}%
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="py-8 text-center text-xs text-slate-500">
                Add holdings to visualize diversification.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-8">
          {investments.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No investments recorded yet"
              description="Add Bank DPS, FDR, Sanchayapatra, Mutual Funds, SIPs, or DSE/CSE stock holdings to monitor returns and Net Worth."
              actionLabel="Add First Holding"
              onAction={() => {
                setEditingItem(null);
                setFormOpen(true);
              }}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {investments.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="indigo" className="uppercase text-[10px]">
                        {item.assetType.replace("_", " ")}
                        {item.exchange !== "NONE" && item.symbol
                          ? ` · ${item.exchange}:${item.symbol}`
                          : ""}
                      </Badge>
                      <Badge
                        variant={
                          item.priceSource === "MANUAL" ? "outline" : "emerald"
                        }
                        className="text-[10px]"
                      >
                        {item.priceSource === "MANUAL"
                          ? "Manual Value"
                          : item.priceSource === "OFFICIAL_FEED"
                            ? "Official Feed"
                            : "Exchange Snapshot"}
                      </Badge>
                    </div>
                    <CardTitle className="pt-1 text-base">{item.name}</CardTitle>
                    <CardDescription className="text-xs">
                      {item.institution || "Personal Holding"}
                      {item.units > 0 ? ` · ${item.units} units` : ""}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Market Value</span>
                      <span className="text-sm font-bold">
                        <BdtAmount amount={item.currentValue} />
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Return / CAGR</span>
                      <span
                        className={cn(
                          "font-mono font-semibold",
                          item.totalReturnAmount >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {item.totalReturnPct}% ({item.annualizedReturnPct}% p.a.)
                      </span>
                    </div>

                    <div className="flex justify-end gap-1 border-t border-slate-100 pt-2.5 dark:border-zinc-800">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingItem(item);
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
                        className="text-rose-600"
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <InvestmentFormDialog
        key={editingItem?.id ?? (formOpen ? "inv-open" : "inv-closed")}
        open={formOpen}
        onOpenChange={setFormOpen}
        editingItem={editingItem}
        onSaved={reload}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Remove "${deleteTarget?.name ?? ""}"?`}
        description="This permanently removes this investment holding from your portfolio and Net Worth."
        confirmLabel="Remove Holding"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
