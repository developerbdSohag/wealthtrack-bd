import { NextResponse } from "next/server";
import mongoose from "mongoose";
import type { AssessmentYearId } from "@/config/tax-rules/bd-tax-rules";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import {
  taxProfileInputSchema,
  type TaxProfileInput,
} from "@/lib/validators/tax";
import { AccountModel } from "@/models/Account";
import { AssetModel } from "@/models/Asset";
import { InvestmentModel } from "@/models/Investment";
import { LiabilityModel } from "@/models/Liability";
import { TaxProfileModel } from "@/models/TaxProfile";
import { TransactionModel } from "@/models/Transaction";
import { UserModel } from "@/models/User";
import { computeAccountsSummary, serializeAccount } from "@/services/account-service";
import { computeBdTaxReturn } from "@/services/bd-tax-engine";
import { computePortfolioSummary, serializeInvestment } from "@/services/investment-service";
import { computeNetWorthSummary, serializeAsset, serializeLiability } from "@/services/liability-service";

function getIncomeYearRangeForAy(ay: AssessmentYearId): {
  start: Date;
  end: Date;
} {
  // AY 2026-2027 => Income Year Jul 1, 2025 – Jun 30, 2026
  const startYear = ay === "2026-2027" ? 2025 : 2024;
  return {
    start: new Date(Date.UTC(startYear, 6, 1, 0, 0, 0)),
    end: new Date(Date.UTC(startYear + 1, 6, 1, 0, 0, 0)),
  };
}

