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
  ArrowLeftRight,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  Plus,
  Repeat,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/config/categories";
import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";
import {
  exportTransactionsCsv,
  exportTransactionsExcel,
  exportTransactionsPdf,
} from "@/lib/exports/transactions-export";
import type { AccountDto } from "@/services/account-service";
import type {
  TransactionDto,
  TransactionsAnalytics,
} from "@/services/transaction-service";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { EmptyState } from "@/components/shared/empty-state";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const emptySubscribe = () => () => {};

const EMPTY_ANALYTICS: TransactionsAnalytics = {
  totalIncome: 0,
  totalExpense: 0,
  netCashflow: 0,
  savingsRatePct: 0,
  transferVolume: 0,
  monthlySeries: [],
  expenseByCategory: [],
};

export default function TransactionsPage() {
  const { status } = useSession();
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [accounts, setAccounts] = React.useState<AccountDto[]>([]);
  const [transactions, setTransactions] = React.useState<TransactionDto[]>([]);
  const [analytics, setAnalytics] = React.useState<TransactionsAnalytics>(EMPTY_ANALYTICS);
  const [dueRecurringCount, setDueRecurringCount] = React.useState(0);
  const [loaded, setLoaded] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Filters
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [accountFilter, setAccountFilter] = React.useState("all");
  const [yearFilter, setYearFilter] = React.useState("all");
  const [monthFilter, setMonthFilter] = React.useState("all");

  // Modals
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<TransactionDto | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<TransactionDto | null>(null);
  const [refreshNonce, setRefreshNonce] = React.useState(0);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    const params = new URLSearchParams();
    if (typeFilter !== "all") params.set("type", typeFilter);
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    if (accountFilter !== "all") params.set("accountId", accountFilter);
    if (yearFilter !== "all") params.set("year", yearFilter);
    if (monthFilter !== "all") params.set("month", monthFilter);
    if (search.trim()) params.set("search", search.trim());

    Promise.all([
      fetch("/api/accounts").then((r) => r.json()),
      fetch(`/api/transactions?${params.toString()}`).then((r) => r.json()),
    ])
      .then(([accJson, txJson]) => {
        if (cancelled) return;
        if (accJson?.success && accJson.data) {
          setAccounts(accJson.data.accounts ?? []);
        }
        if (txJson?.success && txJson.data) {
          setTransactions(txJson.data.transactions ?? []);
          setAnalytics(txJson.data.analytics ?? EMPTY_ANALYTICS);
          setDueRecurringCount(txJson.data.dueRecurringCount ?? 0);
          setErrorMsg(null);
        } else {
          setErrorMsg(txJson?.error?.message || "Unable to load transactions.");
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Network error loading transactions.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [
    status,
    typeFilter,
    categoryFilter,
    accountFilter,
    yearFilter,
    monthFilter,
    search,
    refreshNonce,
  ]);

  const reload = () => setRefreshNonce((n) => n + 1);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/transactions/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete transaction.");
      return;
    }
    toast.success("Transaction deleted and account balance restored.");
    setDeleteTarget(null);
    reload();
  };

  const handleProcessRecurring = async () => {
    const res = await fetch("/api/transactions/recurring", { method: "POST" });
    const json = (await res.json()) as {
      success: boolean;
      data?: { processedCount: number };
    };
    if (!res.ok || !json.success) {
      toast.error("Failed to process recurring entries.");
      return;
    }
    toast.success(`Posted ${json.data?.processedCount ?? 0} recurring transaction(s).`);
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
          <CardTitle>Sign in to track Income, Expenses &amp; Transfers</CardTitle>
          <CardDescription>
            Record daily cash flow across Cash, Bank, bKash, Nagad, Rocket, and Credit Cards with CSV, PDF, and Excel exports.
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
            Income, Expense &amp; Transfer Ledger
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Track daily cash flow, recurring bills, and internal transfers without double-counting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dueRecurringCount > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleProcessRecurring}
            >
              <Repeat className="h-3.5 w-3.5 text-indigo-600" />
              Post {dueRecurringCount} Due Recurring
            </Button>
          )}
          <Button
            type="button"
            variant="emerald"
            onClick={() => {
              if (accounts.length === 0) {
                toast.info("Create an account first in Accounts & MFS.");
                return;
              }
              setEditingTx(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Transaction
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

      {/* KPI Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Income</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              <BdtAmount amount={analytics.totalIncome} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Excludes internal transfers
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Expenses</CardDescription>
            <CardTitle className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              <BdtAmount amount={analytics.totalExpense} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Across filtered period
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Net Cash Flow</CardDescription>
            <CardTitle className="text-2xl font-bold">
              <BdtAmount amount={analytics.netCashflow} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Savings Rate: <span className="font-mono font-semibold">{analytics.savingsRatePct}%</span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Internal Transfers</CardDescription>
            <CardTitle className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              <BdtAmount amount={analytics.transferVolume} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Not counted as income/expense
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      {analytics.monthlySeries.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="text-base">Monthly Income vs. Expenses</CardTitle>
            </CardHeader>
            <CardContent className="h-[240px]">
              {isClient && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      width={58}
                      tickFormatter={(v: number) => formatCompactBDT(v)}
                    />
                    <Tooltip
                      formatter={(val) => formatBDT(Number(val ?? 0))}
                      contentStyle={{ borderRadius: "10px", fontSize: "12px" }}
                    />
                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Expense Category Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {analytics.expenseByCategory.length === 0 ? (
                <p className="text-xs text-slate-500">No expenses in current filter.</p>
              ) : (
                analytics.expenseByCategory.slice(0, 6).map((item) => (
                  <div key={item.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{item.category}</span>
                      <span className="font-mono text-slate-600 dark:text-zinc-300">
                        <BdtAmount amount={item.amount} /> ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-rose-500"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search, Filters & Export Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search description or category..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Filter by transaction type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            >
              <option value="all">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            >
              <option value="all">All Categories</option>
              {INCOME_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c} (Income)
                </option>
              ))}
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c} (Expense)
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by account"
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
            >
              <option value="all">All Accounts</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                aria-label="Filter by year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value="all">All Years</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>
              <select
                aria-label="Filter by month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                disabled={yearFilter === "all"}
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <option value="all">Month</option>
                {Array.from({ length: 12 }, (_, idx) => (
                  <option key={idx + 1} value={String(idx + 1)}>
                    {idx + 1}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-zinc-800">
            <Badge variant="outline" className="text-xs">
              {transactions.length} matching transactions
            </Badge>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={transactions.length === 0}
                onClick={() => exportTransactionsCsv(transactions)}
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={transactions.length === 0}
                onClick={async () => {
                  await exportTransactionsExcel(transactions);
                  toast.success("Excel workbook downloaded.");
                }}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                Excel
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={transactions.length === 0}
                onClick={async () => {
                  await exportTransactionsPdf(transactions, analytics);
                  toast.success("PDF ledger downloaded.");
                }}
              >
                <FileText className="h-3.5 w-3.5 text-rose-600" />
                PDF
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ledger Table */}
      {transactions.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title={
            accounts.length === 0
              ? "Add an Account before recording transactions"
              : "No transactions match your current view"
          }
          description={
            accounts.length === 0
              ? "Create your Cash, Bank, bKash, Nagad, or Credit Card account first so transactions update balances automatically."
              : "Record an income, daily expense, or account-to-account transfer to build your live financial ledger."
          }
          actionLabel={accounts.length === 0 ? "Go to Accounts" : "Record Transaction"}
          actionHref={accounts.length === 0 ? "/accounts" : undefined}
          onAction={
            accounts.length === 0
              ? undefined
              : () => {
                  setEditingTx(null);
                  setFormOpen(true);
                }
          }
        />
      ) : (
        <TransactionsTable
          data={transactions}
          onEdit={(tx) => {
            setEditingTx(tx);
            setFormOpen(true);
          }}
          onDelete={(tx) => setDeleteTarget(tx)}
        />
      )}

      <TransactionFormDialog
        key={editingTx?.id ?? (formOpen ? "tx-new-open" : "tx-new-closed")}
        open={formOpen}
        onOpenChange={setFormOpen}
        accounts={accounts}
        editingTransaction={editingTx}
        onSaved={reload}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete this transaction?"
        description="Deleting this entry will automatically reverse its balance impact on the associated account(s)."
        confirmLabel="Delete & Revert Balance"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
