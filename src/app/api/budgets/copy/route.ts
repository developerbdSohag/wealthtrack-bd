import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { BudgetModel } from "@/models/Budget";
import { getPeriodDateRange } from "@/services/budget-service";

const copySchema = z.object({
  period: z.enum(["monthly", "yearly"]),
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(0).max(12),
});

export async function POST(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_JSON", message: "Invalid JSON payload." },
      },
      { status: 400 }
    );
  }

  const parsed = copySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid target period." },
      },
      { status: 400 }
    );
  }

  const { period, year } = parsed.data;
  const month = period === "yearly" ? 0 : parsed.data.month;
  const ranges = getPeriodDateRange(period, year, month);

  await connectToDatabase();
  const userObjId = new mongoose.Types.ObjectId(authResult.userId);

  const [previousBudgets, currentBudgets] = await Promise.all([
    BudgetModel.find({
      userId: userObjId,
      period,
      year: ranges.prevYear,
      month: ranges.prevMonth,
    }).exec(),
    BudgetModel.find({
      userId: userObjId,
      period,
      year,
      month,
    }).exec(),
  ]);

  if (previousBudgets.length === 0) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "NO_PREVIOUS_BUDGETS",
          message: "No budgets found in the previous period to copy.",
        },
      },
      { status: 404 }
    );
  }

  const existingCategories = new Set(currentBudgets.map((b) => b.category));
  const toInsert = previousBudgets
    .filter((b) => !existingCategories.has(b.category))
    .map((b) => ({
      userId: userObjId,
      period,
      year,
      month,
      category: b.category,
      limitAmount: b.limitAmount,
      alertThresholdPct: b.alertThresholdPct,
      notes: b.notes,
    }));

  if (toInsert.length > 0) {
    await BudgetModel.insertMany(toInsert);
  }

  return NextResponse.json({
    success: true,
    data: { copiedCount: toInsert.length },
  });
}
