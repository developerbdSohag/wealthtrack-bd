import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/mongoose";
import { InvestmentModel } from "@/models/Investment";
import { getMarketQuotes } from "@/services/market-data-service";

export async function POST() {
  const authResult = await requireApiAuth();
  if (!authResult.authorized) {
    return authResult.response;
  }

  await connectToDatabase();
  const holdings = await InvestmentModel.find({
    userId: new mongoose.Types.ObjectId(authResult.userId),
    exchange: { $in: ["DSE", "CSE"] },
    symbol: { $exists: true, $ne: "" },
  }).exec();

  if (holdings.length === 0) {
    return NextResponse.json({
      success: true,
      data: {
        updatedCount: 0,
        message: "No DSE or CSE stock holdings found to sync.",
      },
    });
  }

  const needDse = holdings.some((h) => h.exchange === "DSE");
  const needCse = holdings.some((h) => h.exchange === "CSE");

  const [dseFeed, cseFeed] = await Promise.all([
    needDse ? getMarketQuotes("DSE", { forceRefresh: true }) : Promise.resolve(null),
    needCse ? getMarketQuotes("CSE", { forceRefresh: true }) : Promise.resolve(null),
  ]);

  const dseMap = new Map(
    (dseFeed?.quotes ?? []).map((q) => [q.symbol.toUpperCase(), q])
  );
  const cseMap = new Map(
    (cseFeed?.quotes ?? []).map((q) => [q.symbol.toUpperCase(), q])
  );

  let updatedCount = 0;

  for (const h of holdings) {
    const sym = (h.symbol ?? "").toUpperCase();
    const quote =
      h.exchange === "DSE" ? dseMap.get(sym) : cseMap.get(sym);
    if (!quote || quote.ltp <= 0) continue;

    h.currentUnitPrice = quote.ltp;
    if (h.units > 0) {
      h.currentValue = Math.round(h.units * quote.ltp);
    }
    h.priceSource = quote.source;
    h.lastPriceUpdatedAt = new Date(quote.fetchedAt);
    await h.save();
    updatedCount += 1;
  }

  return NextResponse.json({
    success: true,
    data: {
      updatedCount,
      dseStatus: dseFeed?.feedHealth ?? null,
      cseStatus: cseFeed?.feedHealth ?? null,
      message:
        updatedCount > 0
          ? `Updated ${updatedCount} stock holding(s) with verified exchange quotes.`
          : "No matching live quotes were available from DSE/CSE right now; existing valuations kept intact.",
    },
  });
}
