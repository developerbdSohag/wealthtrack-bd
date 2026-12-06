import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { stripMongoOperators } from "@/lib/security/sanitize";
import { createAssetSchema } from "@/lib/validators/liability";
import { AssetModel } from "@/models/Asset";
import { serializeAsset } from "@/services/liability-service";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const docs = await AssetModel.find({
    userId: new mongoose.Types.ObjectId(authResult.userId),
  })
    .sort({ currentValue: -1, createdAt: -1 })
    .exec();

  return NextResponse.json({
    success: true,
    data: {
      assets: docs.map(serializeAsset),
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

  const parsed = createAssetSchema.safeParse(sanitized);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid asset input.",
        },
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  await connectToDatabase();
  const created = await AssetModel.create({
    userId: new mongoose.Types.ObjectId(authResult.userId),
    category: d.category,
    name: d.name,
    currentValue: d.currentValue,
    purchaseValue: d.purchaseValue,
    acquisitionDate: d.acquisitionDate ? new Date(d.acquisitionDate) : undefined,
    notes: d.notes || undefined,
  });

  return NextResponse.json(
    {
      success: true,
      data: { asset: serializeAsset(created) },
    },
    { status: 201 }
  );
}
