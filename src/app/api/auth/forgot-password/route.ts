import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongoose";
import { getServerEnv } from "@/lib/env";
import { sendTransactionalEmail } from "@/lib/email/mailer";
import { generateSecureToken, hashToken } from "@/lib/security/encryption";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { AuthTokenModel } from "@/models/AuthToken";
import { UserModel } from "@/models/User";

const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`forgot:${ip}`, {
    limit: 6,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: `Too many requests. Try again in ${rate.retryAfterSeconds}s.`,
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

  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid email.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const user = await UserModel.findOne({ email: parsed.data.email });
  if (user) {
    await AuthTokenModel.deleteMany({
      userId: user._id,
      type: "password_reset",
    });

    const rawToken = generateSecureToken(32);
    await AuthTokenModel.create({
      userId: user._id,
      email: user.email,
      type: "password_reset",
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const resetUrl = `${env.NEXT_PUBLIC_APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
    await sendTransactionalEmail({
      to: user.email,
      subject: "Reset your WealthTrack BD password",
      text: `Reset your WealthTrack BD password using this link (expires in 1 hour): ${resetUrl}`,
      html: `<p>Click <a href="${resetUrl}">here to reset your WealthTrack BD password</a>. This link expires in 1 hour.</p>`,
    });
  }

  // Always return a generic response to prevent account enumeration.
  return NextResponse.json({
    success: true,
    data: {
      message:
        "If an account exists for that email, password reset instructions have been sent.",
    },
  });
}
