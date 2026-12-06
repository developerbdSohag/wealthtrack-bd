"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { toast } from "sonner";
import { INVESTMENT_ASSET_TYPES } from "@/config/categories";
import {
  createInvestmentSchema,
  type CreateInvestmentInput,
} from "@/lib/validators/investment";
import type { InvestmentDto } from "@/services/investment-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface InvestmentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: InvestmentDto | null;
  defaultSymbol?: string;
  defaultExchange?: "DSE" | "CSE" | "NONE";
  defaultPrice?: number;
  onSaved: () => void;
}

export function InvestmentFormDialog({
  open,
  onOpenChange,
  editingItem,
  defaultSymbol = "",
  defaultExchange = "NONE",
  defaultPrice = 0,
  onSaved,
}: InvestmentFormDialogProps) {
  const isEditing = Boolean(editingItem);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateInvestmentInput>({
    resolver: zodResolver(createInvestmentSchema) as never,
    defaultValues: editingItem
      ? {
          assetType: editingItem.assetType,
          name: editingItem.name,
          symbol: editingItem.symbol,
          exchange: editingItem.exchange,
          institution: editingItem.institution,
          initialInvestment: editingItem.initialInvestment,
          monthlyContribution: editingItem.monthlyContribution,
          purchaseDate: editingItem.purchaseDate.slice(0, 10),
          maturityDate: editingItem.maturityDate
            ? editingItem.maturityDate.slice(0, 10)
            : "",
          interestRatePct: editingItem.interestRatePct ?? undefined,
          units: editingItem.units,
          avgBuyPrice: editingItem.avgBuyPrice,
          currentUnitPrice: editingItem.currentUnitPrice,
          currentValue: editingItem.currentValue,
          realizedPnl: editingItem.realizedPnl,
          dividendIncome: editingItem.dividendIncome,
          notes: editingItem.notes,
        }
      : {
          assetType: defaultSymbol ? "stock" : "dps",
          name: defaultSymbol ? `${defaultSymbol} Shares` : "",
          symbol: defaultSymbol,
          exchange: defaultExchange,
          institution: "",
          initialInvestment: 0,
          monthlyContribution: 0,
          purchaseDate: "2026-12-06",
          maturityDate: "",
          interestRatePct: undefined,
          units: defaultSymbol ? 10 : 0,
          avgBuyPrice: defaultPrice,
          currentUnitPrice: defaultPrice,
          currentValue: defaultSymbol ? defaultPrice * 10 : 0,
          realizedPnl: 0,
          dividendIncome: 0,
          notes: "",
        },
  });

  const assetType = useWatch({ control, name: "assetType" });

  const onSubmit = async (values: CreateInvestmentInput) => {
    const endpoint = isEditing
      ? `/api/investments/${editingItem!.id}`
      : "/api/investments";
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
      toast.error(json.error?.message || "Unable to save investment.");
      return;
    }

    toast.success(isEditing ? "Investment updated." : "Investment added.");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[94vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold">
                {isEditing ? "Edit Investment Holding" : "Add Investment Holding"}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 dark:text-zinc-400">
                Track DPS, FDR, Sanchayapatra, Mutual Funds, SIP, Bonds, Gold, or DSE/CSE Stocks.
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
                <Label htmlFor="inv-type">Asset Class</Label>
                <select
                  id="inv-type"
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  {...register("assetType")}
                >
                  {INVESTMENT_ASSET_TYPES.filter((t) => t.id !== "real_estate").map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-name">Holding Name</Label>
                <Input
                  id="inv-name"
                  placeholder="e.g., BRAC Bank DPS / GP / 5-Year Sanchayapatra"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-rose-600">{errors.name.message}</p>
                )}
              </div>

              {assetType === "stock" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="inv-exchange">Stock Exchange</Label>
                    <select
                      id="inv-exchange"
                      className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                      {...register("exchange")}
                    >
                      <option value="DSE">DSE (Dhaka Stock Exchange)</option>
                      <option value="CSE">CSE (Chittagong Stock Exchange)</option>
                      <option value="NONE">Other / Unlisted</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="inv-symbol">Trading Symbol</Label>
                    <Input
                      id="inv-symbol"
                      placeholder="e.g., GP, SQURPHARMA, BRACBANK"
                      {...register("symbol")}
                    />
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="inv-inst">Institution / Brokerage</Label>
                <Input
                  id="inv-inst"
                  placeholder="e.g., City Bank / LankaBangla / Post Office"
                  {...register("institution")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-initial">Initial / Total Principal (৳)</Label>
                <Input
                  id="inv-initial"
                  type="number"
                  min={0}
                  step="100"
                  {...register("initialInvestment")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-monthly">Monthly Contribution (৳)</Label>
                <Input
                  id="inv-monthly"
                  type="number"
                  min={0}
                  step="100"
                  {...register("monthlyContribution")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-units">Units / Shares Quantity</Label>
                <Input
                  id="inv-units"
                  type="number"
                  min={0}
                  step="0.01"
                  {...register("units")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-avg">Average Buy Price / Unit (৳)</Label>
                <Input
                  id="inv-avg"
                  type="number"
                  min={0}
                  step="0.01"
                  {...register("avgBuyPrice")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-cur-price">Current Unit Price / LTP (৳)</Label>
                <Input
                  id="inv-cur-price"
                  type="number"
                  min={0}
                  step="0.01"
                  {...register("currentUnitPrice")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-cur-val">Current Market Value (৳)</Label>
                <Input
                  id="inv-cur-val"
                  type="number"
                  min={0}
                  step="100"
                  {...register("currentValue")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-div">Dividend / Profit Received (৳)</Label>
                <Input
                  id="inv-div"
                  type="number"
                  min={0}
                  step="10"
                  {...register("dividendIncome")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-realized">Realized Profit/Loss (৳)</Label>
                <Input
                  id="inv-realized"
                  type="number"
                  step="10"
                  {...register("realizedPnl")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-pdate">Purchase Date</Label>
                <Input id="inv-pdate" type="date" {...register("purchaseDate")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-mdate">Maturity Date (Optional)</Label>
                <Input id="inv-mdate" type="date" {...register("maturityDate")} />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="submit" variant="emerald" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : isEditing ? "Save Changes" : "Add Holding"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
