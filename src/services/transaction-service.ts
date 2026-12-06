import mongoose from "mongoose";
import { AccountModel, type AccountType, type IAccount } from "@/models/Account";
import type { ITransaction, RecurringFrequency } from "@/models/Transaction";
import type { TransactionType } from "@/types/finance";

export interface TransactionDto {
  id: string;
  type: TransactionType;
  amount: number;
  date: string;
  accountId: string;
  accountName: string;
  toAccountId: string | null;
  toAccountName: string | null;
  category: string;
  subcategory: string;
  description: string;
  isRecurring: boolean;
  recurringFrequency: RecurringFrequency | null;
  nextOccurrenceDate: string | null;
  createdAt: string;
}

export interface MonthlyCashflowPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  savings: number;
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percentage: number;
}

export interface TransactionsAnalytics {
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  savingsRatePct: number;
  transferVolume: number;
  monthlySeries: MonthlyCashflowPoint[];
  expenseByCategory: CategoryBreakdownItem[];
}

export function computeNextOccurrenceDate(
  fromDate: Date,
  frequency: RecurringFrequency
): Date {
  const next = new Date(fromDate);
  if (frequency === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (frequency === "monthly") {
    next.setMonth(next.getMonth() + 1);
  } else {
    next.setFullYear(next.getFullYear() + 1);
  }
  return next;
}

function getDeltaForAccount(
  accountType: AccountType,
  role: "source" | "destination",
  txType: TransactionType,
  amount: number
): number {
  const isCreditCard = accountType === "credit_card";
  if (txType === "income") {
    // Income adds cash to asset accounts, or reduces credit card due on refund/cashback
    return isCreditCard ? -amount : amount;
  }
  if (txType === "expense") {
    // Expense reduces cash on asset accounts, or increases credit card due
    return isCreditCard ? amount : -amount;
  }
  // Transfer: source loses cash (or increases card due if cash advance), destination gains cash (or pays down card due)
  if (role === "source") {
    return isCreditCard ? amount : -amount;
  }
  return isCreditCard ? -amount : amount;
}

export async function applyBalanceEffects(params: {
  userId: string;
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId?: string;
  multiplier: 1 | -1;
  session?: mongoose.ClientSession;
}): Promise<void> {
  const userObjId = new mongoose.Types.ObjectId(params.userId);
  const sourceAccount = await AccountModel.findOne({
    _id: new mongoose.Types.ObjectId(params.accountId),
    userId: userObjId,
  }).session(params.session ?? null);

  if (!sourceAccount) {
    throw new Error("Payment account not found.");
  }

  const sourceDelta =
    getDeltaForAccount(sourceAccount.type, "source", params.type, params.amount) *
    params.multiplier;

  await AccountModel.updateOne(
    { _id: sourceAccount._id, userId: userObjId },
    { $inc: { balance: sourceDelta } },
    { session: params.session }
  );

  if (params.type === "transfer" && params.toAccountId) {
    const destAccount = await AccountModel.findOne({
      _id: new mongoose.Types.ObjectId(params.toAccountId),
      userId: userObjId,
    }).session(params.session ?? null);

    if (!destAccount) {
      throw new Error("Destination account not found.");
    }

    const destDelta =
      getDeltaForAccount(destAccount.type, "destination", "transfer", params.amount) *
      params.multiplier;

    await AccountModel.updateOne(
      { _id: destAccount._id, userId: userObjId },
      { $inc: { balance: destDelta } },
      { session: params.session }
    );
  }
}

export function serializeTransaction(
  doc: ITransaction,
  accountMap: Map<string, IAccount>
): TransactionDto {
  const srcAcc = accountMap.get(doc.accountId.toString());
  const dstAcc = doc.toAccountId
    ? accountMap.get(doc.toAccountId.toString())
    : undefined;

  return {
    id: doc._id.toString(),
    type: doc.type,
    amount: doc.amount,
    date: doc.date.toISOString(),
    accountId: doc.accountId.toString(),
    accountName: srcAcc?.name ?? "Unknown Account",
    toAccountId: doc.toAccountId ? doc.toAccountId.toString() : null,
    toAccountName: dstAcc?.name ?? null,
    category: doc.category,
    subcategory: doc.subcategory ?? "",
    description: doc.description ?? "",
    isRecurring: doc.isRecurring,
    recurringFrequency: doc.recurringFrequency ?? null,
    nextOccurrenceDate: doc.nextOccurrenceDate
      ? doc.nextOccurrenceDate.toISOString()
      : null,
    createdAt: doc.createdAt.toISOString(),
  };
}

const MONTH_NAMES = [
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

/**
 * Computes cashflow & category analytics while strictly excluding internal transfers
 * from Income and Expense totals.
 */
export function computeTransactionsAnalytics(
  transactions: TransactionDto[]
): TransactionsAnalytics {
  let totalIncome = 0;
  let totalExpense = 0;
  let transferVolume = 0;

  const monthlyMap = new Map<string, { income: number; expense: number }>();
  const expenseCatMap = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type === "transfer") {
      transferVolume += tx.amount;
      continue;
    }

    const d = new Date(tx.date);
    const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const current = monthlyMap.get(monthKey) ?? { income: 0, expense: 0 };

    if (tx.type === "income") {
      totalIncome += tx.amount;
      current.income += tx.amount;
    } else if (tx.type === "expense") {
      totalExpense += tx.amount;
      current.expense += tx.amount;
      expenseCatMap.set(
        tx.category,
        (expenseCatMap.get(tx.category) ?? 0) + tx.amount
      );
    }

    monthlyMap.set(monthKey, current);
  }

  const monthlySeries: MonthlyCashflowPoint[] = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, val]) => {
      const [yr, mo] = monthKey.split("-");
      const label = `${MONTH_NAMES[Number(mo) - 1] ?? mo} ${yr.slice(2)}`;
      return {
        monthKey,
        label,
        income: Math.round(val.income),
        expense: Math.round(val.expense),
        savings: Math.round(val.income - val.expense),
      };
    });

  const expenseByCategory: CategoryBreakdownItem[] = Array.from(
    expenseCatMap.entries()
  )
    .sort(([, a], [, b]) => b - a)
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount),
      percentage:
        totalExpense > 0
          ? Number(((amount / totalExpense) * 100).toFixed(1))
          : 0,
    }));

  const netCashflow = totalIncome - totalExpense;
  const savingsRatePct =
    totalIncome > 0
      ? Number(((netCashflow / totalIncome) * 100).toFixed(1))
      : 0;

  return {
    totalIncome: Math.round(totalIncome),
    totalExpense: Math.round(totalExpense),
    netCashflow: Math.round(netCashflow),
    savingsRatePct,
    transferVolume: Math.round(transferVolume),
    monthlySeries,
    expenseByCategory,
  };
}
