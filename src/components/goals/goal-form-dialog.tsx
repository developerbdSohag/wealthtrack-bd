"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { toast } from "sonner";
import { createGoalSchema, type CreateGoalInput } from "@/lib/validators/goal";
import type { GoalDto } from "@/services/goal-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface GoalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingGoal: GoalDto | null;
  presetCategory?: CreateGoalInput["category"];
  onSaved: () => void;
}

const PRESET_DEFAULTS: Record<
  CreateGoalInput["category"],
  { title: string; targetAmount: number; durationYears: number; linkToNetWorth: boolean }
> = {
  one_crore: {
    title: "Build ৳1 Crore Wealth",
    targetAmount: 1_00_00_000,
    durationYears: 12,
    linkToNetWorth: true,
  },
  emergency: {
    title: "Emergency Fund (6 Months)",
    targetAmount: 3_00_000,
    durationYears: 2,
    linkToNetWorth: false,
  },
  retirement: {
    title: "Retirement Corpus",
    targetAmount: 3_00_00_000,
    durationYears: 20,
    linkToNetWorth: true,
  },
  house: {
    title: "Apartment / House Fund",
    targetAmount: 50_00_000,
    durationYears: 8,
    linkToNetWorth: false,
  },
  education: {
    title: "Higher Education Fund",
    targetAmount: 25_00_000,
    durationYears: 10,
    linkToNetWorth: false,
  },
  debt_payoff: {
    title: "Zero Debt Milestone",
    targetAmount: 5_00_000,
    durationYears: 3,
    linkToNetWorth: false,
  },
  custom: {
    title: "",
    targetAmount: 10_00_000,
    durationYears: 5,
    linkToNetWorth: false,
  },
};

export function GoalFormDialog({
  open,
  onOpenChange,
  editingGoal,
  presetCategory = "one_crore",
  onSaved,
}: GoalFormDialogProps) {
  const isEditing = Boolean(editingGoal);
  const preset = PRESET_DEFAULTS[presetCategory];

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateGoalInput>({
    resolver: zodResolver(createGoalSchema) as never,
    defaultValues: editingGoal
      ? {
          title: editingGoal.title,
          category: editingGoal.category,
          targetAmount: editingGoal.targetAmount,
          currentAmount: editingGoal.currentAmount,
          monthlyContribution: editingGoal.monthlyContribution,
          annualSipStepUpPct: editingGoal.annualSipStepUpPct,
          expectedReturnPct: editingGoal.expectedReturnPct,
          inflationPct: editingGoal.inflationPct,
          durationYears: editingGoal.durationYears,
          linkToNetWorth: editingGoal.linkToNetWorth,
          notes: editingGoal.notes,
        }
      : {
          title: preset.title,
          category: presetCategory,
          targetAmount: preset.targetAmount,
          currentAmount: 0,
          monthlyContribution: 25_000,
          annualSipStepUpPct: 8,
          expectedReturnPct: 11,
          inflationPct: 6.5,
          durationYears: preset.durationYears,
          linkToNetWorth: preset.linkToNetWorth,
          notes: "",
        },
  });

  const linkToNetWorth = useWatch({ control, name: "linkToNetWorth" });

  const onSubmit = async (values: CreateGoalInput) => {
    const endpoint = isEditing ? `/api/goals/${editingGoal!.id}` : "/api/goals";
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
      toast.error(json.error?.message || "Unable to save goal.");
      return;
    }

    toast.success(isEditing ? "Goal updated." : "Financial goal created.");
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
                {isEditing ? "Edit Financial Goal" : "Create Financial Goal"}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-zinc-400">
                All growth scenarios are simulated estimates, not guaranteed returns.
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
                <Label htmlFor="goal-cat">Goal Type</Label>
                <select
                  id="goal-cat"
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  {...register("category")}
                >
                  <option value="one_crore">Build ৳1 Crore Wealth</option>
                  <option value="emergency">Emergency Fund</option>
                  <option value="retirement">Retirement Planning</option>
                  <option value="house">House Purchase</option>
                  <option value="education">Education Fund</option>
                  <option value="debt_payoff">Debt Repayment</option>
                  <option value="custom">Custom Goal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-title">Goal Title</Label>
                <Input id="goal-title" {...register("title")} />
                {errors.title && (
                  <p className="text-xs text-rose-600">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-target">Target Amount (৳)</Label>
                <Input
                  id="goal-target"
                  type="number"
                  min={1}
                  step="10000"
                  {...register("targetAmount")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-current">
                  Current Allocated Amount (৳)
                </Label>
                <Input
                  id="goal-current"
                  type="number"
                  min={0}
                  step="5000"
                  disabled={linkToNetWorth}
                  {...register("currentAmount")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-sip">Monthly Investment (৳)</Label>
                <Input
                  id="goal-sip"
                  type="number"
                  min={0}
                  step="1000"
                  {...register("monthlyContribution")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-stepup">Annual SIP Increase (%)</Label>
                <Input
                  id="goal-stepup"
                  type="number"
                  min={0}
                  max={30}
                  step="1"
                  {...register("annualSipStepUpPct")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-return">Expected Return (% p.a.)</Label>
                <Input
                  id="goal-return"
                  type="number"
                  min={2}
                  max={25}
                  step="0.5"
                  {...register("expectedReturnPct")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="goal-years">Duration (Years)</Label>
                <Input
                  id="goal-years"
                  type="number"
                  min={1}
                  max={40}
                  {...register("durationYears")}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="goal-inflation">Assumed Inflation (% p.a.)</Label>
                <Input
                  id="goal-inflation"
                  type="number"
                  min={0}
                  max={15}
                  step="0.5"
                  {...register("inflationPct")}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 rounded accent-emerald-600"
                {...register("linkToNetWorth")}
              />
              Auto-sync starting balance with my live Total Net Worth
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="submit" variant="emerald" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : isEditing ? "Save Goal" : "Create Goal"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
