import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { runWithOptionalTransaction } from "@/lib/db/transaction-runner";
import { TransactionModel } from "@/models/Transaction";
import {
  applyBalanceEffects,
  computeNextOccurrenceDate,
} from "@/services/transaction-service";

/**
 * Processes due recurring transactions for the authenticated user,
 * posting new ledger entries and advancing nextOccurrenceDate atomically.
 */
export async function POST() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const now = new Date();
  const userObjId = new mongoose.Types.ObjectId(authResult.userId);

  const dueTemplates = await TransactionModel.find({
    userId: userObjId,
    isRecurring: true,
    nextOccurrenceDate: { $lte: now },
  }).exec();

  let processedCount = 0;

  for (const template of dueTemplates) {
    if (!template.recurringFrequency || !template.nextOccurrenceDate) {
      continue;
    }

    await runWithOptionalTransaction(async (session) => {
      const occurrenceDate = template.nextOccurrenceDate!;
      const nextDate = computeNextOccurrenceDate(
        occurrenceDate,
        template.recurringFrequency!
      );

      await applyBalanceEffects({
        userId: authResult.userId,
        type: template.type,
        amount: template.amount,
        accountId: template.accountId.toString(),
        toAccountId: template.toAccountId?.toString(),
        multiplier: 1,
        session,
      });

      await TransactionModel.create(
        [
          {
            userId: userObjId,
            type: template.type,
            amount: template.amount,
            date: occurrenceDate,
            accountId: template.accountId,
            toAccountId: template.toAccountId,
            category: template.category,
            subcategory: template.subcategory,
            description: template.description
              ? `${template.description} (Recurring)`
              : "Recurring entry",
            isRecurring: false,
          },
        ],
        { session }
      );

      await TransactionModel.updateOne(
        { _id: template._id, userId: userObjId },
        { $set: { nextOccurrenceDate: nextDate } },
        { session }
      );
    });

    processedCount += 1;
  }

  return NextResponse.json({
    success: true,
    data: { processedCount },
  });
}
