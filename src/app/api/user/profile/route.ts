import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import {
  decryptSensitiveValue,
  encryptSensitiveValue,
  isEncryptionConfigured,
} from "@/lib/security/encryption";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { UserModel } from "@/models/User";

const profilePatchSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  preferences: z
    .object({
      currency: z.enum(["BDT", "USD"]).optional(),
      language: z.enum(["en", "bn"]).optional(),
      financialYearStart: z.union([z.literal(7), z.literal(1)]).optional(),
      taxpayerCategory: z
        .enum([
          "general",
          "woman_senior",
          "disabled_third_gender",
          "freedom_fighter",
        ])
        .optional(),
    })
    .optional(),
  tin: z
    .string()
    .trim()
    .regex(/^\d{10,12}$/, "Bangladesh e-TIN must be 10 to 12 digits")
    .optional()
    .or(z.literal("")),
});

function maskTin(tin: string): string {
  if (tin.length <= 4) return "****";
  return `${"*".repeat(tin.length - 4)}${tin.slice(-4)}`;
}

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const user = await UserModel.findById(authResult.userId).select("+encryptedTin");
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "User not found." },
      },
      { status: 404 }
    );
  }

  let maskedTin: string | null = null;
  if (user.encryptedTin && isEncryptionConfigured()) {
    try {
      maskedTin = maskTin(decryptSensitiveValue(user.encryptedTin));
    } catch {
      maskedTin = "****";
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      provider: user.provider,
      emailVerified: user.emailVerified,
      preferences: user.preferences,
      maskedTin,
      encryptionConfigured: isEncryptionConfigured(),
      createdAt: user.createdAt,
    },
  });
}

export async function PATCH(request: Request) {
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

  const parsed = profilePatchSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid profile data.",
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const user = await UserModel.findById(authResult.userId).select("+encryptedTin");
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "User not found." },
      },
      { status: 404 }
    );
  }

  if (parsed.data.name) {
    user.name = parsed.data.name;
  }

  if (parsed.data.preferences) {
    user.preferences = {
      ...user.preferences,
      ...parsed.data.preferences,
    };
  }

  if (parsed.data.tin !== undefined) {
    if (parsed.data.tin === "") {
      user.encryptedTin = undefined;
    } else {
      if (!isEncryptionConfigured()) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "ENCRYPTION_NOT_CONFIGURED",
              message:
                "Set ENCRYPTION_KEY in environment variables before storing encrypted e-TIN.",
            },
          },
          { status: 503 }
        );
      }
      user.encryptedTin = encryptSensitiveValue(parsed.data.tin);
    }
  }

  await user.save();

  return NextResponse.json({
    success: true,
    data: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      preferences: user.preferences,
      hasTin: Boolean(user.encryptedTin),
    },
  });
}
