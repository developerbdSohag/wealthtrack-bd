import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { UserModel } from "@/models/User";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const user = await UserModel.findById(authResult.userId).lean();
  if (!user) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "User not found." },
      },
      { status: 404 }
    );
  }

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    application: "WealthTrack BD",
    profile: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      provider: user.provider,
      emailVerified: user.emailVerified,
      preferences: user.preferences,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wealthtrack-bd-personal-data.json"',
    },
  });
}
