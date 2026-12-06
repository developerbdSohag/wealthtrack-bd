import { getServerEnv } from "@/lib/env";
import { getMarketQuotes } from "@/services/market-data-service";
import type { ExchangeCode } from "@/types/finance";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const exParam = searchParams.get("exchange")?.toUpperCase();
  const exchange: ExchangeCode = exParam === "CSE" ? "CSE" : "DSE";
  const { MARKET_POLL_INTERVAL_MS } = getServerEnv();
  const intervalMs = Math.max(1000, Math.min(15000, MARKET_POLL_INTERVAL_MS));

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;

      const pushSnapshot = async () => {
        if (closed) return;
        try {
          const feed = await getMarketQuotes(exchange);
          const payload = `data: ${JSON.stringify(feed)}\n\n`;
          controller.enqueue(encoder.encode(payload));
        } catch {
          // Ignore stream enqueue errors after client disconnect
        }
      };

      await pushSnapshot();

      const timer = setInterval(() => {
        void pushSnapshot();
      }, intervalMs);

      request.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(timer);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
