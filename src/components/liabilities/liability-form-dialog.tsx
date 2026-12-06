"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { toast } from "sonner";
import {
  createLiabilitySchema,
  type CreateLiabilityInput,
} from "@/lib/validators/liability";
import type { LiabilityDto } from "@/services/liability-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface LiabilityFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: LiabilityDto | null;
  onSaved: () => void;
}

export function LiabilityFormDialog({
  open,
  onOpenChange,
  editingItem,
  onSaved,
}: LiabilityFormDialogProps) {
  const isEditing = Boolean(editingItem);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateLiabilityInput>({
    resolver: zodResolver(createLiabilitySchema) as never,
    defaultValues: editingItem
      ? {
          type: editingItem.type,
          title: editingItem.title,
          counterparty: editingItem.counterparty,
          principalAmount: editingItem.principalAmount,
          outstandingAmount: editingItem.outstandingAmount,
          interestRatePct: editingItem.interestRatePct,
          emiAmount: editingItem.emiAmount,
          tenureMonths: editingItem.tenureMonths,
          nextDueDate: editingItem.nextDueDate
            ? editingItem.nextDueDate.slice(0, 10)
            : "",
          notes: editingItem.notes,
        }
      : {
          type: "personal_loan",
          title: "",
          counterparty: "",
          principalAmount: 0,
          outstandingAmount: 0,
          interestRatePct: 11,
          emiAmount: 0,
          tenureMonths: 36,
          nextDueDate: "",
          notes: "",
        },
  });

  const onSubmit = async (values: CreateLiabilityInput) => {
    const endpoint = isEditing
      ? `/api/liabilities/${editingItem!.id}`
      : "/api/liabilities";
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
      toast.error(json.error?.message || "Unable to save record.");
      return;
    }

    toast.success(isEditing ? "Record updated." : "Record added.");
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
                {isEditing ? "Edit Loan / Borrowing" : "Add Loan, Borrowing or Money Lent"}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-zinc-400">
                Track bank loans, credit card dues, informal borrowing, or money lent to others.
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
              <div className="space-y-1.5">
                <Label htmlFor="liab-type">Category</Label>
                <select
                  id="liab-type"
                  disabled={isEditing}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:opacity-60 dark:border-zinc-800 dark:bg-zinc-950"
                  {...register("type")}
                >
                  <option value="personal_loan">Personal Loan</option>
                  <option value="home_loan">Home Loan</option>
                  <option value="car_loan">Car Loan</option>
                  <option value="credit_card">Credit Card EMI / Due</option>
                  <option value="informal_borrowed">Informal Borrowing (Liability)</option>
                  <option value="lent_to_others">Money Lent to Others (Asset)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="liab-title">Title</Label>
                <Input
                  id="liab-title"
                  placeholder="e.g., Flat Home Loan / Lent to Karim"
                  {...register("title")}
                />
                {errors.title && (
                  <p className="text-xs text-rose-600">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="liab-party">Bank / Lender / Person</Label>
                <Input
                  id="liab-party"
                  placeholder="e.g., DBH Finance / Friend"
                  {...register("counterparty")}
                />
                {errors.counterparty && (
                  <p className="text-xs text-rose-600">{errors.counterparty.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="liab-principal">Original Principal (৳)</Label>
                <Input
                  id="liab-principal"
                  type="number"
                  min={0}
                  step="1000"
                  {...register("principalAmount")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="liab-outstanding">Outstanding Balance (৳)</Label>
                <Input
                  id="liab-outstanding"
                  type="number"
                  min={0}
                  step="100"
                  {...register("outstandingAmount")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="liab-rate">Interest Rate (% p.a.)</Label>
                <Input
                  id="liab-rate"
                  type="number"
                  min={0}
                  max={60}
                  step="0.25"
                  {...register("interestRatePct")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="liab-emi">Monthly EMI (৳, 0 = auto)</Label>
                <Input
                  id="liab-emi"
                  type="number"
                  min={0}
                  step="100"
                  {...register("emiAmount")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="liab-tenure">Tenure (Months)</Label>
                <Input
                  id="liab-tenure"
                  type="number"
                  min={1}
                  max={480}
                  {...register("tenureMonths")}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="liab-due">Next Due / Reminder Date</Label>
                <Input id="liab-due" type="date" {...register("nextDueDate")} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="liab-notes">Notes (Optional)</Label>
                <Input
                  id="liab-notes"
                  placeholder="Account ref or repayment agreement"
                  {...register("notes")}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="submit" variant="emerald" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : isEditing ? "Save Changes" : "Save Record"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
