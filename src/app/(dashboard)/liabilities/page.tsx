"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  BellRing,
  CheckCircle2,
  CreditCard,
  Edit3,
  Landmark,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { formatBDT } from "@/lib/formatters/bdt";
import {
  simulateDebtRepayment,
  type LiabilityDto,
  type ManualAssetDto,
  type NetWorthSummary,
} from "@/services/liability-service";
import { AssetFormDialog } from "@/components/liabilities/asset-form-dialog";
import { LiabilityFormDialog } from "@/components/liabilities/liability-form-dialog";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

const emptySubscribe = () => () => {};
const PIE_COLORS = ["#10b981", "#6366f1", "#f59e0b", "#0ea5e9"];

const TYPE_LABELS: Record<LiabilityDto["type"], string> = {
  personal_loan: "Personal Loan",
  home_loan: "Home Loan",
  car_loan: "Car Loan",
  credit_card: "Credit Card",
  informal_borrowed: "Informal Borrowing",
  lent_to_others: "Money Lent",
};

export default function LiabilitiesPage() {
  const { status } = useSession();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [summary, setSummary] = React.useState<NetWorthSummary | null>(null);
  const [liabilities, setLiabilities] = React.useState<LiabilityDto[]>([]);
  const [assets, setAssets] = React.useState<ManualAssetDto[]>([]);
  const [loaded, setLoaded] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = React.useState(0);

  const [liabDialogOpen, setLiabDialogOpen] = React.useState(false);
  const [editingLiab, setEditingLiab] = React.useState<LiabilityDto | null>(null);
  const [assetDialogOpen, setAssetDialogOpen] = React.useState(false);
  const [deleteLiab, setDeleteLiab] = React.useState<LiabilityDto | null>(null);
  const [deleteAsset, setDeleteAsset] = React.useState<ManualAssetDto | null>(null);

  // Debt payoff calculator state
  const [calcBalance, setCalcBalance] = React.useState(5_00_000);
  const [calcRate, setCalcRate] = React.useState(12);
  const [calcEmi, setCalcEmi] = React.useState(14_000);
  const [calcExtra, setCalcExtra] = React.useState(4_000);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    fetch("/api/net-worth")
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: {
            summary: NetWorthSummary;
            liabilities: LiabilityDto[];
            assets: ManualAssetDto[];
          };
          error?: { message?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success && json.data) {
          setSummary(json.data.summary);
          setLiabilities(json.data.liabilities);
          setAssets(json.data.assets);
          setErrorMsg(null);
        } else {
          setErrorMsg(json.error?.message || "Unable to load net worth.");
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Network error loading net worth.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [status, refreshNonce]);

  const reload = () => setRefreshNonce((n) => n + 1);

  const payoffSim = React.useMemo(
    () =>
      simulateDebtRepayment({
        outstanding: calcBalance,
        annualRatePct: calcRate,
        emiAmount: calcEmi,
        extraMonthlyPayment: calcExtra,
      }),
    [calcBalance, calcRate, calcEmi, calcExtra]
  );

  const handleRecordPayment = async (item: LiabilityDto) => {
    const payAmount = item.emiAmount > 0 ? item.emiAmount : item.outstandingAmount;
    const res = await fetch(`/api/liabilities/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentAmount: payAmount }),
    });
    if (!res.ok) {
      toast.error("Failed to record payment.");
      return;
    }
    toast.success(`Recorded ${formatBDT(payAmount)} payment on ${item.title}.`);
    reload();
  };

  const handleDeleteLiability = async () => {
    if (!deleteLiab) return;
    const res = await fetch(`/api/liabilities/${deleteLiab.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete record.");
      return;
    }
    toast.success("Record deleted.");
    setDeleteLiab(null);
    reload();
  };

  const handleDeleteAsset = async () => {
    if (!deleteAsset) return;
    const res = await fetch(`/api/assets/${deleteAsset.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete asset.");
      return;
    }
    toast.success("Asset removed.");
    setDeleteAsset(null);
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
          <CardTitle>Sign in to track Assets, Loans &amp; Net Worth</CardTitle>
          <CardDescription>
            Manage Home/Car/Personal loans, EMI schedules, informal borrowing, money lent, and physical assets in one unified Net Worth view.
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
            Assets, Loans &amp; Net Worth
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Track loans, EMI schedules, money lent, physical assets, and automatic Net Worth.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAssetDialogOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add Physical Asset
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="sm"
            onClick={() => {
              setEditingLiab(null);
              setLiabDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Loan / Lending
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

      {/* Payment Reminders */}
      {summary && summary.upcomingReminders.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-amber-900 dark:text-amber-200">
              <BellRing className="h-4 w-4" />
              Upcoming EMI &amp; Payment Reminders ({summary.upcomingDueCount})
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {summary.upcomingReminders.map((rem) => (
              <div
                key={rem.id}
                className="flex items-center justify-between rounded-lg border border-amber-200/80 bg-white/80 px-3 py-2 text-xs dark:border-amber-900/50 dark:bg-zinc-900"
              >
                <div>
                  <p className="font-semibold">{rem.title}</p>
                  <p className="text-slate-500">
                    {rem.daysRemaining < 0
                      ? `Overdue by ${Math.abs(rem.daysRemaining)}d`
                      : rem.daysRemaining === 0
                        ? "Due today"
                        : `Due in ${rem.daysRemaining}d`}{" "}
                    · {rem.counterparty}
                  </p>
                </div>
                <span className="font-mono font-bold text-rose-600">
                  <BdtAmount amount={rem.emiAmount || rem.outstandingAmount} />
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Net Worth Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Assets</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              <BdtAmount amount={summary?.totalAssets ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Liquid + Physical + Money Lent
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Liabilities</CardDescription>
            <CardTitle className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              <BdtAmount amount={summary?.totalLiabilities ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Loans + Credit Card dues
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Net Worth</CardDescription>
            <CardTitle className="text-2xl font-bold">
              <BdtAmount amount={summary?.netWorth ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Assets minus Liabilities
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Money Lent (Receivable)</CardDescription>
            <CardTitle className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              <BdtAmount amount={summary?.receivablesLent ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Counted in Total Assets
          </CardContent>
        </Card>
      </div>

      {/* Loans & Borrowing + Asset Allocation */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-base font-semibold">Loans, Credit Dues &amp; Lending</h2>
          {liabilities.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No loans, borrowings, or lending records"
              description="Add Home, Car, or Personal loans, informal borrowings, or money lent to others to track EMIs and Net Worth."
              actionLabel="Add Record"
              onAction={() => {
                setEditingLiab(null);
                setLiabDialogOpen(true);
              }}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {liabilities.map((item) => {
                const isReceivable = item.type === "lent_to_others";
                const paidPct =
                  item.principalAmount > 0
                    ? Math.min(
                        100,
                        Math.round(
                          ((item.principalAmount - item.outstandingAmount) /
                            item.principalAmount) *
                            100
                        )
                      )
                    : 0;

                return (
                  <Card key={item.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={isReceivable ? "indigo" : "rose"}>
                          {TYPE_LABELS[item.type]}
                        </Badge>
                        <Badge
                          variant={item.status === "settled" ? "emerald" : "outline"}
                        >
                          {item.status === "settled" ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Settled
                            </>
                          ) : (
                            "Active"
                          )}
                        </Badge>
                      </div>
                      <CardTitle className="pt-1 text-base">{item.title}</CardTitle>
                      <CardDescription className="text-xs">
                        {item.counterparty} · {item.interestRatePct}% p.a.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between text-xs">
                        <span>Outstanding</span>
                        <span className="font-mono font-bold">
                          <BdtAmount amount={item.outstandingAmount} />
                        </span>
                      </div>
                      {item.emiAmount > 0 && (
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>Monthly EMI</span>
                          <span className="font-mono">
                            <BdtAmount amount={item.emiAmount} />
                          </span>
                        </div>
                      )}
                      {item.principalAmount > 0 && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${paidPct}%` }}
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2.5 dark:border-zinc-800">
                        {item.status === "active" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleRecordPayment(item)}
                          >
                            Record {item.emiAmount > 0 ? "EMI" : "Payoff"}
                          </Button>
                        )}
                        <div className="ml-auto flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditingLiab(item);
                              setLiabDialogOpen(true);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-rose-600"
                            onClick={() => setDeleteLiab(item)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Asset Allocation</CardTitle>
              <CardDescription>Breakdown of your gross assets</CardDescription>
            </CardHeader>
            <CardContent>
              {summary && summary.allocation.length > 0 && isClient ? (
                <div className="h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={summary.allocation}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {summary.allocation.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => formatBDT(Number(val ?? 0))} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-8 text-center text-xs text-slate-500">
                  Add accounts or assets to visualize allocation.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Physical &amp; Fixed Assets</CardTitle>
                <CardDescription>Gold, Real Estate, Land</CardDescription>
              </div>
              <Landmark className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent className="space-y-2.5">
              {assets.length === 0 ? (
                <p className="text-xs text-slate-500">No physical assets added yet.</p>
              ) : (
                assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-zinc-800"
                  >
                    <div>
                      <p className="font-medium">{asset.name}</p>
                      <p className="uppercase text-[10px] text-slate-400">
                        {asset.category.replace("_", " ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">
                        <BdtAmount amount={asset.currentValue} />
                      </span>
                      <button
                        type="button"
                        aria-label="Delete asset"
                        onClick={() => setDeleteAsset(asset)}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Debt Repayment Calculator */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Debt Repayment &amp; Prepayment Calculator
          </CardTitle>
          <CardDescription>
            Simulate how extra monthly payments reduce your loan tenure and total interest cost.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
            <div className="space-y-1">
              <Label htmlFor="debt-bal">Loan Balance (৳)</Label>
              <Input
                id="debt-bal"
                type="number"
                min={0}
                step={25000}
                value={calcBalance}
                onChange={(e) => setCalcBalance(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="debt-rate">Annual Rate (%)</Label>
              <Input
                id="debt-rate"
                type="number"
                min={0}
                max={40}
                step={0.5}
                value={calcRate}
                onChange={(e) => setCalcRate(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="debt-emi">Monthly EMI (৳)</Label>
              <Input
                id="debt-emi"
                type="number"
                min={0}
                step={500}
                value={calcEmi}
                onChange={(e) => setCalcEmi(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="debt-extra">Extra Monthly Payment (৳)</Label>
              <Input
                id="debt-extra"
                type="number"
                min={0}
                step={500}
                value={calcExtra}
                onChange={(e) => setCalcExtra(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
              <p className="text-xs text-slate-500">Payoff Timeline</p>
              <p className="mt-1 text-lg font-bold font-mono">
                {payoffSim.acceleratedMonths} mo
              </p>
              <p className="text-[11px] text-emerald-600">
                {payoffSim.monthsSaved} months saved
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
              <p className="text-xs text-slate-500">Interest Saved</p>
              <p className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                <BdtAmount amount={payoffSim.interestSaved} />
              </p>
              <p className="text-[11px] text-slate-500">
                vs <BdtAmount amount={payoffSim.baseTotalInterest} />
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-zinc-800">
              <p className="text-xs text-slate-500">Accelerated Interest</p>
              <p className="mt-1 text-lg font-bold">
                <BdtAmount amount={payoffSim.acceleratedTotalInterest} />
              </p>
              <p className="text-[11px] text-slate-500">Total interest cost</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <LiabilityFormDialog
        key={editingLiab?.id ?? (liabDialogOpen ? "liab-open" : "liab-closed")}
        open={liabDialogOpen}
        onOpenChange={setLiabDialogOpen}
        editingItem={editingLiab}
        onSaved={reload}
      />

      <AssetFormDialog
        key={assetDialogOpen ? "asset-open" : "asset-closed"}
        open={assetDialogOpen}
        onOpenChange={setAssetDialogOpen}
        onSaved={reload}
      />

      <ConfirmDialog
        open={Boolean(deleteLiab)}
        onOpenChange={(open) => {
          if (!open) setDeleteLiab(null);
        }}
        title={`Delete "${deleteLiab?.title ?? ""}"?`}
        description="This permanently removes the loan or lending record from MongoDB."
        confirmLabel="Delete Record"
        destructive
        onConfirm={handleDeleteLiability}
      />

      <ConfirmDialog
        open={Boolean(deleteAsset)}
        onOpenChange={(open) => {
          if (!open) setDeleteAsset(null);
        }}
        title={`Remove asset "${deleteAsset?.name ?? ""}"?`}
        description="This permanently removes this physical asset from your Net Worth calculation."
        confirmLabel="Remove Asset"
        destructive
        onConfirm={handleDeleteAsset}
      />
    </div>
  );
}
