import { describe, expect, it } from "vitest";
import { calculateLoanEmi } from "@/services/emi-calculator";
import { computeNetWorthSummary } from "@/services/liability-service";
import {
  computeTransactionsAnalytics,
  type TransactionDto,
} from "@/services/transaction-service";

describe("Ledger Transfers, EMI & Net Worth Engine", () => {
  it("excludes internal transfers from Income and Expense totals", () => {
    const txs: TransactionDto[] = [
      {
        id: "1",
        type: "income",
        amount: 1_00_000,
        date: "2026-12-01T00:00:00.000Z",
        accountId: "a1",
        accountName: "BRAC Bank",
        toAccountId: null,
        toAccountName: null,
        category: "Salary",
        subcategory: "",
        description: "Monthly salary",
        isRecurring: false,
        recurringFrequency: null,
        nextOccurrenceDate: null,
        createdAt: "2026-12-01T00:00:00.000Z",
      },
      {
        id: "2",
        type: "transfer",
        amount: 30_000,
        date: "2026-12-02T00:00:00.000Z",
        accountId: "a1",
        accountName: "BRAC Bank",
        toAccountId: "a2",
        toAccountName: "bKash",
        category: "Internal Transfer",
        subcategory: "",
        description: "Wallet top-up",
        isRecurring: false,
        recurringFrequency: null,
        nextOccurrenceDate: null,
        createdAt: "2026-12-02T00:00:00.000Z",
      },
      {
        id: "3",
        type: "expense",
        amount: 25_000,
        date: "2026-12-03T00:00:00.000Z",
        accountId: "a2",
        accountName: "bKash",
        toAccountId: null,
        toAccountName: null,
        category: "Groceries",
        subcategory: "",
        description: "Monthly bazar",
        isRecurring: false,
        recurringFrequency: null,
        nextOccurrenceDate: null,
        createdAt: "2026-12-03T00:00:00.000Z",
      },
    ];

    const analytics = computeTransactionsAnalytics(txs);
    expect(analytics.totalIncome).toBe(1_00_000);
    expect(analytics.totalExpense).toBe(25_000);
    expect(analytics.netCashflow).toBe(75_000);
    expect(analytics.transferVolume).toBe(30_000);
    expect(analytics.savingsRatePct).toBe(75);
  });

  it("treats lent_to_others as an Asset and loans/credit cards as Liabilities in Net Worth", () => {
    const netWorth = computeNetWorthSummary({
      accountsSummary: {
        totalLiquidAssets: 5_00_000,
        totalCreditCardDue: 40_000,
        netAccountBalance: 4_60_000,
        activeCount: 2,
        archivedCount: 0,
        byType: {
          cash: 50_000,
          bank: 4_50_000,
          bkash: 0,
          nagad: 0,
          rocket: 0,
          mfs: 0,
          credit_card: 40_000,
        },
      },
      assets: [
        {
          id: "as1",
          category: "gold",
          name: "Gold",
          currentValue: 3_00_000,
          purchaseValue: 2_00_000,
          acquisitionDate: null,
          notes: "",
        },
      ],
      liabilities: [
        {
          id: "l1",
          type: "lent_to_others",
          title: "Lent to colleague",
          counterparty: "Rahim",
          principalAmount: 1_00_000,
          outstandingAmount: 1_00_000,
          interestRatePct: 0,
          emiAmount: 0,
          tenureMonths: 6,
          nextDueDate: null,
          status: "active",
          notes: "",
        },
        {
          id: "l2",
          type: "personal_loan",
          title: "Bank Loan",
          counterparty: "EBL",
          principalAmount: 2_00_000,
          outstandingAmount: 1_60_000,
          interestRatePct: 12,
          emiAmount: 9_000,
          tenureMonths: 24,
          nextDueDate: null,
          status: "active",
          notes: "",
        },
      ],
      investmentAssets: 4_00_000,
    });

    // Total Assets = 5L liquid + 3L gold + 1L receivable + 4L investments = 13,00,000
    expect(netWorth.totalAssets).toBe(13_00_000);
    // Total Liabilities = 40k card + 1.6L loan = 2,00,000
    expect(netWorth.totalLiabilities).toBe(2_00_000);
    expect(netWorth.netWorth).toBe(11_00_000);
  });

  it("computes reducing-balance loan EMI accurately", () => {
    const emi = calculateLoanEmi(10_00_000, 12, 12);
    expect(emi.monthlyEmi).toBe(88_849);
    expect(emi.totalInterest).toBeGreaterThan(60_000);
  });
});
