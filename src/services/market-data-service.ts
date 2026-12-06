import { connectToDatabase } from "@/lib/db/mongoose";
import { getServerEnv } from "@/lib/env";
import { MarketQuoteModel } from "@/models/MarketQuote";
import type { ExchangeCode, MarketPriceSource } from "@/types/finance";

export interface MarketQuoteDto {
  exchange: ExchangeCode;
  symbol: string;
  ltp: number;
  high: number;
  low: number;
  closePrice: number;
  ycp: number;
  change: number;
  changePct: number;
  volume: number;
  source: MarketPriceSource;
  fetchedAt: string;
}

export interface MarketFeedResult {
  exchange: ExchangeCode;
  marketStatus: "OPEN" | "CLOSED";
  dhakaTimeLabel: string;
  feedMode: "snapshot" | "licensed" | "manual";
  feedHealth: "live" | "cached" | "unavailable";
  message: string;
  quotes: MarketQuoteDto[];
  lastUpdatedAt: string | null;
}

interface CacheBucket {
  expiresAt: number;
  result: MarketFeedResult;
}

const memoryCache = new Map<ExchangeCode, CacheBucket>();

export function getBangladeshMarketClock(): {
  isOpen: boolean;
  status: "OPEN" | "CLOSED";
  dhakaTimeLabel: string;
} {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const getPart = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const weekday = getPart("weekday");
  const hour = Number(getPart("hour"));
  const minute = Number(getPart("minute"));
  const second = getPart("second");

  const isTradingDay = ["Sun", "Mon", "Tue", "Wed", "Thu"].includes(weekday);
  const minutesOfDay = hour * 60 + minute;
  const isOpen =
    isTradingDay && minutesOfDay >= 10 * 60 && minutesOfDay <= 14 * 60 + 30;

  return {
    isOpen,
    status: isOpen ? "OPEN" : "CLOSED",
    dhakaTimeLabel: `${weekday} ${String(hour).padStart(2, "0")}:${String(
      minute
    ).padStart(2, "0")}:${second} BST`,
  };
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNumeric(raw: string): number {
  const cleaned = raw.replace(/,/g, "").replace(/[^\d.-]/g, "");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

async function fetchTextWithTimeout(url: string, timeoutMs = 6000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent": "WealthTrackBD/1.0 (MarketDataAdapter)",
        Accept: "text/html,application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Parses verified DSE reference/close prices and circuit bounds from dse.com.bd/markets.
 * Columns: Ticker | Company | Close | Lower limit | Upper limit
 */
async function fetchDseExchangeSnapshot(): Promise<MarketQuoteDto[]> {
  const html = await fetchTextWithTimeout("https://www.dse.com.bd/markets");
  const rowMatches = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) ?? [];
  const fetchedAt = new Date().toISOString();
  const quotes: MarketQuoteDto[] = [];

  for (const rowHtml of rowMatches) {
    const cellMatches = rowHtml.match(/<td[^>]*>[\s\S]*?<\/td>/gi);
    if (!cellMatches) continue;

    const cells = cellMatches.map(stripTags);

    // Support both 5-column (Ticker | Company | Close | Lower limit | Upper limit)
    // and 11-column legacy scroll tables when present
    if (cells.length >= 11 && /^[A-Z0-9._-]{2,20}$/.test(cells[1].toUpperCase())) {
      const symbol = cells[1].toUpperCase();
      const ltp = parseNumeric(cells[2]);
      const high = parseNumeric(cells[3]);
      const low = parseNumeric(cells[4]);
      const closePrice = parseNumeric(cells[5]);
      const ycp = parseNumeric(cells[6]);
      const change = parseNumeric(cells[7]);
      const volume = parseNumeric(cells[10]);

      const effectivePrice = ltp > 0 ? ltp : closePrice > 0 ? closePrice : ycp;
      if (effectivePrice <= 0) continue;

      const computedChange =
        change !== 0 ? change : ycp > 0 ? Number((effectivePrice - ycp).toFixed(2)) : 0;
      const changePct =
        ycp > 0 ? Number(((computedChange / ycp) * 100).toFixed(2)) : 0;

      quotes.push({
        exchange: "DSE",
        symbol,
        ltp: effectivePrice,
        high,
        low,
        closePrice,
        ycp,
        change: computedChange,
        changePct,
        volume,
        source: "EXCHANGE_SNAPSHOT",
        fetchedAt,
      });
      continue;
    }

    if (cells.length === 5) {
      const symbol = cells[0].toUpperCase();
      if (!symbol || !/^[A-Z0-9._-]{2,20}$/.test(symbol)) continue;
      const closePrice = parseNumeric(cells[2]);
      const lowerLimit = parseNumeric(cells[3]);
      const upperLimit = parseNumeric(cells[4]);
      if (closePrice <= 0) continue;

      quotes.push({
        exchange: "DSE",
        symbol,
        ltp: closePrice,
        high: upperLimit,
        low: lowerLimit,
        closePrice,
        ycp: closePrice,
        change: 0,
        changePct: 0,
        volume: 0,
        source: "EXCHANGE_SNAPSHOT",
        fetchedAt,
      });
    }
  }

  if (quotes.length === 0) {
    throw new Error("No valid DSE quote rows parsed from dse.com.bd/markets.");
  }

  return quotes;
}

/**
 * Parses CSE current share price table (cse.com.bd/market/current_price).
 */
async function fetchCseExchangeSnapshot(): Promise<MarketQuoteDto[]> {
  const html = await fetchTextWithTimeout("https://www.cse.com.bd/market/current_price");
  const rowMatches = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) ?? [];
  const fetchedAt = new Date().toISOString();
  const quotes: MarketQuoteDto[] = [];

  for (const rowHtml of rowMatches) {
    const cellMatches = rowHtml.match(/<td[^>]*>[\s\S]*?<\/td>/gi);
    if (!cellMatches || cellMatches.length < 6) continue;

    const cells = cellMatches.map(stripTags);
    // CSE table typically starts with # or Symbol depending on layout
    const candidateIdx = /^[A-Z0-9._-]{2,20}$/.test(cells[0].toUpperCase())
      ? 0
      : /^[A-Z0-9._-]{2,20}$/.test(cells[1].toUpperCase())
        ? 1
        : -1;
    if (candidateIdx === -1) continue;

    const symbol = cells[candidateIdx].toUpperCase();
    const ltp = parseNumeric(cells[candidateIdx + 1] ?? "");
    const high = parseNumeric(cells[candidateIdx + 2] ?? "");
    const low = parseNumeric(cells[candidateIdx + 3] ?? "");
    const ycp = parseNumeric(cells[candidateIdx + 4] ?? "");
    const volume = parseNumeric(cells[cells.length - 1] ?? "");

    if (ltp <= 0 && ycp <= 0) continue;
    const effectivePrice = ltp > 0 ? ltp : ycp;
    const change = ycp > 0 ? Number((effectivePrice - ycp).toFixed(2)) : 0;
    const changePct = ycp > 0 ? Number(((change / ycp) * 100).toFixed(2)) : 0;

    quotes.push({
      exchange: "CSE",
      symbol,
      ltp: effectivePrice,
      high,
      low,
      closePrice: effectivePrice,
      ycp,
      change,
      changePct,
      volume,
      source: "EXCHANGE_SNAPSHOT",
      fetchedAt,
    });
  }

  if (quotes.length === 0) {
    throw new Error("No valid CSE quote rows parsed from cse.com.bd.");
  }

  return quotes;
}

async function fetchLicensedQuotes(exchange: ExchangeCode): Promise<MarketQuoteDto[]> {
  const { MARKET_LICENSED_API_URL, MARKET_LICENSED_API_KEY } = getServerEnv();
  if (!MARKET_LICENSED_API_URL) {
    throw new Error("MARKET_LICENSED_API_URL is not configured.");
  }

  const url = new URL(MARKET_LICENSED_API_URL);
  url.searchParams.set("exchange", exchange);
  const res = await fetch(url.toString(), {
    cache: "no-store",
    headers: MARKET_LICENSED_API_KEY
      ? { Authorization: `Bearer ${MARKET_LICENSED_API_KEY}` }
      : undefined,
  });
  if (!res.ok) {
    throw new Error(`Licensed feed returned HTTP ${res.status}`);
  }
  const payload = (await res.json()) as { quotes?: MarketQuoteDto[] };
  return (payload.quotes ?? []).map((q) => ({
    ...q,
    exchange,
    source: "OFFICIAL_FEED",
    fetchedAt: q.fetchedAt || new Date().toISOString(),
  }));
}

async function persistQuotesToMongo(quotes: MarketQuoteDto[]): Promise<void> {
  const { MONGODB_URI } = getServerEnv();
  if (!MONGODB_URI || quotes.length === 0) return;

  try {
    await connectToDatabase();
    const ops = quotes.map((q) => ({
      updateOne: {
        filter: { exchange: q.exchange, symbol: q.symbol },
        update: {
          $set: {
            ltp: q.ltp,
            high: q.high,
            low: q.low,
            closePrice: q.closePrice,
            ycp: q.ycp,
            change: q.change,
            changePct: q.changePct,
            volume: q.volume,
            source: q.source,
            fetchedAt: new Date(q.fetchedAt),
          },
        },
        upsert: true,
      },
    }));
    await MarketQuoteModel.bulkWrite(ops, { ordered: false });
  } catch {
    // Non-fatal: cache failure should not break live market board
  }
}

async function loadCachedQuotesFromMongo(
  exchange: ExchangeCode
): Promise<MarketQuoteDto[]> {
  const { MONGODB_URI } = getServerEnv();
  if (!MONGODB_URI) return [];

  try {
    await connectToDatabase();
    const docs = await MarketQuoteModel.find({ exchange })
      .sort({ symbol: 1 })
      .lean();
    return docs.map((d) => ({
      exchange: d.exchange,
      symbol: d.symbol,
      ltp: d.ltp,
      high: d.high,
      low: d.low,
      closePrice: d.closePrice,
      ycp: d.ycp,
      change: d.change,
      changePct: d.changePct,
      volume: d.volume,
      source: d.source,
      fetchedAt: d.fetchedAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function getMarketQuotes(
  exchange: ExchangeCode,
  options: { forceRefresh?: boolean } = {}
): Promise<MarketFeedResult> {
  const env = getServerEnv();
  const feedMode = exchange === "DSE" ? env.DSE_FEED_MODE : env.CSE_FEED_MODE;
  const clock = getBangladeshMarketClock();

  const cachedBucket = memoryCache.get(exchange);
  if (
    !options.forceRefresh &&
    cachedBucket &&
    cachedBucket.expiresAt > Date.now()
  ) {
    return {
      ...cachedBucket.result,
      marketStatus: clock.status,
      dhakaTimeLabel: clock.dhakaTimeLabel,
    };
  }

  if (feedMode === "manual") {
    const stored = await loadCachedQuotesFromMongo(exchange);
    return {
      exchange,
      marketStatus: clock.status,
      dhakaTimeLabel: clock.dhakaTimeLabel,
      feedMode,
      feedHealth: stored.length > 0 ? "cached" : "unavailable",
      message: `${exchange} feed is set to manual mode.`,
      quotes: stored,
      lastUpdatedAt: stored[0]?.fetchedAt ?? null,
    };
  }

  try {
    const quotes =
      feedMode === "licensed"
        ? await fetchLicensedQuotes(exchange)
        : exchange === "DSE"
          ? await fetchDseExchangeSnapshot()
          : await fetchCseExchangeSnapshot();

    await persistQuotesToMongo(quotes);
    const lastUpdatedAt = quotes[0]?.fetchedAt ?? new Date().toISOString();

    const result: MarketFeedResult = {
      exchange,
      marketStatus: clock.status,
      dhakaTimeLabel: clock.dhakaTimeLabel,
      feedMode,
      feedHealth: "live",
      message: `Synced ${quotes.length} ${exchange} instruments from ${
        exchange === "DSE" ? "dse.com.bd" : "cse.com.bd"
      }.`,
      quotes,
      lastUpdatedAt,
    };

    memoryCache.set(exchange, {
      expiresAt: Date.now() + env.MARKET_POLL_INTERVAL_MS,
      result,
    });

    return result;
  } catch (error) {
    const errMsg =
      error instanceof Error ? error.message : "Upstream exchange unavailable";
    const fallbackQuotes = await loadCachedQuotesFromMongo(exchange);

    if (fallbackQuotes.length > 0) {
      return {
        exchange,
        marketStatus: clock.status,
        dhakaTimeLabel: clock.dhakaTimeLabel,
        feedMode,
        feedHealth: "cached",
        message: `Live ${exchange} fetch paused (${errMsg}). Showing last verified cached snapshot.`,
        quotes: fallbackQuotes,
        lastUpdatedAt: fallbackQuotes[0]?.fetchedAt ?? null,
      };
    }

    return {
      exchange,
      marketStatus: clock.status,
      dhakaTimeLabel: clock.dhakaTimeLabel,
      feedMode,
      feedHealth: "unavailable",
      message: `${exchange} live feed could not be reached right now (${errMsg}). No fabricated prices are shown.`,
      quotes: [],
      lastUpdatedAt: null,
    };
  }
}
