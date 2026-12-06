import type { IAsset, ManualAssetCategory } from "@/models/Asset";
import type { ILiability, LiabilityStatus, LiabilityType } from "@/models/Liability";
import type { AccountsSummary } from "@/services/account-service";

export interface LiabilityDto {
  id: string;
  type: LiabilityType;
  title: string;
  counterparty: string;
  principalAmount: number;
  outstandingAmount: number;
  interestRatePct: number;
  emiAmount: number;
  tenureMonths: number;
  nextDueDate: string | null;
  status: LiabilityStatus;
  notes: string;
}

export interface ManualAssetDto {
  id: string;
  category: ManualAssetCategory;
  name: string;
  currentValue: number;
  purchaseValue: number;
  acquisitionDate: string | null;
  notes: string;
}

export interface AmortizationRow {
  month: number;
  emi: number;
  principalPaid: number;
  interestPaid: number;
  remainingBalance: number;
}

export interface DebtRepaymentSimulation {
  baseMonths: number;
  acceleratedMonths: number;
  monthsSaved: number;
  baseTotalInterest: number;
  acceleratedTotalInterest: number;
  interestSaved: number;
  schedule: AmortizationRow[];
}

export interface NetWorthSummary {
  liquidAssets: number;
  manualAssets: number;
  receivablesLent: number;
  investmentAssets: number;
  totalAssets: number;
  creditCardLiabilities: number;
  loanLiabilities: number;
  totalLiabilities: number;
  netWorth: number;
  upcomingDueCount: number;
  upcomingReminders: Array<{
    id: string;
    title: string;
    counterparty: string;
    emiAmount: number;
    outstandingAmount: number;
    nextDueDate: string;
    daysRemaining: number;
  }>;
  allocation: Array<{ name: string; value: number }>;
}

export function serializeLiability(doc: ILiability): LiabilityDto {
  return {
    id: doc._id.toString(),
    type: doc.type,
    title: doc.title,
    counterparty: doc.counterparty,
    principalAmount: doc.principalAmount,
    outstandingAmount: doc.outstandingAmount,
    interestRatePct: doc.interestRatePct,
    emiAmount: doc.emiAmount,
    tenureMonths: doc.tenureMonths,
    nextDueDate: doc.nextDueDate ? doc.nextDueDate.toISOString() : null,
    status: doc.status,
    notes: doc.notes ?? "",
  };
}

export function serializeAsset(doc: IAsset): ManualAssetDto {
  return {
    id: doc._id.toString(),
    category: doc.category,
    name: doc.name,
    currentValue: doc.currentValue,
    purchaseValue: doc.purchaseValue,
    acquisitionDate: doc.acquisitionDate
      ? doc.acquisitionDate.toISOString()
      : null,
    notes: doc.notes ?? "",
  };
}

function runPayoffLoop(
  outstanding: number,
  annualRatePct: number,
  monthlyPayment: number
): { months: number; totalInterest: number; schedule: AmortizationRow[] } {
  let balance = Math.max(0, outstanding);
  const monthlyRate = Math.max(0, annualRatePct) / 100 / 12;
  const schedule: AmortizationRow[] = [];
  let totalInterest = 0;
  let month = 0;

  while (balance > 0.5 && month < 360) {
    month += 1;
    const interest = balance * monthlyRate;
    const effectivePayment =
      monthlyPayment > interest
        ? Math.min(balance + interest, monthlyPayment)
        : balance + interest;
    const principalPaid = Math.max(0, effectivePayment - interest);
    balance = Math.max(0, balance - principalPaid);
    totalInterest += interest;

    if (schedule.length < 24) {
      schedule.push({
        month,
        emi: Math.round(effectivePayment),
        principalPaid: Math.round(principalPaid),
        interestPaid: Math.round(interest),
        remainingBalance: Math.round(balance),
      });
    }
  }

  return {
    months: month,
    totalInterest: Math.round(totalInterest),
    schedule,
  };
}

export function simulateDebtRepayment(params: {
  outstanding: number;
  annualRatePct: number;
  emiAmount: number;
  extraMonthlyPayment: number;
}): DebtRepaymentSimulation {
  const minPay = Math.max(
    params.emiAmount,
    Math.round(params.outstanding * 0.02) || 1000
  );
  const base = runPayoffLoop(params.outstanding, params.annualRatePct, minPay);
  const accelerated = runPayoffLoop(
    params.outstanding,
    params.annualRatePct,
    minPay + Math.max(0, params.extraMonthlyPayment)
  );

  return {
    baseMonths: base.months,
    acceleratedMonths: accelerated.months,
    monthsSaved: Math.max(0, base.months - accelerated.months),
    baseTotalInterest: base.totalInterest,
    acceleratedTotalInterest: accelerated.totalInterest,
    interestSaved: Math.max(0, base.totalInterest - accelerated.totalInterest),
    schedule: accelerated.schedule,
  };
}

export function computeNetWorthSummary(params: {
  accountsSummary: AccountsSummary;
  assets: ManualAssetDto[];
  liabilities: LiabilityDto[];
  investmentAssets?: number;
}): NetWorthSummary {
  const manualAssets = params.assets.reduce(
    (sum, item) => sum + item.currentValue,
    0
  );

  let receivablesLent = 0;
  let loanLiabilities = 0;
  const upcomingReminders: NetWorthSummary["upcomingReminders"] = [];
  const nowMs = Date.now();

  for (const item of params.liabilities) {
    if (item.status === "settled") continue;
    if (item.type === "lent_to_others") {
      receivablesLent += item.outstandingAmount;
    } else {
      loanLiabilities += item.outstandingAmount;
      if (item.nextDueDate) {
        const dueMs = new Date(item.nextDueDate).getTime();
        const daysRemaining = Math.ceil((dueMs - nowMs) / (24 * 60 * 60 * 1000));
        if (daysRemaining <= 14) {
          upcomingReminders.push({
            id: item.id,
            title: item.title,
            counterparty: item.counterparty,
            emiAmount: item.emiAmount,
            outstandingAmount: item.outstandingAmount,
            nextDueDate: item.nextDueDate,
            daysRemaining,
          });
        }
      }
    }
  }

  upcomingReminders.sort((a, b) => a.daysRemaining - b.daysRemaining);

  const liquidAssets = Math.round(params.accountsSummary.totalLiquidAssets);
  const investmentAssets = Math.round(params.investmentAssets ?? 0);
  const totalAssets = Math.round(
    liquidAssets + manualAssets + receivablesLent + investmentAssets
  );

  const creditCardLiabilities = Math.round(
    params.accountsSummary.totalCreditCardDue
  );
  const totalLiabilities = Math.round(creditCardLiabilities + loanLiabilities);
  const netWorth = totalAssets - totalLiabilities;

  const allocation = [
    { name: "Liquid Cash & MFS", value: Math.max(0, liquidAssets) },
    { name: "Physical & Other Assets", value: Math.max(0, Math.round(manualAssets)) },
    { name: "Money Lent (Receivable)", value: Math.max(0, Math.round(receivablesLent)) },
    { name: "Investments", value: Math.max(0, investmentAssets) },
  ].filter((slice) => slice.value > 0);

  return {
    liquidAssets,
    manualAssets: Math.round(manualAssets),
    receivablesLent: Math.round(receivablesLent),
    investmentAssets,
    totalAssets,
    creditCardLiabilities,
    loanLiabilities: Math.round(loanLiabilities),
    totalLiabilities,
    netWorth,
    upcomingDueCount: upcomingReminders.length,
    upcomingReminders,
    allocation,
  };
}
