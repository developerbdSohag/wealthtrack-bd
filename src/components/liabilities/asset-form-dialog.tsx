"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { toast } from "sonner";
import { createAssetSchema, type CreateAssetInput } from "@/lib/validators/liability";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AssetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function AssetFormDialog({
  open,
  onOpenChange,
  onSaved,
}: AssetFormDialogProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateAssetInput>({
    resolver: zodResolver(createAssetSchema) as never,
    defaultValues: {
      category: "gold",
      name: "",
      currentValue: 0,
      purchaseValue: 0,
      acquisitionDate: "",
      notes: "",
    },
  });

  const onSubmit = async (values: CreateAssetInput) => {
    const res = await fetch("/api/assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = (await res.json()) as {
      success: boolean;
      error?: { message?: string };
    };
    if (!res.ok || !json.success) {
      toast.error(json.error?.message || "Unable to save asset.");
      return;
    }
    toast.success("Asset added to Net Worth.");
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
                Add Physical or Fixed Asset
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-zinc-400">
                Record Gold, Real Estate, Land, or Fixed Bank Deposits.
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
              <Label htmlFor="asset-cat">Asset Category</Label>
              <select
                id="asset-cat"
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                {...register("category")}
              >
                <option value="gold">Gold / Jewelry</option>
                <option value="real_estate">Real Estate / Land</option>
                <option value="bank_deposit">Bank Deposit / FDR</option>
                <option value="other">Other Asset</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="asset-name">Asset Name</Label>
              <Input
                id="asset-name"
                placeholder="e.g., 22K Gold (5 Bhori) / Savar Plot"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-rose-600">{errors.name.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="asset-current">Current Estimated Value (৳)</Label>
                <Input
                  id="asset-current"
                  type="number"
                  min={0}
                  step="1000"
                  {...register("currentValue")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="asset-purchase">Purchase Cost (৳)</Label>
                <Input
                  id="asset-purchase"
                  type="number"
                  min={0}
                  step="1000"
                  {...register("purchaseValue")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="asset-notes">Notes (Optional)</Label>
              <Input
                id="asset-notes"
                placeholder="Location or valuation note"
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
                {isSubmitting ? "Saving..." : "Add Asset"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
