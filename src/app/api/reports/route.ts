import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { generateComprehensiveReport } from "@/services/reports-service";

export async function GET(request: Request) {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  const { searchParams } = new URL(request.url);
  const year = Number(searchParams.get("year") ?? new Date().getFullYear());
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "INVALID_YEAR", message: "Invalid report year." },
      },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const report = await generateComprehensiveReport(authResult.userId, year);

  return NextResponse.json({
    success: true,
    data: report,
  });
}
