import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { updateAccountSchema } from "@/lib/validators/account";
import { AccountModel } from "@/models/Account";
import { serializeAccount } from "@/services/account-service";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_ID", message: "Invalid account ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const account = await AccountModel.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!account) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Account not found." },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { account: serializeAccount(account) },
  });
}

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
        error: { code: "INVALID_ID", message: "Invalid account ID." },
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

  const parsed = updateAccountSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid account update.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const account = await AccountModel.findOne({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!account) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Account not found." },
      },
      { status: 404 }
    );
  }

  const updates = parsed.data;
  if (updates.name !== undefined) account.name = updates.name;
  if (updates.type !== undefined) account.type = updates.type;
  if (updates.balance !== undefined) account.balance = updates.balance;
  if (updates.currency !== undefined) account.currency = updates.currency;
  if (updates.institution !== undefined) {
    account.institution = updates.institution || undefined;
  }
  if (updates.accountNumberMasked !== undefined) {
    account.accountNumberMasked = updates.accountNumberMasked || undefined;
  }
  if (updates.creditLimit !== undefined) {
    account.creditLimit = updates.creditLimit === null ? undefined : updates.creditLimit;
  }
  if (updates.includeInNetWorth !== undefined) {
    account.includeInNetWorth = updates.includeInNetWorth;
  }
  if (updates.isArchived !== undefined) account.isArchived = updates.isArchived;
  if (updates.notes !== undefined) account.notes = updates.notes || undefined;

  await account.save();

  return NextResponse.json({
    success: true,
    data: { account: serializeAccount(account) },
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
        error: { code: "INVALID_ID", message: "Invalid account ID." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const deleted = await AccountModel.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(id),
    userId: new mongoose.Types.ObjectId(authResult.userId),
  });

  if (!deleted) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Account not found." },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { deletedId: id },
  });
}
