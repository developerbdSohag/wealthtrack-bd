"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import {
  Activity,
  ExternalLink,
  Plus,
  Radio,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { SITE_CONFIG } from "@/config/site";
import type { MarketFeedResult, MarketQuoteDto } from "@/services/market-data-service";
import type { ExchangeCode } from "@/types/finance";
import { InvestmentFormDialog } from "@/components/investments/investment-form-dialog";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function MarketBoardPage() {
  const { status } = useSession();
  const [exchange, setExchange] = React.useState<ExchangeCode>("DSE");
  const [liveStream, setLiveStream] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [feed, setFeed] = React.useState<MarketFeedResult | null>(null);
  const [loading, setLoading] = React.useState(true);

  const [trackTarget, setTrackTarget] = React.useState<MarketQuoteDto | null>(null);

  const fetchSnapshot = React.useCallback(
    async (targetExchange: ExchangeCode, forceRefresh = false) => {
      try {
        const res = await fetch(
          `/api/market/quotes?exchange=${targetExchange}${
            forceRefresh ? "&refresh=true" : ""
          }`
        );
        const json = (await res.json()) as {
          success: boolean;
          data?: MarketFeedResult;
        };
        if (res.ok && json.success && json.data) {
          setFeed(json.data);
        }
      } catch {
        // Keep last state
      } finally {
        setLoading(false);
      }
    },
    []
  );

  React.useEffect(() => {
    let cancelled = false;

    const loadOnce = async () => {
      try {
        const res = await fetch(`/api/market/quotes?exchange=${exchange}`);
        const json = (await res.json()) as {
          success: boolean;
          data?: MarketFeedResult;
        };
        if (!cancelled && res.ok && json.success && json.data) {
          setFeed(json.data);
        }
      } catch {
        // Keep last state
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (!liveStream) {
      void loadOnce();
      return () => {
        cancelled = true;
      };
    }

    const source = new EventSource(`/api/market/stream?exchange=${exchange}`);
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as MarketFeedResult;
        if (!cancelled) {
          setFeed(parsed);
          setLoading(false);
        }
      } catch {
        // Ignore malformed tick
      }
    };
    source.onerror = () => {
      void loadOnce();
    };

    return () => {
      cancelled = true;
      source.close();
    };
  }, [exchange, liveStream]);

  const filteredQuotes = React.useMemo(() => {
    const quotes = feed?.quotes ?? [];
    const q = search.trim().toUpperCase();
    if (!q) return quotes;
    return quotes.filter((item) => item.symbol.includes(q));
  }, [feed, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            DSE &amp; CSE Live Market Board
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Automatic SSE market updates from Dhaka Stock Exchange &amp; Chittagong Stock Exchange with strict source provenance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(["DSE", "CSE"] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  if (ex !== exchange) {
                    setLoading(true);
                    setExchange(ex);
                  }
                }}
                className={cn(
                  "rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer",
                  exchange === ex
                    ? "bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-slate-600 dark:text-zinc-400"
                )}
              >
                {ex}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant={liveStream ? "emerald" : "outline"}
            size="sm"
            onClick={() => setLiveStream((prev) => !prev)}
          >
            <Radio className={cn("h-3.5 w-3.5", liveStream && "animate-pulse")} />
            {liveStream ? "Auto-Stream ON" : "Auto-Stream OFF"}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fetchSnapshot(exchange, true)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Market Status & Provenance Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={feed?.marketStatus === "OPEN" ? "emerald" : "default"}>
              <Activity className="h-3 w-3" />
              {exchange} {feed?.marketStatus ?? "CHECKING"}
            </Badge>
            <Badge
              variant={
                feed?.feedHealth === "live"
                  ? "emerald"
                  : feed?.feedHealth === "cached"
                    ? "amber"
                    : "rose"
              }
            >
              Source: {feed?.feedHealth?.toUpperCase() ?? "LOADING"} (
              {feed?.feedMode ?? "snapshot"})
            </Badge>
            {feed?.dhakaTimeLabel && (
              <span className="font-mono text-slate-500 dark:text-zinc-400">
                {feed.dhakaTimeLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-500 dark:text-zinc-400">
              {feed?.message || "Connecting to exchange adapter..."}
            </span>
            <a
              href={SITE_CONFIG.exchanges[exchange].url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {exchange === "DSE" ? "dse.com.bd" : "cse.com.bd"}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Search & Quotes Table */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              {SITE_CONFIG.exchanges[exchange].name} ({filteredQuotes.length})
            </CardTitle>
            <CardDescription>
              Sun–Thu, 10:00 AM – 2:30 PM BST · Never displays fabricated prices
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search symbol (e.g., GP, BRACBANK)..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Fetching {exchange} market quotes...
            </p>
          ) : filteredQuotes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500 dark:border-zinc-800">
              <p className="font-medium text-slate-700 dark:text-zinc-300">
                {feed?.quotes.length === 0
                  ? `${exchange} quotes are currently unavailable from the upstream exchange host.`
                  : "No symbols match your search."}
              </p>
              <p className="mt-1 text-xs">
                {feed?.quotes.length === 0
                  ? "You can still enter manual LTP values on your holdings in Investments, or configure MARKET_LICENSED_API_URL in .env.local."
                  : "Try clearing the symbol filter."}
              </p>
            </div>
          ) : (
            <div className="max-h-[540px] overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500 dark:bg-zinc-950 dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Symbol</th>
                    <th className="px-4 py-2.5 text-right font-medium">LTP</th>
                    <th className="px-4 py-2.5 text-right font-medium">Change</th>
                    <th className="px-4 py-2.5 text-right font-medium">High / Low</th>
                    <th className="px-4 py-2.5 text-right font-medium">Volume</th>
                    <th className="px-4 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {filteredQuotes.slice(0, 150).map((q) => {
                    const isUp = q.change > 0;
                    const isDown = q.change < 0;
                    return (
                      <tr
                        key={`${q.exchange}-${q.symbol}`}
                        className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40"
                      >
                        <td className="px-4 py-2.5 font-mono font-semibold">
                          {q.symbol}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold">
                          <BdtAmount amount={q.ltp} showDecimals />
                        </td>
                        <td
                          className={cn(
                            "px-4 py-2.5 text-right font-mono font-medium",
                            isUp
                              ? "text-emerald-600 dark:text-emerald-400"
                              : isDown
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-slate-500"
                          )}
                        >
                          {isUp ? "+" : ""}
                          {q.change.toFixed(2)} ({isUp ? "+" : ""}
                          {q.changePct.toFixed(2)}%)
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-slate-500">
                          {q.high.toFixed(1)} / {q.low.toFixed(1)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono">
                          {q.volume.toLocaleString("en-BD")}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => {
                              if (status !== "authenticated") {
                                toast.info("Sign in to add holdings to your portfolio.");
                                return;
                              }
                              setTrackTarget(q);
                            }}
                          >
                            <Plus className="h-3 w-3" />
                            Track
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <InvestmentFormDialog
        key={trackTarget ? `track-${trackTarget.exchange}-${trackTarget.symbol}` : "track-closed"}
        open={Boolean(trackTarget)}
        onOpenChange={(open) => {
          if (!open) setTrackTarget(null);
        }}
        editingItem={null}
        defaultSymbol={trackTarget?.symbol ?? ""}
        defaultExchange={trackTarget?.exchange ?? "NONE"}
        defaultPrice={trackTarget?.ltp ?? 0}
        onSaved={() => toast.success("Added to your Investment Portfolio!")}
      />
    </div>
  );
}
