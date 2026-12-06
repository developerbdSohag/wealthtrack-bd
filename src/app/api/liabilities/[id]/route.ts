import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { updateLiabilitySchema } from "@/lib/validators/liability";
import { LiabilityModel } from "@/models/Liability";
import { serializeLiability } from "@/services/liability-service";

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
        error: { code: "INVALID_ID", message: "Invalid liability ID." },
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

  const parsed = updateLiabilitySchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid update input.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const doc = await LiabilityModel.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!doc) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Record not found." },
      },
      { status: 404 }
    );
  }

  const u = parsed.data;
  if (u.title !== undefined) doc.title = u.title;
  if (u.counterparty !== undefined) doc.counterparty = u.counterparty;
  if (u.interestRatePct !== undefined) doc.interestRatePct = u.interestRatePct;
  if (u.emiAmount !== undefined) doc.emiAmount = u.emiAmount;
  if (u.notes !== undefined) doc.notes = u.notes || undefined;

  if (u.paymentAmount !== undefined) {
    doc.outstandingAmount = Math.max(0, doc.outstandingAmount - u.paymentAmount);
    if (doc.nextDueDate && doc.outstandingAmount > 0) {
      const next = new Date(doc.nextDueDate);
      next.setMonth(next.getMonth() + 1);
      doc.nextDueDate = next;
    }
  } else if (u.outstandingAmount !== undefined) {
    doc.outstandingAmount = u.outstandingAmount;
  }

  if (u.nextDueDate !== undefined) {
    doc.nextDueDate = u.nextDueDate ? new Date(u.nextDueDate) : undefined;
  }

  if (u.status !== undefined) {
    doc.status = u.status;
  } else {
    doc.status = doc.outstandingAmount <= 0 ? "settled" : "active";
  }

  await doc.save();

  return NextResponse.json({
    success: true,
    data: { liability: serializeLiability(doc) },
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
        error: { code: "INVALID_ID", message: "Invalid liability ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const deleted = await LiabilityModel.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!deleted) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Record not found." },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { deletedId: id },
  });
}
