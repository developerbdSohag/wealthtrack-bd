import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { createGoalSchema } from "@/lib/validators/goal";
import { AccountModel } from "@/models/Account";
import { AssetModel } from "@/models/Asset";
import { GoalModel } from "@/models/Goal";
import { InvestmentModel } from "@/models/Investment";
import { LiabilityModel } from "@/models/Liability";
import {
  computeAccountsSummary,
  serializeAccount,
} from "@/services/account-service";
import { serializeGoal } from "@/services/goal-service";
import {
  computePortfolioSummary,
  serializeInvestment,
} from "@/services/investment-service";
import {
  computeNetWorthSummary,
  serializeAsset,
  serializeLiability,
} from "@/services/liability-service";

async function getLiveNetWorth(userId: string): Promise<number> {
  const userObjId = new mongoose.Types.ObjectId(userId);
  const [accounts, assets, liabilities, investments] = await Promise.all([
    AccountModel.find({ userId: userObjId }).exec(),
    AssetModel.find({ userId: userObjId }).exec(),
    LiabilityModel.find({ userId: userObjId }).exec(),
    InvestmentModel.find({ userId: userObjId }).exec(),
  ]);

  const netWorth = computeNetWorthSummary({
    accountsSummary: computeAccountsSummary(accounts.map(serializeAccount)),
    assets: assets.map(serializeAsset),
    liabilities: liabilities.map(serializeLiability),
    investmentAssets: computePortfolioSummary(
      investments.map(serializeInvestment)
    ).totalCurrentValue,
  });

  return netWorth.netWorth;
}

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const userObjId = new mongoose.Types.ObjectId(authResult.userId);

  const [goalDocs, liveNetWorth] = await Promise.all([
    GoalModel.find({ userId: userObjId }).sort({ createdAt: -1 }).exec(),
    getLiveNetWorth(authResult.userId),
  ]);

  const goals = goalDocs.map((doc) => serializeGoal(doc, liveNetWorth));

  return NextResponse.json({
    success: true,
    data: {
      goals,
      liveNetWorth,
    },
  });
}

export async function POST(request: Request) {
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

  const parsed = createGoalSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid goal input.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const d = parsed.data;
  const created = await GoalModel.create({
    userId: new mongoose.Types.ObjectId(authResult.userId),
    title: d.title,
    category: d.category,
    targetAmount: d.targetAmount,
    currentAmount: d.currentAmount,
    monthlyContribution: d.monthlyContribution,
    annualSipStepUpPct: d.annualSipStepUpPct,
    expectedReturnPct: d.expectedReturnPct,
    inflationPct: d.inflationPct,
    durationYears: d.durationYears,
    linkToNetWorth: d.linkToNetWorth,
    notes: d.notes || undefined,
  });

  const liveNetWorth = await getLiveNetWorth(authResult.userId);

  return NextResponse.json(
    {
      success: true,
      data: { goal: serializeGoal(created, liveNetWorth) },
    },
    { status: 201 }
  );
}
