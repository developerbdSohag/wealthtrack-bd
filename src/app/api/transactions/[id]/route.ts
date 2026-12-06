import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { runWithOptionalTransaction } from "@/lib/db/transaction-runner";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { createTransactionSchema } from "@/lib/validators/transaction";
import { TransactionModel } from "@/models/Transaction";
import {
  applyBalanceEffects,
  computeNextOccurrenceDate,
} from "@/services/transaction-service";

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
        error: { code: "INVALID_ID", message: "Invalid transaction ID." },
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

  const parsed = createTransactionSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid transaction update.",
        },
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (
    !mongoose.isValidObjectId(data.accountId) ||
    (data.type === "transfer" && !mongoose.isValidObjectId(data.toAccountId))
  ) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_ACCOUNT", message: "Invalid account ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  try {
    await runWithOptionalTransaction(async (session) => {
      const existing = await TransactionModel.findOne({
        _id: new mongoose.Types.ObjectId(id),
        userId: new mongoose.Types.ObjectId(authResult.userId),
      }).session(session ?? null);

      if (!existing) {
        throw new Error("NOT_FOUND");
      }

      // Reverse previous balance impact
      await applyBalanceEffects({
        userId: authResult.userId,
        type: existing.type,
        amount: existing.amount,
        accountId: existing.accountId.toString(),
        toAccountId: existing.toAccountId?.toString(),
        multiplier: -1,
        session,
      });

      // Apply updated balance impact
      await applyBalanceEffects({
        userId: authResult.userId,
        type: data.type,
        amount: data.amount,
        accountId: data.accountId,
        toAccountId: data.type === "transfer" ? data.toAccountId : undefined,
        multiplier: 1,
        session,
      });

      const txDate = new Date(data.date);
      existing.type = data.type;
      existing.amount = data.amount;
      existing.date = txDate;
      existing.accountId = new mongoose.Types.ObjectId(data.accountId);
      existing.toAccountId =
        data.type === "transfer" && data.toAccountId
          ? new mongoose.Types.ObjectId(data.toAccountId)
          : undefined;
      existing.category =
        data.type === "transfer" ? "Internal Transfer" : data.category;
      existing.subcategory = data.subcategory || undefined;
      existing.description = data.description || undefined;
      existing.isRecurring = data.isRecurring;
      existing.recurringFrequency = data.isRecurring
        ? data.recurringFrequency
        : undefined;
      existing.nextOccurrenceDate =
        data.isRecurring && data.recurringFrequency
          ? computeNextOccurrenceDate(txDate, data.recurringFrequency)
          : undefined;

      await existing.save({ session });
    });

    return NextResponse.json({ success: true, data: { updatedId: id } });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update transaction.";
    if (message === "NOT_FOUND") {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Transaction not found." },
        },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: "UPDATE_FAILED", message } },
      { status: 400 }
    );
  }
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
        error: { code: "INVALID_ID", message: "Invalid transaction ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  try {
    await runWithOptionalTransaction(async (session) => {
      const existing = await TransactionModel.findOne({
        _id: new mongoose.Types.ObjectId(id),
        userId: new mongoose.Types.ObjectId(authResult.userId),
      }).session(session ?? null);

      if (!existing) {
        throw new Error("NOT_FOUND");
      }

      await applyBalanceEffects({
        userId: authResult.userId,
        type: existing.type,
        amount: existing.amount,
        accountId: existing.accountId.toString(),
        toAccountId: existing.toAccountId?.toString(),
        multiplier: -1,
        session,
      });

      await TransactionModel.deleteOne(
        {
          _id: existing._id,
          userId: new mongoose.Types.ObjectId(authResult.userId),
        },
        { session }
      );
    });

    return NextResponse.json({ success: true, data: { deletedId: id } });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete transaction.";
    if (message === "NOT_FOUND") {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Transaction not found." },
        },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: "DELETE_FAILED", message } },
      { status: 400 }
    );
  }
}
