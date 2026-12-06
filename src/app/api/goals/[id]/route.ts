import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { updateGoalSchema } from "@/lib/validators/goal";
import { GoalModel } from "@/models/Goal";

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
        error: { code: "INVALID_ID", message: "Invalid goal ID." },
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

  const parsed = updateGoalSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid goal update.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const doc = await GoalModel.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!doc) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Goal not found." },
      },
      { status: 404 }
    );
  }

  const u = parsed.data;
  if (u.title !== undefined) doc.title = u.title;
  if (u.category !== undefined) doc.category = u.category;
  if (u.targetAmount !== undefined) doc.targetAmount = u.targetAmount;
  if (u.currentAmount !== undefined) doc.currentAmount = u.currentAmount;
  if (u.monthlyContribution !== undefined) doc.monthlyContribution = u.monthlyContribution;
  if (u.annualSipStepUpPct !== undefined) doc.annualSipStepUpPct = u.annualSipStepUpPct;
  if (u.expectedReturnPct !== undefined) doc.expectedReturnPct = u.expectedReturnPct;
  if (u.inflationPct !== undefined) doc.inflationPct = u.inflationPct;
  if (u.durationYears !== undefined) doc.durationYears = u.durationYears;
  if (u.linkToNetWorth !== undefined) doc.linkToNetWorth = u.linkToNetWorth;
  if (u.notes !== undefined) doc.notes = u.notes || undefined;

  await doc.save();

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
        error: { code: "INVALID_ID", message: "Invalid goal ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const deleted = await GoalModel.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!deleted) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Goal not found." },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { deletedId: id },
  });
}
