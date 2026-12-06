import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongoose";
import { getServerEnv } from "@/lib/env";
import { hashToken } from "@/lib/security/encryption";
import { AuthTokenModel } from "@/models/AuthToken";
import { UserModel } from "@/models/User";

const verifySchema = z.object({
  token: z.string().trim().min(16, "Verification token is required"),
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
        error: { code: "INVALID_JSON", message: "Invalid request body." },
      },
      { status: 400 }
    );
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid token.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const tokenDoc = await AuthTokenModel.findOne({
    tokenHash: hashToken(parsed.data.token),
    type: "email_verification",
    expiresAt: { $gt: new Date() },
  });

  if (!tokenDoc) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INVALID_OR_EXPIRED_TOKEN",
          message: "This verification link is invalid or has expired.",
        },
      },
      { status: 400 }
    );
  }

  await UserModel.updateOne(
    { _id: tokenDoc.userId },
    { $set: { emailVerified: new Date() } }
  );
  await AuthTokenModel.deleteMany({
    userId: tokenDoc.userId,
    type: "email_verification",
  });

  return NextResponse.json({
    success: true,
    data: { verified: true },
  });
}
