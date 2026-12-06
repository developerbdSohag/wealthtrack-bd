"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Edit3,
  Info,
  Lock,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";
import type { CreateGoalInput } from "@/lib/validators/goal";
import type { GoalDto } from "@/services/goal-service";
import { solveRequiredMonthlySip } from "@/services/goal-service";
import { simulateWealthGrowth } from "@/services/wealth-projection";
import { GoalFormDialog } from "@/components/goals/goal-form-dialog";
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

export default function GoalsPage() {
  const { status } = useSession();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [goals, setGoals] = React.useState<GoalDto[]>([]);
  const [liveNetWorth, setLiveNetWorth] = React.useState(0);
  const [loaded, setLoaded] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = React.useState(0);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<GoalDto | null>(null);
  const [presetCat, setPresetCat] =
    React.useState<CreateGoalInput["category"]>("one_crore");
  const [deleteTarget, setDeleteTarget] = React.useState<GoalDto | null>(null);

  // Interactive Wealth Simulator state
  const [simTarget, setSimTarget] = React.useState(1_00_00_000);
  const [simCurrent, setSimCurrent] = React.useState(5_00_000);
  const [simMonthly, setSimMonthly] = React.useState(30_000);
  const [simStepUp, setSimStepUp] = React.useState(8);
  const [simReturn, setSimReturn] = React.useState(11);
  const [simYears, setSimYears] = React.useState(12);
  const [simInflation, setSimInflation] = React.useState(6.5);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    fetch("/api/goals")
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: { goals: GoalDto[]; liveNetWorth: number };
          error?: { message?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success && json.data) {
          setGoals(json.data.goals);
          setLiveNetWorth(json.data.liveNetWorth);
          setErrorMsg(null);
        } else {
          setErrorMsg(json.error?.message || "Unable to load goals.");
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Network error loading goals.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [status, refreshNonce]);

  const reload = () => setRefreshNonce((n) => n + 1);

  const simResult = React.useMemo(
    () =>
      simulateWealthGrowth({
        currentNetWorth: simCurrent,
        monthlyInvestment: simMonthly,
        annualStepUpPct: simStepUp,
        expectedAnnualReturnPct: simReturn,
        years: simYears,
        inflationPct: simInflation,
      }),
    [simCurrent, simMonthly, simStepUp, simReturn, simYears, simInflation]
  );

  const simRequiredSip = React.useMemo(
    () =>
      solveRequiredMonthlySip({
        targetAmount: simTarget,
        currentAmount: simCurrent,
        annualStepUpPct: simStepUp,
        expectedAnnualReturnPct: simReturn,
        years: simYears,
      }),
    [simTarget, simCurrent, simStepUp, simReturn, simYears]
  );

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/goals/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete goal.");
      return;
    }
    toast.success("Goal removed.");
    setDeleteTarget(null);
    reload();
  };

  if (status === "loading" || (status === "authenticated" && !loaded)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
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
          <CardTitle>Sign in to save Financial Goals &amp; ৳1 Crore Plan</CardTitle>
          <CardDescription>
            Create your ৳1 Crore wealth goal, emergency fund, retirement, or education plan synced with your live Net Worth.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button asChild variant="emerald">
            <Link href="/login">Sign In</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/#calculators">Use Public Calculator</Link>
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
            Financial Goals &amp; ৳1 Crore Wealth Planner
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Track milestones synced to your live Net Worth (<BdtAmount amount={liveNetWorth} />) and model multi-scenario SIP compounding.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingGoal(null);
              setPresetCat("one_crore");
              setFormOpen(true);
            }}
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            + ৳1 Crore Target
          </Button>
          <Button
            type="button"
            variant="emerald"
            size="sm"
            onClick={() => {
              setEditingGoal(null);
              setPresetCat("custom");
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Goal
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

      {/* Saved Goals */}
      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No financial goals created yet"
          description="Set your ৳1 Crore wealth milestone, Emergency Fund, Retirement corpus, or Education fund and track Conservative, Moderate, and Optimistic trajectories."
          actionLabel="Create ৳1 Crore Goal"
          onAction={() => {
            setEditingGoal(null);
            setPresetCat("one_crore");
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => (
            <Card key={goal.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="indigo" className="text-[10px] uppercase">
                    {goal.category.replace("_", " ")}
                  </Badge>
                  <Badge
                    variant={
                      goal.achievementLikelihood === "high_confidence"
                        ? "emerald"
                        : goal.achievementLikelihood === "moderate_track"
                          ? "amber"
                          : "rose"
                    }
                  >
                    {goal.achievementLikelihood === "high_confidence"
                      ? "High Confidence"
                      : goal.achievementLikelihood === "moderate_track"
                        ? "On Track"
                        : "Needs Boost"}
                  </Badge>
                </div>
                <CardTitle className="pt-1 text-base">{goal.title}</CardTitle>
                <CardDescription className="text-xs">
                  Target: <BdtAmount amount={goal.targetAmount} /> in{" "}
                  {goal.durationYears} yrs
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between pb-1">
                    <span>
                      Current:{" "}
                      <strong>
                        <BdtAmount amount={goal.effectiveCurrentAmount} />
                      </strong>
                    </span>
                    <span className="font-mono font-semibold">
                      {goal.currentProgressPct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${goal.currentProgressPct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Est. Moderate FV</span>
                    <span className="font-mono font-semibold">
                      <BdtAmount amount={goal.projection.finalModerate} compact />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Inflation-Adjusted</span>
                    <span className="font-mono">
                      <BdtAmount amount={goal.projection.finalInflationAdjusted} compact />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Required Monthly SIP</span>
                    <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      <BdtAmount amount={goal.requiredMonthlySip} />/mo
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-1 border-t border-slate-100 pt-2 dark:border-zinc-800">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingGoal(goal);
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
                    onClick={() => setDeleteTarget(goal)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Interactive Dynamic Wealth Calculator */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">
                Dynamic Wealth &amp; Required SIP Simulator
              </CardTitle>
              <CardDescription>
                Compare Conservative, Moderate, and Optimistic projections with annual SIP step-up and inflation adjustment.
              </CardDescription>
            </div>
            <Badge variant="amber">Estimates Only · Not Guaranteed Returns</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
            <div className="space-y-1">
              <Label htmlFor="sim-target">Goal Target (৳)</Label>
              <Input
                id="sim-target"
                type="number"
                min={1000}
                step={100000}
                value={simTarget}
                onChange={(e) => setSimTarget(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor="sim-current">Starting Wealth (৳)</Label>
                <button
                  type="button"
                  onClick={() => setSimCurrent(Math.max(0, liveNetWorth))}
                  className="text-[10px] font-medium text-emerald-600 hover:underline cursor-pointer"
                >
                  Use Net Worth
                </button>
              </div>
              <Input
                id="sim-current"
                type="number"
                min={0}
                step={50000}
                value={simCurrent}
                onChange={(e) => setSimCurrent(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="sim-monthly">Monthly Investment (৳)</Label>
              <Input
                id="sim-monthly"
                type="number"
                min={0}
                step={1000}
                value={simMonthly}
                onChange={(e) => setSimMonthly(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="sim-stepup">Annual SIP Increase (%)</Label>
              <Input
                id="sim-stepup"
                type="number"
                min={0}
                max={30}
                value={simStepUp}
                onChange={(e) => setSimStepUp(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="sim-return">Expected Return (% p.a.)</Label>
              <Input
                id="sim-return"
                type="number"
                min={2}
                max={25}
                step={0.5}
                value={simReturn}
                onChange={(e) => setSimReturn(Number(e.target.value) || 2)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="sim-years">Duration (Years)</Label>
              <Input
                id="sim-years"
                type="number"
                min={1}
                max={40}
                value={simYears}
                onChange={(e) => setSimYears(Number(e.target.value) || 1)}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="sim-inf">Inflation Rate (% p.a.)</Label>
              <Input
                id="sim-inf"
                type="number"
                min={0}
                max={15}
                step={0.5}
                value={simInflation}
                onChange={(e) => setSimInflation(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 p-3 dark:border-zinc-800">
                <p className="text-[11px] text-slate-500">Projected (Mod.)</p>
                <p className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  <BdtAmount amount={simResult.finalModerate} compact />
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3 dark:border-zinc-800">
                <p className="text-[11px] text-slate-500">Total Principal</p>
                <p className="mt-1 text-sm font-bold">
                  <BdtAmount amount={simResult.finalPrincipal} compact />
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3 dark:border-zinc-800">
                <p className="text-[11px] text-slate-500">Inflation-Adj. FV</p>
                <p className="mt-1 text-sm font-bold">
                  <BdtAmount amount={simResult.finalInflationAdjusted} compact />
                </p>
              </div>
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                  Required SIP
                </p>
                <p className="mt-1 text-sm font-bold">
                  <BdtAmount amount={simRequiredSip} />/mo
                </p>
              </div>
            </div>

            <div className="h-[240px] rounded-xl border border-slate-100 bg-slate-50/40 p-2 dark:border-zinc-800 dark:bg-zinc-950/40">
              {isClient && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={simResult.points}>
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
                    <Area
                      type="monotone"
                      dataKey="optimistic"
                      name="Optimistic"
                      stroke="#6366f1"
                      fill="#6366f1"
                      fillOpacity={0.12}
                    />
                    <Area
                      type="monotone"
                      dataKey="moderate"
                      name="Moderate"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={0.22}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="conservative"
                      name="Conservative"
                      stroke="#f59e0b"
                      fill="transparent"
                      strokeDasharray="4 4"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
        <Info className="h-3.5 w-3.5 shrink-0 text-amber-500" />
        All wealth projections, compounding curves, and achievement likelihood labels are mathematical estimates and do not guarantee investment returns.
      </p>

      <GoalFormDialog
        key={editingGoal?.id ?? `${presetCat}-${formOpen ? "open" : "closed"}`}
        open={formOpen}
        onOpenChange={setFormOpen}
        editingGoal={editingGoal}
        presetCategory={presetCat}
        onSaved={reload}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete goal "${deleteTarget?.title ?? ""}"?`}
        description="This permanently removes this financial goal from your wealth planner."
        confirmLabel="Delete Goal"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
