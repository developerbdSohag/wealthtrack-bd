import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { createLiabilitySchema } from "@/lib/validators/liability";
import { LiabilityModel } from "@/models/Liability";
import { calculateLoanEmi } from "@/services/emi-calculator";
import { serializeLiability } from "@/services/liability-service";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const docs = await LiabilityModel.find({
    userId: new mongoose.Types.ObjectId(authResult.userId),
  })
    .sort({ status: 1, nextDueDate: 1, createdAt: -1 })
    .exec();

  return NextResponse.json({
    success: true,
    data: {
      liabilities: docs.map(serializeLiability),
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

  const parsed = createLiabilitySchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid liability input.",
        },
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const computedEmi =
    data.emiAmount > 0
      ? data.emiAmount
      : data.type !== "informal_borrowed" &&
          data.type !== "lent_to_others" &&
          data.principalAmount > 0
        ? calculateLoanEmi(
            data.principalAmount,
            data.interestRatePct,
            data.tenureMonths
          ).monthlyEmi
        : 0;

  await connectToDatabase();
  const created = await LiabilityModel.create({
    userId: new mongoose.Types.ObjectId(authResult.userId),
    type: data.type,
    title: data.title,
    counterparty: data.counterparty,
    principalAmount: data.principalAmount,
    outstandingAmount: data.outstandingAmount,
    interestRatePct: data.interestRatePct,
    emiAmount: computedEmi,
    tenureMonths: data.tenureMonths,
    nextDueDate: data.nextDueDate ? new Date(data.nextDueDate) : undefined,
    status: data.outstandingAmount <= 0 ? "settled" : "active",
    notes: data.notes || undefined,
  });

  return NextResponse.json(
    {
      success: true,
      data: { liability: serializeLiability(created) },
    },
    { status: 201 }
  );
}
