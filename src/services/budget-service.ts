import mongoose from "mongoose";
import { formatBDT } from "@/lib/formatters/bdt";
import type { BudgetPeriod, IBudget } from "@/models/Budget";
import { TransactionModel } from "@/models/Transaction";

export type BudgetHealthStatus = "healthy" | "warning" | "overspent";

export interface BudgetItemDto {
  id: string;
  period: BudgetPeriod;
  year: number;
  month: number;
  category: string;
  limitAmount: number;
  alertThresholdPct: number;
  notes: string;
  actualSpent: number;
  previousSpent: number;
  remainingAmount: number;
  utilizationPct: number;
  status: BudgetHealthStatus;
}

export interface BudgetsOverview {
  period: BudgetPeriod;
  year: number;
  month: number;
  totalPlanned: number;
  totalSpentOnBudgeted: number;
  totalActualExpenses: number;
  totalPeriodIncome: number;
  totalRemaining: number;
  overallUtilizationPct: number;
  overspentCount: number;
  warningCount: number;
  unbudgetedSpending: Array<{ category: string; amount: number }>;
  recommendations: string[];
}

export function getPeriodDateRange(
  period: BudgetPeriod,
  year: number,
  month: number
): {
  currentStart: Date;
  currentEnd: Date;
  prevStart: Date;
  prevEnd: Date;
  prevYear: number;
  prevMonth: number;
} {
  if (period === "yearly") {
    return {
      currentStart: new Date(Date.UTC(year, 0, 1, 0, 0, 0)),
      currentEnd: new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0)),
      prevStart: new Date(Date.UTC(year - 1, 0, 1, 0, 0, 0)),
      prevEnd: new Date(Date.UTC(year, 0, 1, 0, 0, 0)),
      prevYear: year - 1,
      prevMonth: 0,
    };
  }

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;

  return {
    currentStart: new Date(Date.UTC(year, month - 1, 1, 0, 0, 0)),
    currentEnd: new Date(Date.UTC(year, month, 1, 0, 0, 0)),
    prevStart: new Date(Date.UTC(prevYear, prevMonth - 1, 1, 0, 0, 0)),
    prevEnd: new Date(Date.UTC(prevYear, prevMonth, 1, 0, 0, 0)),
    prevYear,
    prevMonth,
  };
}

export async function aggregateCategoryTotals(params: {
  userId: string;
  start: Date;
  end: Date;
}): Promise<{
  expensesByCategory: Map<string, number>;
  totalIncome: number;
  totalExpense: number;
}> {
  const rows = await TransactionModel.aggregate<{
    _id: { type: string; category: string };
    total: number;
  }>([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(params.userId),
        type: { $in: ["income", "expense"] },
        date: { $gte: params.start, $lt: params.end },
      },
    },
    {
      $group: {
        _id: { type: "$type", category: "$category" },
        total: { $sum: "$amount" },
      },
    },
  ]);

  const expensesByCategory = new Map<string, number>();
  let totalIncome = 0;
  let totalExpense = 0;

  for (const row of rows) {
    if (row._id.type === "income") {
      totalIncome += row.total;
    } else if (row._id.type === "expense") {
      totalExpense += row.total;
      expensesByCategory.set(row._id.category, Math.round(row.total));
    }
  }

  return {
    expensesByCategory,
    totalIncome: Math.round(totalIncome),
    totalExpense: Math.round(totalExpense),
  };
}

