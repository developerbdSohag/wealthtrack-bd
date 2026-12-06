import mongoose from "mongoose";
import { AccountModel } from "@/models/Account";
import { AssetModel } from "@/models/Asset";
import { BudgetModel } from "@/models/Budget";
import { InvestmentModel } from "@/models/Investment";
import { LiabilityModel } from "@/models/Liability";
import { TransactionModel } from "@/models/Transaction";
import {
  computeAccountsSummary,
  serializeAccount,
} from "@/services/account-service";
import {
  computePortfolioSummary,
  serializeInvestment,
  type InvestmentDto,
  type PortfolioSummary,
} from "@/services/investment-service";
import {
  computeNetWorthSummary,
  serializeAsset,
  serializeLiability,
  type LiabilityDto,
  type ManualAssetDto,
  type NetWorthSummary,
} from "@/services/liability-service";

export interface MonthlyReportRow {
  month: number;
  label: string;
  income: number;
  expense: number;
  netCashflow: number;
  savingsRatePct: number;
  prevYearIncome: number;
  prevYearExpense: number;
}

export interface BudgetPerformanceRow {
  category: string;
  planned: number;
  actual: number;
  variance: number;
  utilizationPct: number;
}

export interface HealthScoreBreakdown {
  score: number;
  grade: "Excellent" | "Good" | "Fair" | "Needs Attention" | "Insufficient Data";
  factors: Array<{
    name: string;
    points: number;
    maxPoints: number;
    detail: string;
  }>;
}

