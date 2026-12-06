import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db/mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { AuthTokenModel } from "@/models/AuthToken";
import { UserModel } from "@/models/User";

const deleteAccountSchema = z.object({
  confirmationText: z.literal("DELETE"),
  password: z.string().optional(),
});

export async function DELETE(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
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

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "CONFIRMATION_REQUIRED",
          message: 'Type "DELETE" to confirm account deletion.',
        },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const user = await UserModel.findById(authResult.userId).select("+passwordHash");
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "User not found." },
      },
      { status: 404 }
    );
  }

  if (user.provider === "credentials" && user.passwordHash) {
    if (!parsed.data.password) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "PASSWORD_REQUIRED",
            message: "Enter your password to confirm account deletion.",
          },
        },
        { status: 400 }
      );
    }
    const matches = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!matches) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_PASSWORD",
            message: "Incorrect password.",
          },
        },
        { status: 403 }
      );
    }
  }

  await AuthTokenModel.deleteMany({ userId: user._id });
  await UserModel.deleteOne({ _id: user._id });

  return NextResponse.json({
    success: true,
    data: { deleted: true },
  });
}