export function buildBudgetAnalysis(params: {
  budgets: IBudget[];
  period: BudgetPeriod;
  year: number;
  month: number;
  currentTotals: {
    expensesByCategory: Map<string, number>;
    totalIncome: number;
    totalExpense: number;
  };
  previousExpensesByCategory: Map<string, number>;
}): { items: BudgetItemDto[]; overview: BudgetsOverview } {
  const budgetedCategories = new Set<string>();
  let totalPlanned = 0;
  let totalSpentOnBudgeted = 0;
  let overspentCount = 0;
  let warningCount = 0;

  const items: BudgetItemDto[] = params.budgets.map((b) => {
    budgetedCategories.add(b.category);
    const actualSpent = params.currentTotals.expensesByCategory.get(b.category) ?? 0;
    const previousSpent = params.previousExpensesByCategory.get(b.category) ?? 0;
    const remainingAmount = Math.round(b.limitAmount - actualSpent);
    const utilizationPct =
      b.limitAmount > 0
        ? Number(((actualSpent / b.limitAmount) * 100).toFixed(1))
        : 0;

    let status: BudgetHealthStatus = "healthy";
    if (utilizationPct > 100) {
      status = "overspent";
      overspentCount += 1;
    } else if (utilizationPct >= b.alertThresholdPct) {
      status = "warning";
      warningCount += 1;
    }

    totalPlanned += b.limitAmount;
    totalSpentOnBudgeted += actualSpent;

    return {
      id: b._id.toString(),
      period: b.period,
      year: b.year,
      month: b.month,
      category: b.category,
      limitAmount: Math.round(b.limitAmount),
      alertThresholdPct: b.alertThresholdPct,
      notes: b.notes ?? "",
      actualSpent,
      previousSpent,
      remainingAmount,
      utilizationPct,
      status,
    };
  });

  const unbudgetedSpending: Array<{ category: string; amount: number }> = [];
  for (const [category, amount] of params.currentTotals.expensesByCategory.entries()) {
    if (!budgetedCategories.has(category) && amount > 0) {
      unbudgetedSpending.push({ category, amount });
    }
  }
  unbudgetedSpending.sort((a, b) => b.amount - a.amount);

  const totalRemaining = Math.round(totalPlanned - totalSpentOnBudgeted);
  const overallUtilizationPct =
    totalPlanned > 0
      ? Number(((totalSpentOnBudgeted / totalPlanned) * 100).toFixed(1))
      : 0;

  // Data-driven recommendations derived strictly from actual user numbers
  const recommendations: string[] = [];

  for (const item of items) {
    if (item.status === "overspent") {
      recommendations.push(
        `${item.category} exceeded its budget by ${formatBDT(
          Math.abs(item.remainingAmount)
        )} (${item.utilizationPct}% used). Review recent entries or adjust next period's cap.`
      );
    } else if (item.previousSpent > 0 && item.actualSpent > item.previousSpent * 1.2) {
      const increasePct = Math.round(
        ((item.actualSpent - item.previousSpent) / item.previousSpent) * 100
      );
      recommendations.push(
        `${item.category} spending is up ${increasePct}% compared to the prior period (${formatBDT(
          item.previousSpent
        )} → ${formatBDT(item.actualSpent)}).`
      );
    }
  }

  if (unbudgetedSpending.length > 0) {
    const topUnbudgeted = unbudgetedSpending[0];
    recommendations.push(
      `You spent ${formatBDT(topUnbudgeted.amount)} in "${
        topUnbudgeted.category
      }" without a budget cap. Consider adding a category limit.`
    );
  }

  if (params.currentTotals.totalIncome > 0) {
    const savings = params.currentTotals.totalIncome - params.currentTotals.totalExpense;
    const rate = (savings / params.currentTotals.totalIncome) * 100;
    if (rate < 20) {
      const targetSavings = Math.round(params.currentTotals.totalIncome * 0.2);
      const gap = Math.max(0, targetSavings - savings);
      recommendations.push(
        `Current savings rate is ${rate.toFixed(
          1
        )}%. Trimming ${formatBDT(gap)} in discretionary spending would reach a 20% savings benchmark.`
      );
    } else {
      recommendations.push(
        `Strong ${rate.toFixed(1)}% savings rate (${formatBDT(
          savings
        )} saved). Consider allocating surplus toward DPS, Sanchayapatra, or your ৳1 Crore goal.`
      );
    }
  }

  if (recommendations.length === 0 && items.length > 0) {
    recommendations.push(
      "All budgeted categories are currently within your configured thresholds."
    );
  }

  return {
    items,
    overview: {
      period: params.period,
      year: params.year,
      month: params.month,
      totalPlanned: Math.round(totalPlanned),
      totalSpentOnBudgeted: Math.round(totalSpentOnBudgeted),
      totalActualExpenses: params.currentTotals.totalExpense,
      totalPeriodIncome: params.currentTotals.totalIncome,
      totalRemaining,
      overallUtilizationPct,
      overspentCount,
      warningCount,
      unbudgetedSpending,
      recommendations,
    },
  };
}
