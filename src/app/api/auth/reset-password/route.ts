import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongoose";
import { getServerEnv } from "@/lib/env";
import { hashToken } from "@/lib/security/encryption";
import { AuthTokenModel } from "@/models/AuthToken";
import { UserModel } from "@/models/User";

const resetSchema = z.object({
  token: z.string().trim().min(16, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export async function POST(request: Request) {
  const { MONGODB_URI } = getServerEnv();
  if (!MONGODB_URI) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "DATABASE_NOT_CONFIGURED",
          message: "MongoDB is not configured yet.",
        },
      },
      { status: 503 }
    );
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

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid reset request.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const tokenDoc = await AuthTokenModel.findOne({
    tokenHash: hashToken(parsed.data.token),
    type: "password_reset",
    expiresAt: { $gt: new Date() },
  });

  if (!tokenDoc) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INVALID_OR_EXPIRED_TOKEN",
          message: "This password reset link is invalid or has expired.",
        },
      },
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await UserModel.updateOne(
    { _id: tokenDoc.userId },
    { $set: { passwordHash, provider: "credentials" } }
  );
  await AuthTokenModel.deleteMany({
    userId: tokenDoc.userId,
    type: "password_reset",
  });

  return NextResponse.json({
    success: true,
    data: { reset: true },
  });
}
