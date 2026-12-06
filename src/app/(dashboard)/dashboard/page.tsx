"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  CheckCircle2,
  Database,
  Lock,
  Sparkles,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import type { AccountsSummary } from "@/services/account-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { BdtAmount } from "@/components/shared/bdt-amount";

function DashboardContent() {
  const { status } = useSession();
  const searchParams = useSearchParams();
  const activeModule = searchParams.get("module");

  const [showSkeletons, setShowSkeletons] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [accountSummary, setAccountSummary] = React.useState<AccountsSummary | null>(null);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/accounts")
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: { summary: AccountsSummary };
        };
        if (!cancelled && res.ok && json.success && json.data) {
          setAccountSummary(json.data.summary);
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
      value: accountSummary?.netAccountBalance ?? 0,
      note: accountSummary
        ? `${accountSummary.activeCount} active accounts`
        : "From live accounts & investments",
      isRate: false,
    },
    {
      title: "Liquid Cash, Bank & MFS",
      value: accountSummary?.totalLiquidAssets ?? 0,
      note: "Cash, Bank, bKash, Nagad & Rocket",
      isRate: false,
    },
    {
      title: "Monthly Income",
      value: 0,
      note: "Ledger connects in Phase 5",
      isRate: false,
    },
    {
      title: "Monthly Expenses",
      value: 0,
      note: "Ledger connects in Phase 5",
      isRate: false,
    },
    {
      title: "Monthly Savings Rate",
      value: 0,
      note: "Calculated from income & expenses",
      isRate: true,
    },
    {
      title: "Total Liabilities",
      value: accountSummary?.totalCreditCardDue ?? 0,
      note: "Credit card dues (+ loans in Phase 7)",
      isRate: false,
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
            <Link href="/accounts">Manage Accounts</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowSkeletons((prev) => !prev)}
          >
            {showSkeletons ? "Show Values" : "Preview Skeletons"}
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
                  {kpi.isRate ? (
                    <span className="font-mono">0.0%</span>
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

      {/* Onboarding & Empty State */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EmptyState
            icon={Wallet}
            title={
              accountSummary && accountSummary.activeCount > 0
                ? `${accountSummary.activeCount} account(s) connected`
                : "Set up your Bangladesh Accounts & MFS"
            }
            description="Add Cash, Bank accounts, bKash, Nagad, Rocket, and Credit Cards in the Accounts module. Phase 5 will link daily Income, Expense, and zero-double-count Transfers directly to these accounts."
            actionLabel="Open Accounts & MFS"
            actionHref="/accounts"
          />
        </div>

        <Card className="lg:col-span-5">
          <CardHeader>
            <Badge variant="indigo" className="w-fit">
              <Sparkles className="h-3 w-3" />
              Workspace Readiness
            </Badge>
            <CardTitle className="pt-1">Platform Status</CardTitle>
            <CardDescription>
              Phases 1–4 implemented with MongoDB &amp; Auth.js v5.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Phase 4 Account &amp; MFS management live at /accounts.</span>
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
                Phase 5 adds Income, Expense &amp; Transfer ledger with CSV/PDF/Excel exports.
              </span>
            </div>
            <div className="flex gap-2 pt-2">
              <Button asChild variant="outline" size="sm" className="flex-1">
                <Link href="/api/health">Inspect /api/health</Link>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmOpen(true)}
              >
                Dialog Test
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Verify Reusable Confirmation Dialog"
        description="This accessible Radix Dialog primitive protects destructive actions across Accounts, Transactions, and Tax Profiles."
        confirmLabel="Looks Good"
        onConfirm={() => toast.success("Confirmation dialog verified!")}
      />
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
