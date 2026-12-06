import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { createBudgetSchema } from "@/lib/validators/budget";
import { BudgetModel, type BudgetPeriod } from "@/models/Budget";
import {
  aggregateCategoryTotals,
  buildBudgetAnalysis,
  getPeriodDateRange,
} from "@/services/budget-service";

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const periodParam = searchParams.get("period");
  const period: BudgetPeriod = periodParam === "yearly" ? "yearly" : "monthly";
  const year = Number(searchParams.get("year") ?? now.getFullYear());
  const month =
    period === "yearly"
      ? 0
      : Number(searchParams.get("month") ?? now.getMonth() + 1);

  if (
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100 ||
    (period === "monthly" && (!Number.isInteger(month) || month < 1 || month > 12))
  ) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_PERIOD", message: "Invalid budget year or month." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const userObjId = new mongoose.Types.ObjectId(authResult.userId);
  const ranges = getPeriodDateRange(period, year, month);

  const [budgets, currentTotals, previousTotals] = await Promise.all([
    BudgetModel.find({
      userId: userObjId,
      period,
      year,
      month,
    })
      .sort({ category: 1 })
      .exec(),
    aggregateCategoryTotals({
      userId: authResult.userId,
      start: ranges.currentStart,
      end: ranges.currentEnd,
    }),
    aggregateCategoryTotals({
      userId: authResult.userId,
      start: ranges.prevStart,
      end: ranges.prevEnd,
    }),
  ]);

  const analysis = buildBudgetAnalysis({
    budgets,
    period,
    year,
    month,
    currentTotals,
    previousExpensesByCategory: previousTotals.expensesByCategory,
  });

  return NextResponse.json({
    success: true,
    data: analysis,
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

  const parsed = createBudgetSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid budget input.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const data = parsed.data;
  const userObjId = new mongoose.Types.ObjectId(authResult.userId);

  const existing = await BudgetModel.findOne({
    userId: userObjId,
    period: data.period,
    year: data.year,
    month: data.month,
    category: data.category,
  });

  if (existing) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "DUPLICATE_BUDGET",
          message: `A ${data.period} budget for ${data.category} already exists for this period.`,
        },
      },
      { status: 409 }
    );
  }

  const created = await BudgetModel.create({
    userId: userObjId,
    period: data.period,
    year: data.year,
    month: data.month,
    category: data.category,
    limitAmount: data.limitAmount,
    alertThresholdPct: data.alertThresholdPct,
    notes: data.notes || undefined,
  });

  return NextResponse.json(
    {
      success: true,
      data: { id: created._id.toString() },
    },
    { status: 201 }
  );
}
