import { NextResponse } from "next/server";
import { getAuthEnvironmentReadiness } from "@/lib/auth/guards";
import { getDatabaseStatus } from "@/lib/db/mongoose";
import { getServerEnv } from "@/lib/env";
import type { ApiResponse, HealthCheckPayload } from "@/types/finance";

export async function GET(): Promise<NextResponse<ApiResponse<HealthCheckPayload>>> {
  const env = getServerEnv();
  const database = await getDatabaseStatus();
  const auth = getAuthEnvironmentReadiness();

  const payload: HealthCheckPayload = {
    app: env.NEXT_PUBLIC_APP_NAME,
    phase: "Phase 12 — Production Ready (All Modules Complete)",
    status: database.state === "disconnected" ? "degraded" : "ok",
    timestamp: new Date().toISOString(),
    runtime: {
      nodeVersion: process.version,
      environment: env.NODE_ENV,
    },
    database,
    auth,
    marketAdapters: {
      dseMode: env.DSE_FEED_MODE,
      cseMode: env.CSE_FEED_MODE,
    },
  };

  return NextResponse.json(
    {
      success: true,
      data: payload,
      meta: { timestamp: payload.timestamp },
    },
    { status: 200 }
  );
}
