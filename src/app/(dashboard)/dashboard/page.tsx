"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Database,
  Lock,
  Sparkles,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { BdtAmount } from "@/components/shared/bdt-amount";

const KPI_TITLES = [
  "Total Net Worth",
  "Monthly Income",
  "Monthly Expenses",
  "Monthly Savings Rate",
  "Total Investments",
  "Total Liabilities",
] as const;

function DashboardContent() {
  const searchParams = useSearchParams();
  const activeModule = searchParams.get("module");
  const [showSkeletons, setShowSkeletons] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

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
            Zero hardcoded demo balances — live figures populate from MongoDB once Phases 3–8 are connected.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowSkeletons((prev) => !prev)}
          >
            {showSkeletons ? "Show Empty State" : "Preview Skeletons"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setConfirmOpen(true)}
          >
            Test Confirm Dialog
          </Button>
        </div>
      </div>

      {/* KPI Grid (0 BDT until DB accounts/transactions exist) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {KPI_TITLES.map((title) => (
          <Card key={title}>
            <CardHeader className="pb-2">
              <CardDescription>{title}</CardDescription>
              {showSkeletons ? (
                <Skeleton className="mt-1 h-8 w-36" />
              ) : (
                <CardTitle className="text-2xl font-bold">
                  {title === "Monthly Savings Rate" ? (
                    <span className="font-mono">0.0%</span>
                  ) : (
                    <BdtAmount amount={0} />
                  )}
                </CardTitle>
              )}
            </CardHeader>
            <CardContent>
              {showSkeletons ? (
                <Skeleton className="h-4 w-44" />
              ) : (
                <span className="text-xs text-slate-500 dark:text-zinc-400">
                  Awaiting live database records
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
            title="Your WealthTrack BD ledger is clean and ready"
            description="To enforce strict data integrity, no synthetic balances or fake DSE/CSE stock returns are preloaded. Complete Phase 3 (Auth) and Phase 4 (Accounts) to connect MongoDB and record real transactions."
            actionLabel="Open Public Calculators"
            actionHref="/#calculators"
          />
        </div>

        <Card className="lg:col-span-5">
          <CardHeader>
            <Badge variant="indigo" className="w-fit">
              <Sparkles className="h-3 w-3" />
              Workspace Readiness
            </Badge>
            <CardTitle className="pt-1">Next Activation Steps</CardTitle>
            <CardDescription>
              Prepare your environment before Phase 3 authentication.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Phase 1 &amp; Phase 2 UI/UX Design System completed.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <span>
                Configure <code className="font-mono text-xs">MONGODB_URI</code> in{" "}
                <code className="font-mono text-xs">.env.local</code> &amp; Vercel.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <span>
                Phase 3 adds Auth.js (Google OAuth + Credentials) &amp; user isolation.
              </span>
            </div>
            <div className="pt-2">
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href="/api/health">Inspect /api/health JSON</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Verify Reusable Confirmation Dialog"
        description="This accessible Radix Dialog primitive will protect destructive actions such as deleting accounts, transactions, or tax profiles."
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
