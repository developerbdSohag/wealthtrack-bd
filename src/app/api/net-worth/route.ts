import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { AccountModel } from "@/models/Account";
import { AssetModel } from "@/models/Asset";
import { InvestmentModel } from "@/models/Investment";
import { LiabilityModel } from "@/models/Liability";
import {
  computeAccountsSummary,
  serializeAccount,
} from "@/services/account-service";
import {
  computePortfolioSummary,
  serializeInvestment,
} from "@/services/investment-service";
import {
  computeNetWorthSummary,
  serializeAsset,
  serializeLiability,
} from "@/services/liability-service";

export async function GET() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const userObjId = new mongoose.Types.ObjectId(authResult.userId);

  const [accountDocs, assetDocs, liabilityDocs, investmentDocs] =
    await Promise.all([
      AccountModel.find({ userId: userObjId }).exec(),
      AssetModel.find({ userId: userObjId }).exec(),
      LiabilityModel.find({ userId: userObjId }).exec(),
      InvestmentModel.find({ userId: userObjId }).exec(),
    ]);

  const accountsSummary = computeAccountsSummary(
    accountDocs.map(serializeAccount)
  );
  const assets = assetDocs.map(serializeAsset);
  const liabilities = liabilityDocs.map(serializeLiability);
  const portfolioSummary = computePortfolioSummary(
    investmentDocs.map(serializeInvestment)
  );

  const netWorthSummary = computeNetWorthSummary({
    accountsSummary,
    assets,
    liabilities,
    investmentAssets: portfolioSummary.totalCurrentValue,
  });

  return NextResponse.json({
    success: true,
    data: {
      summary: netWorthSummary,
      assets,
      liabilities,
      portfolioSummary,
    },
  });
}
