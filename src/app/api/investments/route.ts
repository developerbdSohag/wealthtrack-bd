import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { createInvestmentSchema } from "@/lib/validators/investment";
import { InvestmentModel } from "@/models/Investment";
import {
  computePortfolioSummary,
  serializeInvestment,
} from "@/services/investment-service";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const docs = await InvestmentModel.find({
    userId: new mongoose.Types.ObjectId(authResult.userId),
  })
    .sort({ currentValue: -1, createdAt: -1 })
    .exec();

  const investments = docs.map(serializeInvestment);
  const summary = computePortfolioSummary(investments);

  return NextResponse.json({
    success: true,
    data: {
      investments,
      summary,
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

  const parsed = createInvestmentSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid investment input.",
        },
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const computedCurrentValue =
    d.currentValue > 0
      ? d.currentValue
      : d.units > 0 && d.currentUnitPrice > 0
        ? d.units * d.currentUnitPrice
        : d.initialInvestment;

  await connectToDatabase();
  const created = await InvestmentModel.create({
    userId: new mongoose.Types.ObjectId(authResult.userId),
    assetType: d.assetType,
    name: d.name,
    symbol: d.symbol || undefined,
    exchange: d.exchange,
    institution: d.institution || undefined,
    initialInvestment: d.initialInvestment,
    monthlyContribution: d.monthlyContribution,
    purchaseDate: new Date(d.purchaseDate),
    maturityDate: d.maturityDate ? new Date(d.maturityDate) : undefined,
    interestRatePct: d.interestRatePct,
    units: d.units,
    avgBuyPrice: d.avgBuyPrice,
    currentUnitPrice: d.currentUnitPrice,
    currentValue: computedCurrentValue,
    realizedPnl: d.realizedPnl,
    dividendIncome: d.dividendIncome,
    priceSource: "MANUAL",
    lastPriceUpdatedAt: new Date(),
    notes: d.notes || undefined,
  });

  return NextResponse.json(
    {
      success: true,
      data: { investment: serializeInvestment(created) },
    },
    { status: 201 }
  );
}
