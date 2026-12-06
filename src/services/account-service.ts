import mongoose from "mongoose";
import { AccountModel, type AccountType, type IAccount } from "@/models/Account";
import type { SupportedCurrency } from "@/types/finance";

export interface AccountDto {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: SupportedCurrency;
  institution: string;
  accountNumberMasked: string;
  creditLimit: number | null;
  includeInNetWorth: boolean;
  isArchived: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccountsSummary {
  totalLiquidAssets: number;
  totalCreditCardDue: number;
  netAccountBalance: number;
  activeCount: number;
  archivedCount: number;
  byType: Record<AccountType, number>;
}

export function serializeAccount(doc: IAccount): AccountDto {
  return {
    id: doc._id.toString(),
    name: doc.name,
    type: doc.type,
    balance: doc.balance,
    currency: doc.currency,
    institution: doc.institution ?? "",
    accountNumberMasked: doc.accountNumberMasked ?? "",
    creditLimit: typeof doc.creditLimit === "number" ? doc.creditLimit : null,
    includeInNetWorth: doc.includeInNetWorth,
    isArchived: doc.isArchived,
    notes: doc.notes ?? "",
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function computeAccountsSummary(accounts: AccountDto[]): AccountsSummary {
  const byType: Record<AccountType, number> = {
    cash: 0,
    bank: 0,
    bkash: 0,
    nagad: 0,
    rocket: 0,
    mfs: 0,
    credit_card: 0,
  };

  let totalLiquidAssets = 0;
  let totalCreditCardDue = 0;
  let activeCount = 0;
  let archivedCount = 0;

  for (const acc of accounts) {
    if (acc.isArchived) {
      archivedCount += 1;
      continue;
    }
    activeCount += 1;
    byType[acc.type] += acc.balance;

    if (!acc.includeInNetWorth) continue;

    if (acc.type === "credit_card") {
      totalCreditCardDue += Math.max(0, acc.balance);
    } else {
      totalLiquidAssets += acc.balance;
    }
  }

  return {
    totalLiquidAssets,
    totalCreditCardDue,
    netAccountBalance: totalLiquidAssets - totalCreditCardDue,
    activeCount,
    archivedCount,
    byType,
  };
}

/**
 * Atomically adjusts an account balance scoped by userId (ready for Phase 5 transactions/transfers).
 */
export async function adjustAccountBalanceAtomic(params: {
  accountId: string;
  userId: string;
  delta: number;
  session?: mongoose.ClientSession;
}): Promise<IAccount | null> {
  return AccountModel.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(params.accountId),
      userId: new mongoose.Types.ObjectId(params.userId),
      isArchived: false,
    },
    { $inc: { balance: params.delta } },
    { new: true, session: params.session }
  );
}
