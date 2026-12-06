import { NextResponse } from "next/server";
import { getMarketQuotes } from "@/services/market-data-service";
import type { ExchangeCode } from "@/types/finance";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const exParam = searchParams.get("exchange")?.toUpperCase();
  const exchange: ExchangeCode = exParam === "CSE" ? "CSE" : "DSE";
  const search = searchParams.get("search")?.trim().toUpperCase() ?? "";
  const forceRefresh = searchParams.get("refresh") === "true";

  const feed = await getMarketQuotes(exchange, { forceRefresh });
  const filteredQuotes = search
    ? feed.quotes.filter((q) => q.symbol.includes(search))
    : feed.quotes;

  return NextResponse.json({
    success: true,
    data: {
      ...feed,
      quotes: filteredQuotes,
      totalCount: feed.quotes.length,
    },
  });
}
