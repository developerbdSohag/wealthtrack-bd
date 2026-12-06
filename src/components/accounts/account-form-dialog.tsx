"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { toast } from "sonner";
import { ACCOUNT_TYPES } from "@/config/categories";
import { createAccountSchema, type CreateAccountInput } from "@/lib/validators/account";
import type { AccountDto } from "@/services/account-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AccountFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingAccount: AccountDto | null;
  onSaved: () => void;
}

export function AccountFormDialog({
  open,
  onOpenChange,
  editingAccount,
  onSaved,
}: AccountFormDialogProps) {
  const isEditing = Boolean(editingAccount);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateAccountInput>({
    resolver: zodResolver(createAccountSchema) as never,
    defaultValues: editingAccount
      ? {
          name: editingAccount.name,
          type: editingAccount.type,
          balance: editingAccount.balance,
          currency: editingAccount.currency,
          institution: editingAccount.institution,
          accountNumberMasked: editingAccount.accountNumberMasked,
          creditLimit: editingAccount.creditLimit ?? undefined,
          includeInNetWorth: editingAccount.includeInNetWorth,
          notes: editingAccount.notes,
        }
      : {
          name: "",
          type: "bank",
          balance: 0,
          currency: "BDT",
          institution: "",
          accountNumberMasked: "",
          creditLimit: undefined,
          includeInNetWorth: true,
          notes: "",
        },
  });

  const selectedType = useWatch({ control, name: "type" });

  const onSubmit = async (values: CreateAccountInput) => {
    const endpoint = isEditing
      ? `/api/accounts/${editingAccount!.id}`
      : "/api/accounts";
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
      toast.error(json.error?.message || "Unable to save account.");
      return;
    }

    toast.success(isEditing ? "Account updated." : "Account created.");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold">
                {isEditing ? "Edit Financial Account" : "Add Financial Account"}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-zinc-400">
                Track Cash, Bank, bKash, Nagad, Rocket, MFS, or Credit Card balances.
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="acc-name">Account Name</Label>
                <Input
                  id="acc-name"
                  placeholder="e.g., BRAC Bank Salary / bKash Personal"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-rose-600">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="acc-type">Account Type</Label>
                <select
                  id="acc-type"
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  {...register("type")}
                >
                  {ACCOUNT_TYPES.map((typeItem) => (
                    <option key={typeItem.id} value={typeItem.id}>
                      {typeItem.label} ({typeItem.labelBn})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="acc-currency">Currency</Label>
                <select
                  id="acc-currency"
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  {...register("currency")}
                >
                  <option value="BDT">BDT (৳)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="acc-balance">
                  {selectedType === "credit_card"
                    ? "Current Outstanding Due (৳)"
                    : "Current Balance (৳)"}
                </Label>
                <Input
                  id="acc-balance"
                  type="number"
                  step="0.01"
                  {...register("balance")}
                />
                {errors.balance && (
                  <p className="text-xs text-rose-600">{errors.balance.message}</p>
                )}
              </div>

              {selectedType === "credit_card" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="acc-limit">Credit Limit (৳)</Label>
                  <Input
                    id="acc-limit"
                    type="number"
                    min={0}
                    step="1000"
                    placeholder="e.g., 200000"
                    {...register("creditLimit")}
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="acc-institution">Bank / Provider</Label>
                  <Input
                    id="acc-institution"
                    placeholder="e.g., City Bank / bKash"
                    {...register("institution")}
                  />
                </div>
              )}

              {selectedType === "credit_card" && (
                <div className="space-y-1.5">
                  <Label htmlFor="acc-institution-cc">Issuer Bank</Label>
                  <Input
                    id="acc-institution-cc"
                    placeholder="e.g., City Bank Amex / EBL"
                    {...register("institution")}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="acc-masked">Last 4 Digits / Number</Label>
                <Input
                  id="acc-masked"
                  placeholder="e.g., •••• 4821"
                  {...register("accountNumberMasked")}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="acc-notes">Notes (Optional)</Label>
                <Input
                  id="acc-notes"
                  placeholder="Branch, billing cycle, or usage note"
                  {...register("notes")}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                {...register("includeInNetWorth")}
              />
              Include this account in automatic Net Worth calculation
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="submit" variant="emerald" disabled={isSubmitting}>
                {isSubmitting
                  ? "Saving..."
                  : isEditing
                    ? "Save Changes"
                    : "Create Account"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
