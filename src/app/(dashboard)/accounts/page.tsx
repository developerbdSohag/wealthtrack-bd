"use client";

import * as React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  Archive,
  ArchiveRestore,
  Banknote,
  Building2,
  CreditCard,
  Edit3,
  Lock,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { ACCOUNT_TYPES } from "@/config/categories";
import type { AccountDto, AccountsSummary } from "@/services/account-service";
import type { AccountType } from "@/models/Account";
import { AccountFormDialog } from "@/components/accounts/account-form-dialog";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const TYPE_META: Record<
  AccountType,
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeClass: string }
> = {
  cash: {
    label: "Cash",
    icon: Banknote,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
  },
  bank: {
    label: "Bank",
    icon: Building2,
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-900",
  },
  bkash: {
    label: "bKash",
    icon: Smartphone,
    badgeClass: "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300 dark:border-pink-900",
  },
  nagad: {
    label: "Nagad",
    icon: Smartphone,
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-900",
  },
  rocket: {
    label: "Rocket",
    icon: Smartphone,
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-900",
  },
  mfs: {
    label: "MFS",
    icon: Smartphone,
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900",
  },
  credit_card: {
    label: "Credit Card",
    icon: CreditCard,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900",
  },
};

export default function AccountsPage() {
  const { status } = useSession();
  const [accounts, setAccounts] = React.useState<AccountDto[]>([]);
  const [summary, setSummary] = React.useState<AccountsSummary | null>(null);
  const [loaded, setLoaded] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [typeFilter, setTypeFilter] = React.useState<AccountType | "all">("all");
  const [includeArchived, setIncludeArchived] = React.useState(false);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingAccount, setEditingAccount] = React.useState<AccountDto | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AccountDto | null>(null);
  const [refreshNonce, setRefreshNonce] = React.useState(0);

  React.useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    fetch(`/api/accounts?includeArchived=${includeArchived ? "true" : "false"}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: { accounts: AccountDto[]; summary: AccountsSummary };
          error?: { message?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success && json.data) {
          setAccounts(json.data.accounts);
          setSummary(json.data.summary);
          setErrorMsg(null);
        } else {
          setErrorMsg(json.error?.message || "Unable to load accounts.");
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Network error loading accounts.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [status, includeArchived, refreshNonce]);

  const reload = () => setRefreshNonce((n) => n + 1);

  const handleToggleArchive = async (acc: AccountDto) => {
    const res = await fetch(`/api/accounts/${acc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: !acc.isArchived }),
    });
    if (!res.ok) {
      toast.error("Failed to update archive status.");
      return;
    }
    toast.success(acc.isArchived ? "Account restored." : "Account archived.");
    reload();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/accounts/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to delete account.");
      return;
    }
    toast.success("Account deleted.");
    setDeleteTarget(null);
    reload();
  };

  const filteredAccounts = React.useMemo(() => {
    if (typeFilter === "all") return accounts;
    return accounts.filter((a) => a.type === typeFilter);
  }, [accounts, typeFilter]);

  if (status === "loading" || (status === "authenticated" && !loaded)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (status !== "authenticated") {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <Lock className="mb-2 h-6 w-6 text-emerald-600" />
          <CardTitle>Sign in to manage Accounts &amp; MFS</CardTitle>
          <CardDescription>
            Connect your Cash, Bank, bKash, Nagad, Rocket, and Credit Card accounts securely under your personal MongoDB workspace.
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
            Accounts &amp; Mobile Financial Services
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Manage Cash, Bank deposits, bKash, Nagad, Rocket, MFS wallets, and Credit Cards.
          </p>
        </div>

        <Button
          type="button"
          variant="emerald"
          onClick={() => {
            setEditingAccount(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Account
        </Button>
      </div>

      {errorMsg && (
        <Card className="border-amber-300 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30">
          <CardContent className="py-4 text-sm text-amber-900 dark:text-amber-200">
            {errorMsg}
          </CardContent>
        </Card>
      )}

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Liquid Cash, Bank &amp; MFS</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              <BdtAmount amount={summary?.totalLiquidAssets ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500 dark:text-zinc-400">
            {summary?.activeCount ?? 0} active accounts
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Credit Card Outstanding</CardDescription>
            <CardTitle className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              <BdtAmount amount={summary?.totalCreditCardDue ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500 dark:text-zinc-400">
            Short-term card liabilities
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Net Liquid Position</CardDescription>
            <CardTitle className="text-2xl font-bold">
              <BdtAmount amount={summary?.netAccountBalance ?? 0} />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500 dark:text-zinc-400">
            Liquid assets minus credit card dues
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTypeFilter("all")}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
              typeFilter === "all"
                ? "border-slate-900 bg-slate-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            )}
          >
            All
          </button>
          {ACCOUNT_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                typeFilter === t.id
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-400 cursor-pointer">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="h-4 w-4 rounded accent-emerald-600"
          />
          Show archived ({summary?.archivedCount ?? 0})
        </label>
      </div>

      {/* Accounts List */}
      {filteredAccounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No accounts added yet"
          description="Create your Cash wallet, Bank account, bKash, Nagad, Rocket, or Credit Card to begin tracking real balances."
          actionLabel="Add First Account"
          onAction={() => {
            setEditingAccount(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAccounts.map((acc) => {
            const meta = TYPE_META[acc.type];
            const Icon = meta.icon;
            const utilizationPct =
              acc.type === "credit_card" && acc.creditLimit && acc.creditLimit > 0
                ? Math.min(100, Math.round((acc.balance / acc.creditLimit) * 100))
                : null;

            return (
              <Card
                key={acc.id}
                className={cn(acc.isArchived && "opacity-70 border-dashed")}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        meta.badgeClass
                      )}
                    >
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                    <div className="flex items-center gap-1">
                      {!acc.includeInNetWorth && (
                        <Badge variant="outline" className="text-[10px]">
                          Excluded
                        </Badge>
                      )}
                      {acc.isArchived && (
                        <Badge variant="amber" className="text-[10px]">
                          Archived
                        </Badge>
                      )}
                    </div>
                  </div>
                  <CardTitle className="pt-2 text-base">{acc.name}</CardTitle>
                  <CardDescription className="text-xs">
                    {[acc.institution, acc.accountNumberMasked]
                      .filter(Boolean)
                      .join(" · ") || acc.currency}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      {acc.type === "credit_card" ? "Outstanding Due" : "Balance"}
                    </p>
                    <p
                      className={cn(
                        "text-xl font-bold",
                        acc.type === "credit_card"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-slate-900 dark:text-zinc-50"
                      )}
                    >
                      <BdtAmount amount={acc.balance} showDecimals />
                    </p>
                  </div>

                  {utilizationPct !== null && acc.creditLimit !== null && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Limit Utilization</span>
                        <span className="font-mono">
                          {utilizationPct}% of <BdtAmount amount={acc.creditLimit} compact />
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                        <div
                          className={cn(
                            "h-full rounded-full",
                            utilizationPct >= 80
                              ? "bg-rose-500"
                              : utilizationPct >= 50
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                          )}
                          style={{ width: `${utilizationPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-3 dark:border-zinc-800">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingAccount(acc);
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
                      onClick={() => handleToggleArchive(acc)}
                    >
                      {acc.isArchived ? (
                        <>
                          <ArchiveRestore className="h-3.5 w-3.5" />
                          Restore
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5" />
                          Archive
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 hover:text-rose-700 dark:text-rose-400"
                      onClick={() => setDeleteTarget(acc)}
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

      <AccountFormDialog
        key={editingAccount?.id ?? (formOpen ? "create-open" : "create-closed")}
        open={formOpen}
        onOpenChange={setFormOpen}
        editingAccount={editingAccount}
        onSaved={reload}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete "${deleteTarget?.name ?? ""}"?`}
        description="This permanently removes the account from MongoDB. Consider archiving instead if you want to preserve historical records."
        confirmLabel="Delete Account"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
