import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { createAccountSchema } from "@/lib/validators/account";
import { AccountModel } from "@/models/Account";
import {
  computeAccountsSummary,
  serializeAccount,
} from "@/services/account-service";

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  const { searchParams } = new URL(request.url);
  const includeArchived = searchParams.get("includeArchived") === "true";

  await connectToDatabase();

  const userObjectId = new mongoose.Types.ObjectId(authResult.userId);
  const allAccounts = await AccountModel.find({ userId: userObjectId })
    .sort({ isArchived: 1, createdAt: -1 })
    .exec();

  const serializedAll = allAccounts.map(serializeAccount);
  const summary = computeAccountsSummary(serializedAll);
  const visible = includeArchived
    ? serializedAll
    : serializedAll.filter((a) => !a.isArchived);

  return NextResponse.json({
    success: true,
    data: {
      accounts: visible,
      summary,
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

  const parsed = createAccountSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid account details.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const data = parsed.data;
  const created = await AccountModel.create({
    userId: new mongoose.Types.ObjectId(authResult.userId),
    name: data.name,
    type: data.type,
    balance: data.balance,
    currency: data.currency,
    institution: data.institution || undefined,
    accountNumberMasked: data.accountNumberMasked || undefined,
    creditLimit:
      data.type === "credit_card" && typeof data.creditLimit === "number"
        ? data.creditLimit
        : undefined,
    includeInNetWorth: data.includeInNetWorth,
    notes: data.notes || undefined,
  });

  return NextResponse.json(
    {
      success: true,
      data: {
        account: serializeAccount(created),
      },
    },
    { status: 201 }
  );
}