async function buildLedgerPrefill(
  userId: string,
  ay: AssessmentYearId
): Promise<TaxProfileInput> {
  const userObjId = new mongoose.Types.ObjectId(userId);
  const { start, end } = getIncomeYearRangeForAy(ay);

  const [userDoc, txDocs, accountDocs, assetDocs, liabilityDocs, investmentDocs] =
    await Promise.all([
      UserModel.findById(userObjId).lean(),
      TransactionModel.find({
        userId: userObjId,
        type: { $in: ["income", "expense"] },
        date: { $gte: start, $lt: end },
      }).lean(),
      AccountModel.find({ userId: userObjId }).exec(),
      AssetModel.find({ userId: userObjId }).exec(),
      LiabilityModel.find({ userId: userObjId }).exec(),
      InvestmentModel.find({ userId: userObjId }).exec(),
    ]);

  let salaryIncome = 0;
  let rentalIncome = 0;
  let businessOrFreelance = 0;
  let investmentAndDividend = 0;
  let otherTaxableIncome = 0;

  let householdAndFood = 0;
  let housingAndUtilities = 0;
  let transportAndMedical = 0;
  let educationAndPersonal = 0;

  for (const tx of txDocs) {
    if (tx.type === "income") {
      if (tx.category === "Salary") salaryIncome += tx.amount;
      else if (tx.category === "Rental Income") rentalIncome += tx.amount;
      else if (
        tx.category === "Business Income" ||
        tx.category === "Freelance Income"
      ) {
        businessOrFreelance += tx.amount;
      } else if (tx.category === "Investment Income") {
        investmentAndDividend += tx.amount;
      } else {
        otherTaxableIncome += tx.amount;
      }
    } else if (tx.type === "expense") {
      if (tx.category === "Groceries" || tx.category === "Family") {
        householdAndFood += tx.amount;
      } else if (tx.category === "Household" || tx.category === "Utilities") {
        housingAndUtilities += tx.amount;
      } else if (tx.category === "Transportation" || tx.category === "Medical") {
        transportAndMedical += tx.amount;
      } else {
        educationAndPersonal += tx.amount;
      }
    }
  }

  let dpsAnnual = 0;
  let sanchayapatraTotal = 0;
  let stocksAndMfTotal = 0;

  for (const inv of investmentDocs) {
    if (inv.assetType === "dps") {
      dpsAnnual +=
        inv.monthlyContribution > 0
          ? inv.monthlyContribution * 12
          : inv.initialInvestment;
    } else if (inv.assetType === "sanchayapatra") {
      sanchayapatraTotal += inv.initialInvestment;
    } else if (
      inv.assetType === "stock" ||
      inv.assetType === "mutual_fund" ||
      inv.assetType === "sip"
    ) {
      stocksAndMfTotal += inv.initialInvestment;
    }
  }

  const netWorth = computeNetWorthSummary({
    accountsSummary: computeAccountsSummary(accountDocs.map(serializeAccount)),
    assets: assetDocs.map(serializeAsset),
    liabilities: liabilityDocs.map(serializeLiability),
    investmentAssets: computePortfolioSummary(
      investmentDocs.map(serializeInvestment)
    ).totalCurrentValue,
  });

  // Allocate recorded salary cleanly into standard BD salary structure (55% basic, 25% HRA, 10% med, 5% conv, 5% bonus)
  const roundedSalary = Math.round(salaryIncome);
  const basicPay = Math.round(roundedSalary * 0.55);
  const houseRentAllowance = Math.round(roundedSalary * 0.25);
  const medicalAllowance = Math.round(roundedSalary * 0.1);
  const conveyanceAllowance = Math.round(roundedSalary * 0.05);
  const festivalBonus = Math.max(
    0,
    roundedSalary -
      basicPay -
      houseRentAllowance -
      medicalAllowance -
      conveyanceAllowance
  );

  return {
    assessmentYear: ay,
    taxpayerCategory: userDoc?.preferences?.taxpayerCategory ?? "general",
    region: "metro_dhaka_ctg",
    isFirstTimeFiler: false,
    hasDisabledDependent: false,
    salaryBreakdown: {
      basicPay,
      houseRentAllowance,
      medicalAllowance,
      conveyanceAllowance,
      festivalBonus,
      employerProvidentFund: 0,
      wppfReceived: 0,
      gratuityReceived: 0,
    },
    otherIncome: {
      rentalIncome: Math.round(rentalIncome),
      businessOrFreelance: Math.round(businessOrFreelance),
      investmentAndDividend: Math.round(investmentAndDividend),
      otherTaxableIncome: Math.round(otherTaxableIncome),
    },
    eligibleInvestments: {
      dpsContribution: Math.round(dpsAnnual),
      sanchayapatraPurchase: Math.round(sanchayapatraTotal),
      providentFundBoth: 0,
      lifeInsurancePremium: 0,
      stocksAndMutualFunds: Math.round(stocksAndMfTotal),
    },
    tdsAndAdvanceTax: 0,
    assetsStatement: {
      cashAndBankDeposits: netWorth.liquidAssets,
      investmentsAndSanchayapatra: netWorth.investmentAssets,
      propertyAndGold: netWorth.manualAssets + netWorth.receivablesLent,
      totalLiabilities: netWorth.totalLiabilities,
    },
    expenditureStatement: {
      householdAndFood: Math.round(householdAndFood),
      housingAndUtilities: Math.round(housingAndUtilities),
      transportAndMedical: Math.round(transportAndMedical),
      educationAndPersonal: Math.round(educationAndPersonal),
      taxAndLoanInterestPaid: 0,
    },
  };
}

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  const { searchParams } = new URL(request.url);
  const ayParam = searchParams.get("assessmentYear");
  const ay: AssessmentYearId =
    ayParam === "2025-2026" ? "2025-2026" : "2026-2027";
  const prefillOnly = searchParams.get("prefill") === "true";

  await connectToDatabase();
  const userObjId = new mongoose.Types.ObjectId(authResult.userId);

  const existing = prefillOnly
    ? null
    : await TaxProfileModel.findOne({
        userId: userObjId,
        assessmentYear: ay,
      }).lean();

  const profileInput: TaxProfileInput = existing
    ? taxProfileInputSchema.parse({
        assessmentYear: existing.assessmentYear,
        taxpayerCategory: existing.taxpayerCategory,
        region: existing.region,
        isFirstTimeFiler: existing.isFirstTimeFiler,
        hasDisabledDependent: existing.hasDisabledDependent,
        salaryBreakdown: existing.salaryBreakdown,
        otherIncome: existing.otherIncome,
        eligibleInvestments: existing.eligibleInvestments,
        tdsAndAdvanceTax: existing.tdsAndAdvanceTax,
        assetsStatement: existing.assetsStatement,
        expenditureStatement: existing.expenditureStatement,
      })
    : await buildLedgerPrefill(authResult.userId, ay);

  const computation = computeBdTaxReturn(profileInput);

  return NextResponse.json({
    success: true,
    data: {
      isSaved: Boolean(existing),
      profile: profileInput,
      computation,
    },
  });
}

export async function PUT(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_JSON", message: "Invalid JSON payload." },
      },
      { status: 400 }
    );
  }

  const sanitized =
    rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)
      ? stripMongoOperators(rawBody as Record<string, unknown>)
      : rawBody;

  const parsed = taxProfileInputSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid tax profile input.",
        },
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  await connectToDatabase();
  const userObjId = new mongoose.Types.ObjectId(authResult.userId);

  await TaxProfileModel.findOneAndUpdate(
    { userId: userObjId, assessmentYear: data.assessmentYear },
    {
      $set: {
        userId: userObjId,
        ...data,
      },
    },
    { upsert: true, new: true }
  );

  const computation = computeBdTaxReturn(data);

  return NextResponse.json({
    success: true,
    data: {
      isSaved: true,
      profile: data,
      computation,
    },
  });
}
