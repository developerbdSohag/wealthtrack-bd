import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { updateBudgetSchema } from "@/lib/validators/budget";
import { BudgetModel } from "@/models/Budget";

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
        error: { code: "INVALID_ID", message: "Invalid budget ID." },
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

  const parsed = updateBudgetSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid budget update.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const budget = await BudgetModel.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!budget) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Budget not found." },
      },
      { status: 404 }
    );
  }

  if (parsed.data.limitAmount !== undefined) {
    budget.limitAmount = parsed.data.limitAmount;
  }
  if (parsed.data.alertThresholdPct !== undefined) {
    budget.alertThresholdPct = parsed.data.alertThresholdPct;
  }
  if (parsed.data.notes !== undefined) {
    budget.notes = parsed.data.notes || undefined;
  }

  await budget.save();

  return NextResponse.json({
    success: true,
    data: { updatedId: id },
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
        error: { code: "INVALID_ID", message: "Invalid budget ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const deleted = await BudgetModel.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!deleted) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Budget not found." },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { deletedId: id },
  });
}