export interface ComprehensiveReportDto {
  year: number;
  previousYear: number;
  annualSummary: {
    totalIncome: number;
    totalExpense: number;
    netCashflow: number;
    savingsRatePct: number;
    prevYearIncome: number;
    prevYearExpense: number;
    incomeYoYChangePct: number | null;
    expenseYoYChangePct: number | null;
  };
  monthlyRows: MonthlyReportRow[];
  netWorth: NetWorthSummary;
  assets: ManualAssetDto[];
  liabilities: LiabilityDto[];
  investments: InvestmentDto[];
  portfolioSummary: PortfolioSummary;
  budgetPerformance: BudgetPerformanceRow[];
  healthScore: HealthScoreBreakdown;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function computeHealthScore(params: {
  annualIncome: number;
  annualExpense: number;
  netWorth: NetWorthSummary;
  budgetPerformance: BudgetPerformanceRow[];
}): HealthScoreBreakdown {
  const hasAnyData =
    params.annualIncome > 0 ||
    params.annualExpense > 0 ||
    params.netWorth.totalAssets > 0 ||
    params.netWorth.totalLiabilities > 0;

  if (!hasAnyData) {
    return {
      score: 0,
      grade: "Insufficient Data",
      factors: [
        {
          name: "Data Readiness",
          points: 0,
          maxPoints: 100,
          detail: "Add accounts, transactions, or assets to compute your Financial Health Score.",
        },
      ],
    };
  }

  // 1. Savings Rate (max 30 pts)
  const savingsRate =
    params.annualIncome > 0
      ? ((params.annualIncome - params.annualExpense) / params.annualIncome) * 100
      : 0;
  const savingsPts =
    savingsRate >= 25
      ? 30
      : savingsRate >= 15
        ? 22
        : savingsRate >= 5
          ? 12
          : savingsRate > 0
            ? 6
            : 0;

  // 2. Debt-to-Asset Ratio (max 25 pts)
  const debtRatio =
    params.netWorth.totalAssets > 0
      ? params.netWorth.totalLiabilities / params.netWorth.totalAssets
      : params.netWorth.totalLiabilities > 0
        ? 1
        : 0;
  const debtPts =
    debtRatio === 0
      ? 25
      : debtRatio <= 0.25
        ? 22
        : debtRatio <= 0.5
          ? 15
          : debtRatio <= 0.8
            ? 8
            : 2;

  // 3. Liquid Cushion vs Monthly Burn (max 25 pts)
  const avgMonthlyExpense = params.annualExpense / 12;
  const monthsCovered =
    avgMonthlyExpense > 0
      ? params.netWorth.liquidAssets / avgMonthlyExpense
      : params.netWorth.liquidAssets > 0
        ? 6
        : 0;
  const liquidityPts =
    monthsCovered >= 6
      ? 25
      : monthsCovered >= 3
        ? 18
        : monthsCovered >= 1
          ? 10
          : params.netWorth.liquidAssets > 0
            ? 5
            : 0;

  // 4. Investment & Budget Discipline (max 20 pts)
  const invPts = params.netWorth.investmentAssets > 0 ? 10 : 0;
  const hasBudgets = params.budgetPerformance.length > 0;
  const overspentBudgets = params.budgetPerformance.filter(
    (b) => b.utilizationPct > 100
  ).length;
  const budgetPts = !hasBudgets
    ? 4
    : overspentBudgets === 0
      ? 10
      : Math.max(2, 10 - overspentBudgets * 3);

  const score = Math.min(
    100,
    Math.round(savingsPts + debtPts + liquidityPts + invPts + budgetPts)
  );
  const grade =
    score >= 80
      ? "Excellent"
      : score >= 60
        ? "Good"
        : score >= 40
          ? "Fair"
          : "Needs Attention";

  return {
    score,
    grade,
    factors: [
      {
        name: "Savings Rate",
        points: savingsPts,
        maxPoints: 30,
        detail: `${savingsRate.toFixed(1)}% annual net savings`,
      },
      {
        name: "Debt-to-Asset Ratio",
        points: debtPts,
        maxPoints: 25,
        detail: `${(debtRatio * 100).toFixed(1)}% leverage`,
      },
      {
        name: "Emergency Liquidity",
        points: liquidityPts,
        maxPoints: 25,
        detail: `${monthsCovered.toFixed(1)} months of expenses covered`,
      },
      {
        name: "Investing & Budget Control",
        points: invPts + budgetPts,
        maxPoints: 20,
        detail: `${
          params.netWorth.investmentAssets > 0 ? "Active portfolio" : "No investments yet"
        } · ${overspentBudgets} overspent category(ies)`,
      },
    ],
  };
}

export async function generateComprehensiveReport(
  userId: string,
  year: number
): Promise<ComprehensiveReportDto> {
  const userObjId = new mongoose.Types.ObjectId(userId);
  const previousYear = year - 1;
  const startRange = new Date(Date.UTC(previousYear, 0, 1, 0, 0, 0));
  const endRange = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0));

  const [
    txAgg,
    accountDocs,
    assetDocs,
    liabilityDocs,
    investmentDocs,
    budgetDocs,
  ] = await Promise.all([
    TransactionModel.aggregate<{
      _id: { year: number; month: number; type: string; category: string };
      total: number;
    }>([
      {
        $match: {
          userId: userObjId,
          type: { $in: ["income", "expense"] },
          date: { $gte: startRange, $lt: endRange },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            month: { $month: "$date" },
            type: "$type",
            category: "$category",
          },
          total: { $sum: "$amount" },
        },
      },
    ]),
    AccountModel.find({ userId: userObjId }).exec(),
    AssetModel.find({ userId: userObjId }).exec(),
    LiabilityModel.find({ userId: userObjId }).exec(),
    InvestmentModel.find({ userId: userObjId }).exec(),
    BudgetModel.find({ userId: userObjId, year }).exec(),
  ]);

  const monthlyIncome = new Array<number>(12).fill(0);
  const monthlyExpense = new Array<number>(12).fill(0);
  const prevMonthlyIncome = new Array<number>(12).fill(0);
  const prevMonthlyExpense = new Array<number>(12).fill(0);
  const yearExpenseByCategory = new Map<string, number>();

  for (const row of txAgg) {
    const mIdx = row._id.month - 1;
    if (mIdx < 0 || mIdx > 11) continue;

    if (row._id.year === year) {
      if (row._id.type === "income") {
        monthlyIncome[mIdx] += row.total;
      } else {
        monthlyExpense[mIdx] += row.total;
        yearExpenseByCategory.set(
          row._id.category,
          (yearExpenseByCategory.get(row._id.category) ?? 0) + row.total
        );
      }
    } else if (row._id.year === previousYear) {
      if (row._id.type === "income") {
        prevMonthlyIncome[mIdx] += row.total;
      } else {
        prevMonthlyExpense[mIdx] += row.total;
      }
    }
  }

  const monthlyRows: MonthlyReportRow[] = SHORT_MONTHS.map((label, idx) => {
    const inc = Math.round(monthlyIncome[idx]);
    const exp = Math.round(monthlyExpense[idx]);
    const net = inc - exp;
    return {
      month: idx + 1,
      label,
      income: inc,
      expense: exp,
      netCashflow: net,
      savingsRatePct: inc > 0 ? Number(((net / inc) * 100).toFixed(1)) : 0,
      prevYearIncome: Math.round(prevMonthlyIncome[idx]),
      prevYearExpense: Math.round(prevMonthlyExpense[idx]),
    };
  });

  const totalIncome = monthlyRows.reduce((s, r) => s + r.income, 0);
  const totalExpense = monthlyRows.reduce((s, r) => s + r.expense, 0);
  const prevYearIncome = monthlyRows.reduce((s, r) => s + r.prevYearIncome, 0);
  const prevYearExpense = monthlyRows.reduce((s, r) => s + r.prevYearExpense, 0);
  const netCashflow = totalIncome - totalExpense;
  const savingsRatePct =
    totalIncome > 0 ? Number(((netCashflow / totalIncome) * 100).toFixed(1)) : 0;

  const incomeYoYChangePct =
    prevYearIncome > 0
      ? Number((((totalIncome - prevYearIncome) / prevYearIncome) * 100).toFixed(1))
      : null;
  const expenseYoYChangePct =
    prevYearExpense > 0
      ? Number(
          (((totalExpense - prevYearExpense) / prevYearExpense) * 100).toFixed(1)
        )
      : null;

  // Aggregate planned annual budgets (monthly budgets summed + yearly budgets)
  const plannedByCategory = new Map<string, number>();
  for (const b of budgetDocs) {
    plannedByCategory.set(
      b.category,
      (plannedByCategory.get(b.category) ?? 0) + b.limitAmount
    );
  }

  const budgetPerformance: BudgetPerformanceRow[] = Array.from(
    plannedByCategory.entries()
  )
    .map(([category, planned]) => {
      const actual = Math.round(yearExpenseByCategory.get(category) ?? 0);
      return {
        category,
        planned: Math.round(planned),
        actual,
        variance: Math.round(planned - actual),
        utilizationPct:
          planned > 0 ? Number(((actual / planned) * 100).toFixed(1)) : 0,
      };
    })
    .sort((a, b) => b.actual - a.actual);

  const accountsSummary = computeAccountsSummary(
    accountDocs.map(serializeAccount)
  );
  const assets = assetDocs.map(serializeAsset);
  const liabilities = liabilityDocs.map(serializeLiability);
  const investments = investmentDocs.map(serializeInvestment);
  const portfolioSummary = computePortfolioSummary(investments);
  const netWorth = computeNetWorthSummary({
    accountsSummary,
    assets,
    liabilities,
    investmentAssets: portfolioSummary.totalCurrentValue,
  });

  const healthScore = computeHealthScore({
    annualIncome: totalIncome,
    annualExpense: totalExpense,
    netWorth,
    budgetPerformance,
  });

  return {
    year,
    previousYear,
    annualSummary: {
      totalIncome,
      totalExpense,
      netCashflow,
      savingsRatePct,
      prevYearIncome,
      prevYearExpense,
      incomeYoYChangePct,
      expenseYoYChangePct,
    },
    monthlyRows,
    netWorth,
    assets,
    liabilities,
    investments,
    portfolioSummary,
    budgetPerformance,
    healthScore,
  };
}
