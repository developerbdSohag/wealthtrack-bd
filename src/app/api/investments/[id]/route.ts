import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { updateInvestmentSchema } from "@/lib/validators/investment";
import { InvestmentModel } from "@/models/Investment";
import { serializeInvestment } from "@/services/investment-service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_ID", message: "Invalid investment ID." },
      },
      { status: 400 }
    );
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

  const parsed = updateInvestmentSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid investment update.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const doc = await InvestmentModel.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!doc) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Investment not found." },
      },
      { status: 404 }
    );
  }

  const u = parsed.data;
  if (u.assetType !== undefined) doc.assetType = u.assetType;
  if (u.name !== undefined) doc.name = u.name;
  if (u.symbol !== undefined) doc.symbol = u.symbol || undefined;
  if (u.exchange !== undefined) doc.exchange = u.exchange;
  if (u.institution !== undefined) doc.institution = u.institution || undefined;
  if (u.initialInvestment !== undefined) doc.initialInvestment = u.initialInvestment;
  if (u.monthlyContribution !== undefined) doc.monthlyContribution = u.monthlyContribution;
  if (u.purchaseDate !== undefined) doc.purchaseDate = new Date(u.purchaseDate);
  if (u.maturityDate !== undefined) {
    doc.maturityDate = u.maturityDate ? new Date(u.maturityDate) : undefined;
  }
  if (u.interestRatePct !== undefined) doc.interestRatePct = u.interestRatePct;
  if (u.units !== undefined) doc.units = u.units;
  if (u.avgBuyPrice !== undefined) doc.avgBuyPrice = u.avgBuyPrice;
  if (u.currentUnitPrice !== undefined) {
    doc.currentUnitPrice = u.currentUnitPrice;
    doc.priceSource = "MANUAL";
    doc.lastPriceUpdatedAt = new Date();
  }
  if (u.currentValue !== undefined) {
    doc.currentValue = u.currentValue;
    doc.priceSource = "MANUAL";
    doc.lastPriceUpdatedAt = new Date();
  }
  if (u.realizedPnl !== undefined) doc.realizedPnl = u.realizedPnl;
  if (u.dividendIncome !== undefined) doc.dividendIncome = u.dividendIncome;
  if (u.notes !== undefined) doc.notes = u.notes || undefined;

  if (doc.units > 0 && doc.currentUnitPrice > 0) {
    doc.currentValue = Math.round(doc.units * doc.currentUnitPrice);
  }

  await doc.save();

  return NextResponse.json({
    success: true,
    data: { investment: serializeInvestment(doc) },
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_ID", message: "Invalid investment ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const deleted = await InvestmentModel.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!deleted) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Investment not found." },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { deletedId: id },
  });
}
