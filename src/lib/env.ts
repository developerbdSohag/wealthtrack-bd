import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().trim().optional().default(""),
  AUTH_SECRET: z.string().trim().optional().default(""),
  AUTH_URL: z.string().trim().optional().default("http://localhost:3000"),
  GOOGLE_CLIENT_ID: z.string().trim().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().trim().optional().default(""),
  ENCRYPTION_KEY: z.string().trim().optional().default(""),
  RESEND_API_KEY: z.string().trim().optional().default(""),
  EMAIL_FROM: z.string().trim().optional().default("WealthTrack BD <no-reply@wealthtrack.bd>"),
  DSE_FEED_MODE: z.enum(["snapshot", "licensed", "manual"]).default("snapshot"),
  CSE_FEED_MODE: z.enum(["snapshot", "licensed", "manual"]).default("snapshot"),
  MARKET_POLL_INTERVAL_MS: z.coerce.number().int().min(1000).max(60000).default(5000),
  MARKET_LICENSED_API_URL: z.string().trim().optional().default(""),
  MARKET_LICENSED_API_KEY: z.string().trim().optional().default(""),
  NEXT_PUBLIC_APP_NAME: z.string().trim().default("WealthTrack BD"),
  NEXT_PUBLIC_APP_URL: z.string().trim().default("http://localhost:3000"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Parses and validates server environment variables once per process.
 * Optional secrets allow Phase 1 builds and health checks to run cleanly
 * before external MongoDB/OAuth credentials are supplied.
 */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
