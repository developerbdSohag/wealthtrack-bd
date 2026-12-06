"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { toast } from "sonner";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/config/categories";
import {
  createTransactionSchema,
  type CreateTransactionInput,
} from "@/lib/validators/transaction";
import type { AccountDto } from "@/services/account-service";
import type { TransactionDto } from "@/services/transaction-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: AccountDto[];
  editingTransaction: TransactionDto | null;
  onSaved: () => void;
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  accounts,
  editingTransaction,
  onSaved,
}: TransactionFormDialogProps) {
  const isEditing = Boolean(editingTransaction);
  const todayIso = new Date().toISOString().slice(0, 10);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateTransactionInput>({
    resolver: zodResolver(createTransactionSchema) as never,
    defaultValues: editingTransaction
      ? {
          type: editingTransaction.type,
          amount: editingTransaction.amount,
          date: editingTransaction.date.slice(0, 10),
          accountId: editingTransaction.accountId,
          toAccountId: editingTransaction.toAccountId ?? "",
          category: editingTransaction.category,
          subcategory: editingTransaction.subcategory,
          description: editingTransaction.description,
          isRecurring: editingTransaction.isRecurring,
          recurringFrequency: editingTransaction.recurringFrequency ?? undefined,
        }
      : {
          type: "expense",
          amount: 0,
          date: todayIso,
          accountId: accounts[0]?.id ?? "",
          toAccountId: accounts[1]?.id ?? "",
          category: EXPENSE_CATEGORIES[0],
          subcategory: "",
          description: "",
          isRecurring: false,
          recurringFrequency: "monthly",
        },
  });

  const txType = useWatch({ control, name: "type" });
  const isRecurring = useWatch({ control, name: "isRecurring" });

  const categoryOptions =
    txType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (nextType: "income" | "expense" | "transfer") => {
    setValue("type", nextType);
    if (nextType === "income") {
      setValue("category", INCOME_CATEGORIES[0]);
    } else if (nextType === "expense") {
      setValue("category", EXPENSE_CATEGORIES[0]);
    } else {
      setValue("category", "Internal Transfer");
    }
  };

  const onSubmit = async (values: CreateTransactionInput) => {
    const endpoint = isEditing
      ? `/api/transactions/${editingTransaction!.id}`
      : "/api/transactions";
    const method = isEditing ? "PATCH" : "POST";

    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    const json = (await response.json()) as {
      success: boolean;
      error?: { message?: string };
    };

    if (!response.ok || !json.success) {
      toast.error(json.error?.message || "Unable to save transaction.");
      return;
    }

    toast.success(isEditing ? "Transaction updated." : "Transaction recorded.");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold">
                {isEditing ? "Edit Transaction" : "Record Transaction"}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-zinc-400">
                Account balances update atomically. Internal transfers never inflate income or expense totals.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
            {/* Transaction Type Switcher */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-950">
              {(["expense", "income", "transfer"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleTypeSwitch(item)}
                  className={cn(
                    "rounded-lg py-1.5 text-xs font-semibold capitalize transition cursor-pointer",
                    txType === item
                      ? item === "income"
                        ? "bg-emerald-600 text-white"
                        : item === "expense"
                          ? "bg-rose-600 text-white"
                          : "bg-indigo-600 text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  )}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tx-amount">Amount (৳)</Label>
                <Input
                  id="tx-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  {...register("amount")}
                />
                {errors.amount && (
                  <p className="text-xs text-rose-600">{errors.amount.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-date">Date</Label>
                <Input id="tx-date" type="date" {...register("date")} />
                {errors.date && (
                  <p className="text-xs text-rose-600">{errors.date.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-account">
                  {txType === "transfer" ? "From Account" : "Payment Account"}
                </Label>
                <select
                  id="tx-account"
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  {...register("accountId")}
                >
                  <option value="">Select account</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.type})
                    </option>
                  ))}
                </select>
                {errors.accountId && (
                  <p className="text-xs text-rose-600">{errors.accountId.message}</p>
                )}
              </div>

              {txType === "transfer" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="tx-to-account">To Account</Label>
                  <select
                    id="tx-to-account"
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                    {...register("toAccountId")}
                  >
                    <option value="">Select destination</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.type})
                      </option>
                    ))}
                  </select>
                  {errors.toAccountId && (
                    <p className="text-xs text-rose-600">{errors.toAccountId.message}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="tx-category">Category</Label>
                  <select
                    id="tx-category"
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                    {...register("category")}
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="text-xs text-rose-600">{errors.category.message}</p>
                  )}
                </div>
              )}

              {txType !== "transfer" && (
                <div className="space-y-1.5">
                  <Label htmlFor="tx-subcategory">Subcategory (Optional)</Label>
                  <Input
                    id="tx-subcategory"
                    placeholder="e.g., Bazar, Ride-share, Bonus"
                    {...register("subcategory")}
                  />
                </div>
              )}

              <div
                className={cn(
                  "space-y-1.5",
                  txType === "transfer" ? "sm:col-span-2" : ""
                )}
              >
                <Label htmlFor="tx-desc">Description</Label>
                <Input
                  id="tx-desc"
                  placeholder="Merchant, note, or reference"
                  {...register("description")}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 p-3.5 dark:border-zinc-800">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded accent-emerald-600"
                  {...register("isRecurring")}
                />
                Make this a recurring transaction
              </label>

              {isRecurring && (
                <div className="space-y-1.5">
                  <Label htmlFor="tx-frequency">Recurring Frequency</Label>
                  <select
                    id="tx-frequency"
                    className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                    {...register("recurringFrequency")}
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button
                type="submit"
                variant="emerald"
                disabled={isSubmitting || accounts.length === 0}
              >
                {isSubmitting
                  ? "Saving..."
                  : isEditing
                    ? "Save Changes"
                    : "Save Transaction"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
