import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { runWithOptionalTransaction } from "@/lib/db/transaction-runner";
import { escapeRegex, stripMongoOperators } from "@/lib/security/sanitize";
import { createTransactionSchema } from "@/lib/validators/transaction";
import { AccountModel, type IAccount } from "@/models/Account";
import { TransactionModel } from "@/models/Transaction";
import {
  applyBalanceEffects,
  computeNextOccurrenceDate,
  computeTransactionsAnalytics,
  serializeTransaction,
} from "@/services/transaction-service";

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const category = searchParams.get("category");
  const accountId = searchParams.get("accountId");
  const yearParam = searchParams.get("year");
  const monthParam = searchParams.get("month");
  const search = searchParams.get("search")?.trim() ?? "";

  await connectToDatabase();

  const userObjectId = new mongoose.Types.ObjectId(authResult.userId);
  const filter: Record<string, unknown> = { userId: userObjectId };

  if (type === "income" || type === "expense" || type === "transfer") {
    filter.type = type;
  }
  if (category && category !== "all") {
    filter.category = category;
  }
  if (accountId && accountId !== "all" && mongoose.isValidObjectId(accountId)) {
    const accObjId = new mongoose.Types.ObjectId(accountId);
    filter.$or = [{ accountId: accObjId }, { toAccountId: accObjId }];
  }

  if (yearParam && yearParam !== "all") {
    const year = Number(yearParam);
    if (Number.isInteger(year) && year >= 2000 && year <= 2100) {
      if (monthParam && monthParam !== "all") {
        const month = Number(monthParam);
        if (Number.isInteger(month) && month >= 1 && month <= 12) {
          const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
          const end = new Date(Date.UTC(year, month, 1, 0, 0, 0));
          filter.date = { $gte: start, $lt: end };
        }
      } else {
        const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
        const end = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0));
        filter.date = { $gte: start, $lt: end };
      }
    }
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    const searchConditions = [
      { description: regex },
      { category: regex },
      { subcategory: regex },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
      delete filter.$or;
    } else {
      filter.$or = searchConditions;
    }
  }

  const [accounts, docs] = await Promise.all([
    AccountModel.find({ userId: userObjectId }).exec(),
    TransactionModel.find(filter).sort({ date: -1, createdAt: -1 }).limit(1000).exec(),
  ]);

  const accountMap = new Map<string, IAccount>(
    accounts.map((acc) => [acc._id.toString(), acc])
  );

  const transactions = docs.map((doc) => serializeTransaction(doc, accountMap));
  const analytics = computeTransactionsAnalytics(transactions);

  const now = new Date();
  const dueRecurringCount = docs.filter(
    (doc) => doc.isRecurring && doc.nextOccurrenceDate && doc.nextOccurrenceDate <= now
  ).length;

  return NextResponse.json({
    success: true,
    data: {
      transactions,
      analytics,
      dueRecurringCount,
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

  const parsed = createTransactionSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid transaction.",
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
        error: { code: "INVALID_ACCOUNT", message: "Invalid payment account ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  try {
    const created = await runWithOptionalTransaction(async (session) => {
      const txDate = new Date(data.date);
      const nextOccurrenceDate =
        data.isRecurring && data.recurringFrequency
          ? computeNextOccurrenceDate(txDate, data.recurringFrequency)
          : undefined;

      await applyBalanceEffects({
        userId: authResult.userId,
        type: data.type,
        amount: data.amount,
        accountId: data.accountId,
        toAccountId: data.type === "transfer" ? data.toAccountId : undefined,
        multiplier: 1,
        session,
      });

      const [doc] = await TransactionModel.create(
        [
          {
            userId: new mongoose.Types.ObjectId(authResult.userId),
            type: data.type,
            amount: data.amount,
            date: txDate,
            accountId: new mongoose.Types.ObjectId(data.accountId),
            toAccountId:
              data.type === "transfer" && data.toAccountId
                ? new mongoose.Types.ObjectId(data.toAccountId)
                : undefined,
            category:
              data.type === "transfer" ? "Internal Transfer" : data.category,
            subcategory: data.subcategory || undefined,
            description: data.description || undefined,
            isRecurring: data.isRecurring,
            recurringFrequency: data.isRecurring
              ? data.recurringFrequency
              : undefined,
            nextOccurrenceDate,
          },
        ],
        { session }
      );

      return doc;
    });

    return NextResponse.json(
      {
        success: true,
        data: { id: created._id.toString() },
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to record transaction.";
    return NextResponse.json(
      {
        success: false,
        error: { code: "TRANSACTION_ERROR", message },
      },
      { status: 400 }
    );
  }
}
