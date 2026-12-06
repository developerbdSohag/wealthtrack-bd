"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { toast } from "sonner";
import { EXPENSE_CATEGORIES } from "@/config/categories";
import { createBudgetSchema, type CreateBudgetInput } from "@/lib/validators/budget";
import type { BudgetPeriod } from "@/models/Budget";
import type { BudgetItemDto } from "@/services/budget-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface BudgetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  period: BudgetPeriod;
  year: number;
  month: number;
  editingBudget: BudgetItemDto | null;
  onSaved: () => void;
}

export function BudgetFormDialog({
  open,
  onOpenChange,
  period,
  year,
  month,
  editingBudget,
  onSaved,
}: BudgetFormDialogProps) {
  const isEditing = Boolean(editingBudget);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateBudgetInput>({
    resolver: zodResolver(createBudgetSchema) as never,
    defaultValues: editingBudget
      ? {
          period: editingBudget.period,
          year: editingBudget.year,
          month: editingBudget.month,
          category: editingBudget.category as CreateBudgetInput["category"],
          limitAmount: editingBudget.limitAmount,
          alertThresholdPct: editingBudget.alertThresholdPct,
          notes: editingBudget.notes,
        }
      : {
          period,
          year,
          month: period === "yearly" ? 0 : month,
          category: EXPENSE_CATEGORIES[0],
          limitAmount: 10000,
          alertThresholdPct: 80,
          notes: "",
        },
  });

  const onSubmit = async (values: CreateBudgetInput) => {
    const endpoint = isEditing
      ? `/api/budgets/${editingBudget!.id}`
      : "/api/budgets";
    const method = isEditing ? "PATCH" : "POST";

    const payload = isEditing
      ? {
          limitAmount: values.limitAmount,
          alertThresholdPct: values.alertThresholdPct,
          notes: values.notes,
        }
      : values;

    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = (await response.json()) as {
      success: boolean;
      error?: { message?: string };
    };

    if (!response.ok || !json.success) {
      toast.error(json.error?.message || "Unable to save budget.");
      return;
    }

    toast.success(isEditing ? "Budget updated." : "Budget created.");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold">
                {isEditing ? "Edit Category Budget" : "Set Category Budget"}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-zinc-400">
                {period === "yearly"
                  ? `Yearly spending limit for ${year}`
                  : `Monthly spending limit for ${year}-${String(month).padStart(2, "0")}`}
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
            <div className="space-y-1.5">
              <Label htmlFor="budget-category">Expense Category</Label>
              <select
                id="budget-category"
                disabled={isEditing}
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950"
                {...register("category")}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="budget-limit">Spending Limit (৳)</Label>
                <Input
                  id="budget-limit"
                  type="number"
                  min="1"
                  step="100"
                  {...register("limitAmount")}
                />
                {errors.limitAmount && (
                  <p className="text-xs text-rose-600">{errors.limitAmount.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="budget-alert">Warning Alert (%)</Label>
                <Input
                  id="budget-alert"
                  type="number"
                  min={10}
                  max={100}
                  {...register("alertThresholdPct")}
                />
                {errors.alertThresholdPct && (
                  <p className="text-xs text-rose-600">
                    {errors.alertThresholdPct.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget-notes">Notes (Optional)</Label>
              <Input
                id="budget-notes"
                placeholder="e.g., Family grocery cap"
                {...register("notes")}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="submit" variant="emerald" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : isEditing ? "Save Limit" : "Create Budget"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
