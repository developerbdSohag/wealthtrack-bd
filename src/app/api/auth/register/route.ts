import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongoose";
import { getServerEnv } from "@/lib/env";
import { sendTransactionalEmail } from "@/lib/email/mailer";
import { generateSecureToken, hashToken } from "@/lib/security/encryption";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { AuthTokenModel } from "@/models/AuthToken";
import { UserModel } from "@/models/User";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password is too long"),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`register:${ip}`, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: `Too many registration attempts. Try again in ${rate.retryAfterSeconds}s.`,
        },
      },
      { status: 429 }
    );
  }

  const env = getServerEnv();
  if (!env.MONGODB_URI) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "DATABASE_NOT_CONFIGURED",
          message:
            "MongoDB is not configured yet. Add MONGODB_URI to .env.local or Vercel.",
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
        error: { code: "INVALID_JSON", message: "Invalid JSON request body." },
      },
      { status: 400 }
    );
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid input.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const existing = await UserModel.findOne({ email: parsed.data.email });
  if (existing) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "EMAIL_EXISTS",
          message: "An account with this email already exists.",
        },
      },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await UserModel.create({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash,
    provider: "credentials",
    role: "user",
    emailVerified: null,
  });

  const rawToken = generateSecureToken(32);
  await AuthTokenModel.create({
    userId: user._id,
    email: user.email,
    type: "email_verification",
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${env.NEXT_PUBLIC_APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
  await sendTransactionalEmail({
    to: user.email,
    subject: "Verify your WealthTrack BD account",
    text: `Welcome to WealthTrack BD, ${user.name}! Verify your email here: ${verifyUrl}`,
    html: `<p>Welcome to <strong>WealthTrack BD</strong>, ${user.name}!</p><p>Verify your email address by clicking <a href="${verifyUrl}">this verification link</a> (expires in 24 hours).</p>`,
  });

  return NextResponse.json(
    {
      success: true,
      data: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        requiresVerification: true,
      },
    },
    { status: 201 }
  );
}
